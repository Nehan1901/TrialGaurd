"use client";
import { Icon } from "./icon";
import { useEffect, useRef } from "react";
import type { Aggregate } from "../application/contracts";
import { getReminderPlan } from "../application/queries";
import { displayDate, fileView } from "../local/presentation";
import { useWorkspace } from "./workspace";
import type { Resolution } from "../domain/deadlines";
import styles from "./index.module.css";

export function PageHeading({ title, context }: {
  title: string;
  context?: string;
}) {
  return (
    <div className={styles.pageHeading}>
      {context && <p className={styles.context}>{context}</p>}
      <h1>{title}</h1>
    </div>
  );
}

export function FileMark({ label }: { label: string }) {
  return <span aria-hidden="true" className={styles.fileMark}>{label.charAt(0)}</span>;
}

export function DateLabel({ value }: { value: string | null }) {
  const { workspace } = useWorkspace();
  if (!value) return <span>Unknown</span>;

  const { day, time } = displayDate(value, workspace.reportingZone);
  return <time dateTime={value}>{day} <small>at {time}</small></time>;
}

export function BoundaryLabel({ fact }: { fact: Resolution }) {
  if (fact.boundary.precision === "unknown") return <>Unknown</>;
  if (fact.estimated && fact.boundary.precision === "civil_date")
    return <><time dateTime={fact.boundary.date}>{new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" }).format(new Date(fact.boundary.date + "T12:00:00Z"))}</time>
      <small className={styles.basis}>Time estimated at start of day · {fact.boundary.zone?.replaceAll("_", " ")}</small></>;
  if (fact.at) return <><DateLabel value={fact.at} /><details className={styles.source}><summary>Source time</summary>
    <small>{fact.boundary.original} · {fact.boundary.zone ?? "Source zone unknown"}</small></details></>;
  return <><DateLabel value={fact.at} /><small className={styles.basis}>{fact.boundary.original} · {fact.boundary.zone ?? "Source zone unknown"}
    {fact.uncertainty && " · " + fact.uncertainty.replaceAll("_", " ")}</small></>;
}
export function Dossier({ aggregate }: { aggregate: Aggregate }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const heading = title.current;
    if (heading && heading.getBoundingClientRect().bottom < 0) heading.scrollIntoView({block:"start"});
  }, [aggregate.subscription.id]);
  const { now } = useWorkspace();
  if (!now) return null;
  const record = fileView(aggregate, now);
  const { deadline, attention } = getReminderPlan(aggregate, now);
  const confirmation = aggregate.events.filter(e => e.action === "cancel_confirmed").at(-1);
  return (
    <article aria-labelledby="file-name" className={styles.dossier}>
      <div className={styles.folderTab}>{record.kind}</div>
      <div className={styles.paper}>
        <div className={styles.fileTop}>
          <FileMark label={record.name} />
          <span>{record.category}</span>
        </div>
        <h1 ref={title} className={styles.fileName} id="file-name">{record.name}</h1>
        <p className={styles.rate}>
          <strong>{record.price ?? "Price unknown"}</strong>{" "}<span>{record.cadence ?? "Cadence unknown"}</span>
        </p>
        <dl className={styles.deadlines}>
          <div className={styles.action} data-urgent={record.decision ? "true" : undefined}>
            <dt><Icon name="calendar"/>{record.intent === "Continue subscription" ? "Buffered action time" : "Recommended action"}</dt>
            <dd>
              {record.decision && <span className={styles.decisionVerb}>{record.decision} </span>}
              <DateLabel value={record.action} />
              {record.actionBasis && <span className={styles.basis}>{record.actionBasis}{(deadline.basis === "provider_cutoff" ? deadline.cutoff.estimated : deadline.billing.estimated) && " · Estimated"}{deadline.withheld && " · Provisional"}</span>}
            </dd>
          </div>
          <div className={styles.otherDates}>
            <div><dt><Icon name="clock"/>Provider cancellation cutoff</dt><dd><BoundaryLabel fact={deadline.cutoff} /></dd></div>
            <div><dt><Icon name="calendar"/>Expected renewal</dt><dd><BoundaryLabel fact={deadline.billing} /></dd></div>
          </div>
        </dl>
        <dl className={styles.fileStates}>
          <div><dt><Icon name="flag"/>Your intent</dt><dd>{record.intent}</dd></div>
          <div><dt><Icon name="shield"/>Cancellation confirmation</dt><dd>{confirmation ? <>Recorded <DateLabel value={confirmation.at} /></> : "Unconfirmed"}</dd></div>
          <div><dt><Icon name="bell"/>Reminder scheduling</dt><dd>Unscheduled</dd></div>
        </dl>
        <dl className={styles.fileStates}>
          <div><dt>Current occurrence</dt><dd>Billing cycle {aggregate.current.sequence} · {aggregate.current.kind.replaceAll("_", " ")}</dd></div>
          <div><dt>Attention</dt><dd>{{ acknowledged:"Reviewed", inactive:"Inactive", overdue:"Past deadline", action_due:"Action due", needs_review:"Needs review", upcoming:"Upcoming", deadline_changed:"Deadline changed" }[attention]}{deadline.withheld && " · Review date or time zone"}</dd></div>
          {aggregate.subscription.accessEndDate && <div><dt>Access through</dt><dd>{aggregate.subscription.accessEndDate}</dd></div>}
          {aggregate.subscription.notes && <div><dt>Notes</dt><dd>{aggregate.subscription.notes}</dd></div>}
          {aggregate.subscription.cancellationUrl && <div><dt>Provider cancellation page</dt><dd><a href={aggregate.subscription.cancellationUrl} target="_blank" rel="noreferrer noopener">Visit {new URL(aggregate.subscription.cancellationUrl).hostname}</a></dd></div>}
        </dl>
      </div>
    </article>
  );
}
