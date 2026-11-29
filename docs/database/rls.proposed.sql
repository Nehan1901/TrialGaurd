-- TG-006 review only. No role creation, login, membership, JWT bridge or exposed RPC
-- is supplied. These policies alone cannot establish the identity of a pooled connection.
-- Preconditions for a later migration: fresh isolated schemas/roles, non-login,
-- non-owner, non-superuser, NO BYPASSRLS roles. No browser membership in these roles.
-- Only audited server entry points may acquire their privileges. See DATABASE_DESIGN.md.
REVOKE ALL ON SCHEMA app, tg_private FROM PUBLIC, anon, authenticated;
REVOKE ALL ON ALL TABLES IN SCHEMA app, tg_private FROM PUBLIC, anon, authenticated;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA app, tg_private FROM PUBLIC, anon, authenticated;

GRANT USAGE ON SCHEMA app TO authenticated, tg_command, tg_worker, tg_grant;
GRANT USAGE ON SCHEMA tg_private TO tg_command, tg_worker, tg_dispatch, tg_grant;
GRANT EXECUTE ON FUNCTION app.valid_boundary(text,text,date,time,timestamptz,app.zone_name,app.fact_source)
    TO tg_command;

-- Read-only browser surface. Deletion fences, import receipts, remote metadata
-- and health internals are projected only through server commands.
GRANT SELECT ON app.subscriptions, app.renewal_occurrences, app.subscription_events,
    app.reminders, app.subscription_candidates TO authenticated;
GRANT SELECT (owner_id, display_zone, default_buffer_hours, revision)
    ON app.user_preferences TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON app.subscriptions, app.renewal_occurrences,
    app.reminders, app.subscription_candidates TO tg_command;
GRANT SELECT, INSERT ON app.subscription_events TO tg_command;
GRANT SELECT, INSERT, UPDATE ON app.user_preferences TO tg_command;
GRANT SELECT, INSERT, UPDATE ON tg_private.import_records TO tg_command;
GRANT SELECT, INSERT, UPDATE, DELETE ON tg_private.calendar_event_mappings, tg_private.jobs
    TO tg_command;
GRANT SELECT ON tg_private.integrations TO tg_command;
GRANT SELECT, UPDATE (outcome) ON tg_private.capture_sources TO tg_command;

-- All owner tables default to denial until privileges AND a policy allow an operation.
-- FOR ALL covers SELECT/DELETE with USING, INSERT with WITH CHECK and UPDATE with both.
DO $review$
DECLARE
    rel regclass;
