-- TG-006 design specimen, outside migration discovery. Do not apply.
-- Assumes Supabase auth.users(id uuid). Review roles separately in rls.proposed.sql.
-- All cross-table UUID references include the tenant. UUIDs for imported domain
-- records come from the validated import mapping. New IDs are minted once per command.
CREATE SCHEMA app;
CREATE SCHEMA tg_private;

CREATE DOMAIN app.positive_revision AS integer CHECK (VALUE > 0);
CREATE DOMAIN app.buffer_hours AS integer CHECK (VALUE BETWEEN 0 AND 8760);
-- Unconstrained numeric avoids typmod rounding before validation. The upper
-- bound also excludes NaN and positive infinity. Zero is a known amount.
CREATE DOMAIN app.price AS numeric CHECK
    (VALUE >= 0 AND VALUE < 100000000000000 AND scale(VALUE) <= 6);
CREATE DOMAIN app.currency_code AS text CHECK (VALUE ~ '^[A-Z]{3}$');
CREATE DOMAIN app.zone_name AS text CHECK (length(VALUE) BETWEEN 1 AND 128);
CREATE DOMAIN app.fact_source AS text CHECK
    (VALUE IN ('manual', 'reviewed_paste', 'reviewed_gmail', 'reviewed_selection', 'recurrence'));
CREATE DOMAIN app.life AS text CHECK
    (VALUE IN ('unknown', 'active_trial', 'active_paid', 'cancelled', 'expired'));
CREATE DOMAIN app.interval_unit AS text CHECK (VALUE IN ('day', 'week', 'month', 'year'));

-- Original is one bounded date token. The command validates its grammar, zone,
-- offset and consistency with the typed parts. Unknown dates carry no source text.
CREATE FUNCTION app.valid_boundary(
    precision_kind text, original text, civil date, wall time, instant timestamptz,
    zone app.zone_name, source app.fact_source
) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path = pg_catalog AS $$
    SELECT CASE
      WHEN precision_kind IS NULL THEN original IS NULL AND civil IS NULL AND wall IS NULL
        AND instant IS NULL AND zone IS NULL AND source IS NULL
      WHEN original IS NULL OR length(original) NOT BETWEEN 1 AND 80 OR source IS NULL THEN false
      WHEN precision_kind = 'civil_date' THEN civil IS NOT NULL AND wall IS NULL AND instant IS NULL
      WHEN precision_kind = 'wall_time' THEN civil IS NOT NULL AND wall IS NOT NULL AND instant IS NULL
      WHEN precision_kind = 'instant' THEN instant IS NOT NULL AND civil IS NULL AND wall IS NULL
      ELSE false END
$$;

CREATE TABLE app.user_preferences (
    owner_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    display_zone app.zone_name,
    default_buffer_hours app.buffer_hours NOT NULL DEFAULT 48,
    revision app.positive_revision NOT NULL DEFAULT 1,
    deleting_at timestamptz,
    -- Internal monotonic deletion fence. Never editable/importable as a preference.
    import_epoch bigint NOT NULL DEFAULT 1 CHECK (import_epoch > 0)
);

CREATE TABLE app.subscriptions (
    owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    id uuid NOT NULL,
    name text NOT NULL CHECK (length(trim(name)) BETWEEN 1 AND 160 AND length(name) <= 160),
    name_key text NOT NULL CHECK (length(name_key) BETWEEN 1 AND 320),
    origin_type text NOT NULL CHECK (origin_type IN ('trial', 'paid', 'unknown')),
    source app.fact_source NOT NULL,
    lifecycle app.life NOT NULL DEFAULT 'unknown',
    intent text NOT NULL DEFAULT 'decide_before_renewal' CHECK
        (intent IN ('cancel_before_renewal', 'decide_before_renewal', 'continue_subscription')),
    amount app.price,
    currency app.currency_code,
    cadence_count integer CHECK (cadence_count BETWEEN 1 AND 1000),
    cadence_unit app.interval_unit,
    anchor_date date,
    anchor_wall_time time,
    anchor_zone app.zone_name,
    anchor_sequence integer CHECK (anchor_sequence > 0),
    buffer_hours app.buffer_hours NOT NULL,
    cancellation_url text CHECK (length(cancellation_url) <= 2048 AND cancellation_url LIKE 'https://%'),
    notes text CHECK (length(notes) <= 2000),
    access_end_date date,
    archived_at timestamptz,
    revision app.positive_revision NOT NULL DEFAULT 1,
    schema_version smallint NOT NULL DEFAULT 1 CHECK (schema_version = 1),
    PRIMARY KEY (owner_id, id),
    CHECK (amount IS NULL OR currency IS NOT NULL),
    CHECK ((cadence_count IS NULL) = (cadence_unit IS NULL)),
    CHECK ((anchor_date IS NULL) = (anchor_sequence IS NULL)),
    CHECK (anchor_date IS NOT NULL OR (anchor_wall_time IS NULL AND anchor_zone IS NULL))
);
CREATE INDEX subscriptions_name ON app.subscriptions (owner_id, name_key);

