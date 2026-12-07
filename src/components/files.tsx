import { displayDate, type Subscription } from "../demo/subscriptions";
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
  if (!value) return <span>Unknown</span>;

  const { day, time } = displayDate(value);
  return <time dateTime={value}>{day} <small>at {time}</small></time>;
}

export function Dossier({ record }: { record: Subscription }) {
  return (
    <article aria-labelledby="file-name" className={styles.dossier}>
      <div className={styles.folderTab}>{record.kind}</div>
      <div className={styles.paper}>
        <div className={styles.fileTop}>
          <FileMark label={record.name} />
          <span>{record.category}</span>
        </div>
        <h1 className={styles.fileName} id="file-name">{record.name}</h1>
        <p className={styles.rate}>
          {record.price ?? "Price unknown"}<span>{record.cadence ?? "Cadence unknown"}</span>
        </p>
        <dl className={styles.deadlines}>
          <div className={styles.action} data-urgent={record.decision ? "true" : undefined}>
            <dt>{record.intent === "Continue subscription" ? "Buffered action time" : "Recommended action"}</dt>
            <dd>
              {record.decision && <span className={styles.decisionVerb}>{record.decision} </span>}
              <DateLabel value={record.action} />
              {record.actionBasis && <span className={styles.basis}>{record.actionBasis}</span>}
            </dd>
          </div>
          <div className={styles.otherDates}>
            <div><dt>Provider cancellation cutoff</dt><dd><DateLabel value={record.cutoff} /></dd></div>
            <div><dt>Expected renewal</dt><dd><DateLabel value={record.renewal} /></dd></div>
          </div>
        </dl>
        <dl className={styles.fileStates}>
          <div><dt>Your intent</dt><dd>{record.intent}</dd></div>
          <div><dt>Cancellation confirmation</dt><dd>Unconfirmed</dd></div>
          <div><dt>Reminder scheduling</dt><dd>Unscheduled</dd></div>
        </dl>
        <p className={styles.unavailable}>This is a sample file. Editing, cancellation recording and reminders are unavailable in this preview.</p>
      </div>
    </article>
  );
}
