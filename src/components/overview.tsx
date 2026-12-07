import Link from "next/link";
import { decisionRecords, demoZone, displayDate, weeklyAmounts, type Subscription } from "../demo/subscriptions";
import { DateLabel, FileMark } from "./files";
import shell from "./shell.module.css";
import styles from "./overview.module.css";

const ticketDate = new Intl.DateTimeFormat("en-US", {
  timeZone: demoZone,
  weekday: "long",
  month: "long",
  day: "numeric",
});

export function Overview({ records }: { records: readonly Subscription[] }) {
  const [next, ...later] = decisionRecords(records);
  const date = next ? displayDate(next.action) : null;
  const ticket = next ? ticketDate.formatToParts(new Date(next.action)) : [];
  const part = (type: string) => ticket.find((token) => token.type === type)?.value;

  return (
    <div className={styles.overview}>
      {next && date ? (
        <article className={styles.feature} aria-labelledby="next-record">
          <div className={styles.featureCopy}>
            <span className={styles.tab}>Next decision</span>
            <h2 id="next-record">{next.name}</h2>
            <p>{next.kind}<span aria-hidden="true"> / </span><strong>{next.price ?? "Price unknown"}</strong></p>
            <Link className={shell.button} href={`/subscriptions/${next.id}`}>Review subscription</Link>
          </div>
          <time dateTime={next.action} className={styles.ticket}>
            <span className={styles.srOnly}>{next.decision} {date.day} at {date.time}</span>
            <span aria-hidden="true" className={styles.ticketVerb}>{next.decision}</span>
            <span aria-hidden="true" className={styles.ticketDay}>{part("day")}</span>
            <span aria-hidden="true">{part("weekday")}, {part("month")}</span>
            <strong aria-hidden="true">{date.time}</strong>
          </time>
        </article>
      ) : (
        <section className={styles.empty}>
          <h2>{records.length ? "You’re caught up" : "No subscriptions yet"}</h2>
          <p>{records.length ? "There are no upcoming decisions in this sample." : "Preview filing a subscription to see how it works."}</p>
          <Link className={shell.button} href={records.length ? "/subscriptions" : "/add"}>
            {records.length ? "Browse subscriptions" : "File a subscription"}
          </Link>
        </section>
      )}

      {records.length > 0 && (
        <div className={styles.followUp}>
          <section aria-labelledby="more-heading">
            <h2 id="more-heading">{later.length ? "Also coming up" : "Subscription files"}</h2>
            {later.length > 0 && (
              <ul className={styles.queue}>
                {later.map((record) => (
                  <li key={record.id}>
                    <Link href={`/subscriptions/${record.id}`}>
                      <FileMark label={record.name} />
                      <span className={styles.queueCopy}>
                        <strong>{record.name}</strong>
                        <span>{record.decision} <DateLabel value={record.action} /></span>
                      </span>
                      <span aria-hidden="true" className={styles.arrow} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Link className={styles.directory} href="/subscriptions">Browse all {records.length} subscriptions</Link>
          </section>
          <details className={styles.weekly}>
            <summary>Next 7 days <span>Spending summary</span></summary>
            <dl>
              <div><dt>Known amount at risk</dt><dd>{weeklyAmounts.knownRisk}</dd></div>
              <div><dt>Price to resolve</dt><dd>{weeklyAmounts.unresolved}</dd></div>
              <div><dt>Planned commitment</dt><dd>{weeklyAmounts.planned}</dd></div>
            </dl>
          </details>
        </div>
      )}
    </div>
  );
}