CREATE TABLE app.renewal_occurrences (
    owner_id uuid NOT NULL,
    id uuid NOT NULL,
    subscription_id uuid NOT NULL,
    sequence_no integer NOT NULL CHECK (sequence_no > 0),
    kind text NOT NULL CHECK (kind IN ('trial_end', 'renewal', 'unresolved')),
    disposition text NOT NULL DEFAULT 'current' CHECK (disposition IN ('current', 'closed')),
    billing_precision text, billing_original text, billing_date date, billing_time time,
    billing_instant timestamptz, billing_zone app.zone_name, billing_source app.fact_source,
    cutoff_precision text, cutoff_original text, cutoff_date date, cutoff_time time,
    cutoff_instant timestamptz, cutoff_zone app.zone_name, cutoff_source app.fact_source,
    -- Snapshot for the active dashboard, backed by an acknowledgement history event.
    acknowledged_at timestamptz,
    acknowledged_revision app.positive_revision,
    PRIMARY KEY (owner_id, id),
    UNIQUE (owner_id, subscription_id, sequence_no),
    UNIQUE (owner_id, subscription_id, id),
    FOREIGN KEY (owner_id, subscription_id) REFERENCES app.subscriptions ON DELETE CASCADE,
    CHECK ((acknowledged_at IS NULL) = (acknowledged_revision IS NULL)),
    CHECK (app.valid_boundary(billing_precision, billing_original, billing_date, billing_time,
                              billing_instant, billing_zone, billing_source)),
    CHECK (app.valid_boundary(cutoff_precision, cutoff_original, cutoff_date, cutoff_time,
                              cutoff_instant, cutoff_zone, cutoff_source))
);
CREATE UNIQUE INDEX one_current_occurrence ON app.renewal_occurrences (owner_id, subscription_id)
    WHERE disposition = 'current';

CREATE TABLE app.subscription_events (
    owner_id uuid NOT NULL,
    id uuid NOT NULL,
    subscription_id uuid NOT NULL,
    occurrence_id uuid,
    at_revision app.positive_revision NOT NULL,
    happened_at timestamptz NOT NULL,
    action text NOT NULL CHECK (action IN ('created', 'edited', 'lifecycle', 'cancel_confirmed',
        'evidence_linked', 'advanced', 'date_corrected', 'acknowledged', 'snoozed',
        'immediate_prompt', 'archived', 'restored', 'merged')),
    source app.fact_source NOT NULL,
    previous_life app.life, resulting_life app.life,
    slot text CHECK (slot IN ('primary', 'early', 'follow_up')),
    seen_revision app.positive_revision,
    previous_action_at timestamptz, action_at timestamptz,
    PRIMARY KEY (owner_id, id),
    FOREIGN KEY (owner_id, subscription_id) REFERENCES app.subscriptions ON DELETE CASCADE,
    FOREIGN KEY (owner_id, subscription_id, occurrence_id)
        REFERENCES app.renewal_occurrences (owner_id, subscription_id, id) ON DELETE CASCADE,
    CHECK ((action IN ('lifecycle', 'cancel_confirmed')) =
           (previous_life IS NOT NULL AND resulting_life IS NOT NULL)),
    CHECK ((previous_life IS NULL) = (resulting_life IS NULL)),
    CHECK (action <> 'cancel_confirmed' OR (resulting_life = 'cancelled' AND source <> 'recurrence')),
    CHECK (action NOT IN ('acknowledged', 'snoozed', 'immediate_prompt', 'advanced', 'date_corrected')
           OR occurrence_id IS NOT NULL),
    CHECK (action <> 'acknowledged' OR seen_revision IS NOT NULL),
    CHECK (action <> 'immediate_prompt' OR slot IS NOT NULL)
);
CREATE INDEX events_history ON app.subscription_events (owner_id, subscription_id, at_revision);
CREATE UNIQUE INDEX one_immediate_per_slot ON app.subscription_events (owner_id, occurrence_id, slot)
    WHERE action = 'immediate_prompt';

CREATE TABLE app.reminders (
    owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    id uuid NOT NULL,
    occurrence_id uuid,
    slot text NOT NULL CHECK (slot IN ('primary', 'early', 'follow_up', 'device_test')),
    desired text NOT NULL CHECK (desired IN ('present', 'absent')),
    planned_at timestamptz,
    snooze_until timestamptz,
    plan_revision app.positive_revision NOT NULL DEFAULT 1,
    test_requested_at timestamptz,
    test_observation text CHECK (test_observation IN ('seen', 'not_seen')),
    PRIMARY KEY (owner_id, id),
    FOREIGN KEY (owner_id, occurrence_id) REFERENCES app.renewal_occurrences ON DELETE CASCADE,
    UNIQUE (owner_id, occurrence_id, slot),
    CHECK ((slot = 'device_test') = (occurrence_id IS NULL)),
    CHECK ((slot = 'device_test') = (test_requested_at IS NOT NULL)),
    CHECK (slot = 'device_test' OR test_observation IS NULL),
    CHECK (desired <> 'present' OR planned_at IS NOT NULL)
);