BEGIN
    FOREACH rel IN ARRAY ARRAY[
        'app.user_preferences'::regclass, 'app.subscriptions'::regclass,
        'app.renewal_occurrences'::regclass, 'app.subscription_events'::regclass,
        'app.reminders'::regclass, 'app.subscription_candidates'::regclass,
        'tg_private.integrations'::regclass, 'tg_private.integration_credentials'::regclass,
        'tg_private.calendar_event_mappings'::regclass, 'tg_private.jobs'::regclass,
        'tg_private.import_records'::regclass, 'tg_private.capture_sources'::regclass
    ] LOOP
        EXECUTE format('ALTER TABLE %s ENABLE ROW LEVEL SECURITY', rel);
        EXECUTE format('ALTER TABLE %s FORCE ROW LEVEL SECURITY', rel);
        IF rel <> 'tg_private.integration_credentials'::regclass THEN
            EXECUTE format('CREATE POLICY owner_command ON %s FOR ALL TO tg_command
                USING (owner_id = (SELECT auth.uid()))
                WITH CHECK (owner_id = (SELECT auth.uid()))', rel);
        END IF;

    END LOOP;
END;
$review$;

-- The preferences policy also serves as the account-live check. Its own policy
-- has no subquery, avoiding recursion. Missing account state denies user reads.
CREATE POLICY own_preferences ON app.user_preferences FOR SELECT TO authenticated
    USING (owner_id = (SELECT auth.uid()) AND deleting_at IS NULL);
DO $review$
DECLARE
    rel regclass;
BEGIN
    FOREACH rel IN ARRAY ARRAY['app.subscriptions'::regclass, 'app.renewal_occurrences'::regclass,
        'app.subscription_events'::regclass, 'app.reminders'::regclass,
        'app.subscription_candidates'::regclass]
    LOOP
        EXECUTE format('CREATE POLICY owner_read ON %s FOR SELECT TO authenticated
            USING (owner_id = (SELECT auth.uid()) AND EXISTS (
                SELECT 1 FROM app.user_preferences p WHERE p.owner_id = (SELECT auth.uid())))', rel);
    END LOOP;
END;
$review$;
CREATE POLICY inbox_retention ON app.subscription_candidates AS RESTRICTIVE
    FOR SELECT TO authenticated USING (created_at > statement_timestamp() - interval '720 hours');
CREATE POLICY test_retention ON app.reminders AS RESTRICTIVE
    FOR SELECT TO authenticated USING (
        test_requested_at IS NULL OR test_requested_at > statement_timestamp() - interval '336 hours');

-- Dispatcher is the owner of a future bounded claim function, not its login.
-- Cross-owner claim access to jobs is deliberate. No access to domain rows or grants.
GRANT SELECT ON tg_private.jobs TO tg_dispatch;
GRANT UPDATE (state, lease_token, lease_until, attempts) ON tg_private.jobs TO tg_dispatch;
CREATE POLICY dispatcher_claim ON tg_private.jobs FOR ALL TO tg_dispatch
    USING (true) WITH CHECK (true);

-- Trusted worker/grant operations require a verified scope bound to one leased
-- job or user-authorized grant operation. Only private wrappers may set it.
-- Custom settings are NOT an authentication mechanism. Never grant browser or
-- general-purpose SQL access to these roles or a wrapper accepting arbitrary scope.
CREATE FUNCTION tg_private.work_owner() RETURNS uuid LANGUAGE sql STABLE
    SET search_path = pg_catalog AS $$
    SELECT nullif(current_setting('trialguard.work_owner', true), '')::uuid
$$;
CREATE FUNCTION tg_private.work_connection() RETURNS uuid LANGUAGE sql STABLE
    SET search_path = pg_catalog AS $$
    SELECT nullif(current_setting('trialguard.work_connection', true), '')::uuid
$$;
REVOKE ALL ON FUNCTION tg_private.work_owner(), tg_private.work_connection() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION tg_private.work_owner(), tg_private.work_connection() TO tg_worker, tg_grant;

GRANT SELECT, UPDATE, DELETE ON tg_private.jobs, tg_private.calendar_event_mappings TO tg_worker;
GRANT SELECT, INSERT, UPDATE, DELETE ON tg_private.capture_sources TO tg_worker;
GRANT SELECT, INSERT, UPDATE, DELETE ON app.subscription_candidates TO tg_worker;
GRANT SELECT ON app.reminders, app.user_preferences TO tg_worker;
GRANT SELECT, UPDATE ON tg_private.integrations TO tg_worker;
GRANT SELECT, INSERT, UPDATE, DELETE ON tg_private.integrations, tg_private.integration_credentials
    TO tg_grant;
DO $review$
DECLARE
    rel regclass;
BEGIN
    FOREACH rel IN ARRAY ARRAY['tg_private.jobs'::regclass,
        'tg_private.calendar_event_mappings'::regclass, 'tg_private.capture_sources'::regclass]
    LOOP
        EXECUTE format('CREATE POLICY scoped_worker ON %s FOR ALL TO tg_worker
            USING (owner_id = tg_private.work_owner() AND integration_id = tg_private.work_connection())
            WITH CHECK (owner_id = tg_private.work_owner() AND integration_id = tg_private.work_connection())', rel);
    END LOOP;
END;
$review$;
CREATE POLICY worker_connection ON tg_private.integrations FOR ALL TO tg_worker
    USING (owner_id = tg_private.work_owner() AND id = tg_private.work_connection())
    WITH CHECK (owner_id = tg_private.work_owner() AND id = tg_private.work_connection());
CREATE POLICY grant_connection ON tg_private.integrations FOR ALL TO tg_grant
    USING (owner_id = tg_private.work_owner() AND id = tg_private.work_connection())
    WITH CHECK (owner_id = tg_private.work_owner() AND id = tg_private.work_connection());
CREATE POLICY grant_material ON tg_private.integration_credentials FOR ALL TO tg_grant
    USING (owner_id = tg_private.work_owner() AND integration_id = tg_private.work_connection())
    WITH CHECK (owner_id = tg_private.work_owner() AND integration_id = tg_private.work_connection());
CREATE POLICY worker_settings ON app.user_preferences FOR SELECT TO tg_worker
    USING (owner_id = tg_private.work_owner());
CREATE POLICY worker_prompt ON app.reminders FOR SELECT TO tg_worker
    USING (owner_id = tg_private.work_owner() AND EXISTS (
        SELECT 1 FROM tg_private.calendar_event_mappings m
        WHERE m.owner_id = reminders.owner_id AND m.reminder_id = reminders.id
          AND m.integration_id = tg_private.work_connection()));
CREATE POLICY worker_capture ON app.subscription_candidates FOR ALL TO tg_worker
    USING (owner_id = tg_private.work_owner() AND source_kind = 'gmail' AND EXISTS (
        SELECT 1 FROM tg_private.capture_sources s WHERE s.owner_id = subscription_candidates.owner_id
          AND s.id = subscription_candidates.source_id AND s.integration_id = tg_private.work_connection()))
    WITH CHECK (owner_id = tg_private.work_owner() AND source_kind = 'gmail' AND EXISTS (
        SELECT 1 FROM tg_private.capture_sources s WHERE s.owner_id = subscription_candidates.owner_id
          AND s.id = subscription_candidates.source_id AND s.integration_id = tg_private.work_connection()));

-- Scheduled expiry and account purge need separate, fixed-purpose entry points.
-- Leave their grants closed until TG-007 specifies the cleanup role, identity
-- bridge, function ownership, fixed search_path and revocation of default EXECUTE.
-- A deployment must set default privileges for each object-creating role and audit
-- inherited grants, API-exposed schemas, views/functions and future tables.