-- Private connection metadata includes provider identity and opaque mailbox cursor.
CREATE TABLE tg_private.integrations (
    owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    id uuid NOT NULL,
    feature text NOT NULL CHECK (feature IN ('calendar', 'gmail')),
    provider_subject text NOT NULL CHECK (length(provider_subject) BETWEEN 1 AND 255),
    status text NOT NULL CHECK (status IN ('connecting', 'connected', 'paused', 'disconnecting')),
    generation app.positive_revision NOT NULL DEFAULT 1,
    calendar_id text CHECK (length(calendar_id) BETWEEN 1 AND 1024),
    gmail_baseline text, gmail_checkpoint text, gmail_cursor text, lookback_start timestamptz,
    last_success_at timestamptz,
    PRIMARY KEY (owner_id, id),
    UNIQUE (owner_id, feature),
    UNIQUE (owner_id, id, feature),
    CHECK (feature = 'gmail' OR
        (gmail_baseline IS NULL AND gmail_checkpoint IS NULL AND gmail_cursor IS NULL AND lookback_start IS NULL)),
    CHECK (feature = 'calendar' OR calendar_id IS NULL),
    CHECK (length(gmail_baseline) <= 128 AND length(gmail_checkpoint) <= 128 AND length(gmail_cursor) <= 2048)
);

CREATE TABLE tg_private.integration_credentials (
    owner_id uuid NOT NULL,
    integration_id uuid NOT NULL,
    encrypted_grant bytea NOT NULL CHECK (octet_length(encrypted_grant) BETWEEN 1 AND 16384),
    key_version integer NOT NULL CHECK (key_version > 0),
    revision app.positive_revision NOT NULL DEFAULT 1,
    PRIMARY KEY (owner_id, integration_id),
    FOREIGN KEY (owner_id, integration_id) REFERENCES tg_private.integrations ON DELETE CASCADE
);

CREATE TABLE tg_private.calendar_event_mappings (
    owner_id uuid NOT NULL,
    id uuid NOT NULL,
    integration_id uuid NOT NULL,
    feature text NOT NULL DEFAULT 'calendar' CHECK (feature = 'calendar'),
    reminder_id uuid,
    calendar_id text NOT NULL CHECK (length(calendar_id) BETWEEN 1 AND 1024),
    provider_event_id text NOT NULL CHECK (provider_event_id ~ '^[0-9a-v]{5,128}$'),
    remote_etag text CHECK (length(remote_etag) <= 512),
    desired text NOT NULL CHECK (desired IN ('present', 'absent')),
    desired_revision app.positive_revision NOT NULL,
    applied_revision integer NOT NULL DEFAULT 0 CHECK (applied_revision BETWEEN 0 AND desired_revision),
    PRIMARY KEY (owner_id, id),
    UNIQUE (owner_id, integration_id, id),
    UNIQUE (owner_id, integration_id, calendar_id, provider_event_id),
    UNIQUE (owner_id, integration_id, reminder_id),
    FOREIGN KEY (owner_id, integration_id, feature)
        REFERENCES tg_private.integrations (owner_id, id, feature) ON DELETE CASCADE,
    FOREIGN KEY (owner_id, reminder_id) REFERENCES app.reminders,
    CHECK (reminder_id IS NOT NULL OR desired = 'absent')
);
-- Detach and request absence in the deletion transaction before deleting a reminder.

CREATE TABLE tg_private.jobs (
    owner_id uuid NOT NULL,
    id uuid NOT NULL,
    integration_id uuid NOT NULL,
    feature text NOT NULL CHECK (feature IN ('calendar', 'gmail')),
    kind text NOT NULL CHECK (kind IN ('calendar_reconcile', 'gmail_poll')),
    mapping_id uuid,
    generation app.positive_revision NOT NULL,
    desired_revision app.positive_revision NOT NULL,
    run_at timestamptz NOT NULL,
    priority smallint NOT NULL CHECK (priority BETWEEN 0 AND 9),
    state text NOT NULL DEFAULT 'ready' CHECK (state IN ('ready', 'leased', 'paused')),
    lease_token uuid, lease_until timestamptz,
    attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
    error_code text CHECK (error_code IN ('rate_limited', 'timeout', 'auth', 'conflict', 'unavailable', 'invalid')),
    error_at timestamptz,
    PRIMARY KEY (owner_id, id),
    FOREIGN KEY (owner_id, integration_id, feature)
        REFERENCES tg_private.integrations (owner_id, id, feature) ON DELETE CASCADE,
    FOREIGN KEY (owner_id, integration_id, mapping_id)
        REFERENCES tg_private.calendar_event_mappings (owner_id, integration_id, id) ON DELETE CASCADE,
    CHECK ((kind = 'calendar_reconcile') = (mapping_id IS NOT NULL)),
    CHECK ((kind = 'calendar_reconcile') = (feature = 'calendar')),
    CHECK ((lease_token IS NULL) = (lease_until IS NULL)),
    CHECK ((state = 'leased') = (lease_token IS NOT NULL)),
    CHECK ((error_code IS NULL) = (error_at IS NULL))
);
CREATE UNIQUE INDEX one_calendar_job ON tg_private.jobs (owner_id, mapping_id)
    WHERE kind = 'calendar_reconcile';
CREATE UNIQUE INDEX one_mailbox_job ON tg_private.jobs (owner_id, integration_id)
    WHERE kind = 'gmail_poll';
CREATE INDEX jobs_due ON tg_private.jobs (priority DESC, run_at) WHERE state = 'ready';
CREATE INDEX jobs_lease ON tg_private.jobs (lease_until) WHERE state = 'leased';

CREATE TABLE tg_private.import_records (
    owner_id uuid NOT NULL,
    dataset_id uuid NOT NULL, source_id uuid NOT NULL,
    subscription_id uuid NOT NULL,
    source_revision app.positive_revision NOT NULL,
    source_digest bytea NOT NULL CHECK (octet_length(source_digest) = 32),
    cloud_revision app.positive_revision NOT NULL,
    imported_at timestamptz NOT NULL,
    PRIMARY KEY (owner_id, dataset_id, source_id),
    FOREIGN KEY (owner_id, subscription_id) REFERENCES app.subscriptions ON DELETE CASCADE
);
CREATE INDEX imports_target ON tg_private.import_records (owner_id, subscription_id);

CREATE TABLE tg_private.capture_sources (
    owner_id uuid NOT NULL, id uuid NOT NULL, integration_id uuid NOT NULL,
    feature text NOT NULL DEFAULT 'gmail' CHECK (feature = 'gmail'),
    source_digest bytea NOT NULL CHECK (octet_length(source_digest) = 32),
    handled_at timestamptz NOT NULL, expires_at timestamptz NOT NULL,
    outcome text NOT NULL CHECK (outcome IN ('candidate', 'ignored', 'vanished', 'reviewed', 'dismissed')),
    PRIMARY KEY (owner_id, id),
    UNIQUE (owner_id, integration_id, source_digest),
    FOREIGN KEY (owner_id, integration_id, feature)
        REFERENCES tg_private.integrations (owner_id, id, feature) ON DELETE CASCADE,
    CHECK (expires_at > handled_at)
);
CREATE INDEX sources_expiry ON tg_private.capture_sources (expires_at);

CREATE TABLE app.subscription_candidates (
    owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    id uuid NOT NULL,
    source_id uuid,
    source_kind text NOT NULL CHECK (source_kind IN ('gmail', 'paste', 'selection')),
    kind text NOT NULL CHECK (kind IN ('trial', 'renewal', 'cancellation', 'uncertain')),
    created_at timestamptz NOT NULL,
    name text CHECK (length(name) BETWEEN 1 AND 160),
    amount app.price, currency app.currency_code,
    cadence_count integer CHECK (cadence_count BETWEEN 1 AND 1000),
    cadence_unit app.interval_unit,
    -- Parsed date tokens only. Review constructs full domain boundaries before saving.
    billing_token text CHECK (length(billing_token) BETWEEN 1 AND 80),
    cutoff_token text CHECK (length(cutoff_token) BETWEEN 1 AND 80),
    access_end_date date, source_zone app.zone_name,
    uncertain_fields text[] NOT NULL DEFAULT '{}',
    PRIMARY KEY (owner_id, id),
    FOREIGN KEY (owner_id, source_id) REFERENCES tg_private.capture_sources,
    CHECK (source_id IS NULL OR source_kind = 'gmail'),
    CHECK ((cadence_count IS NULL) = (cadence_unit IS NULL)),
    CHECK (cardinality(uncertain_fields) <= 9 AND array_position(uncertain_fields, NULL) IS NULL
        AND uncertain_fields <@ ARRAY['name','amount','currency','cadence','billing','cutoff','zone','access_end','kind'])
);
CREATE INDEX candidates_inbox ON app.subscription_candidates (owner_id, created_at);
CREATE INDEX candidates_expiry ON app.subscription_candidates (created_at);
CREATE INDEX candidates_source ON app.subscription_candidates (owner_id, source_id);
