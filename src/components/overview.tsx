"use client";
import { useState } from "react";
import { IndexLink as Link, useWorkspace } from "./workspace";
import { getDashboard } from "../application/queries";
import { displayDate, fileView, filePath } from "../local/presentation";
import { PageHeading } from "./files";
import { decisionRecords } from "../local/file-list";
import { DateLabel, FileMark } from "./files";
import shell from "./shell.module.css";
import styles from "./overview.module.css";

export function Overview() {
  const { snapshot, now, workspace } = useWorkspace();
  const [days, setDays] = useState<7 | 30 | 90>(7);
  if (!snapshot || !now) return <><PageHeading title="What’s coming up" /><Link href="/add">+ Add subscription</Link></>;
  const zone = workspace.reportingZone;
  const records = snapshot.records.filter(r => !r.subscription.archivedAt).map(r => fileView(r, now));
  const dashboard = getDashboard(snapshot, now, { zone, days });
  const needsReview = new Set([...dashboard.review.map(r => r.id), ...dashboard.urgency.filter(r => ["needs_review", "overdue"].includes(r.attention)).map(r => r.id)] as string[]);
  const upcoming = new Set<string>(dashboard.urgency.filter(row => ["upcoming", "action_due", "deadline_changed"].includes(row.attention)).map(row => row.id));
  const [next, ...later] = decisionRecords(records.filter(r => upcoming.has(r.id)));
  const date = next ? displayDate(next.action, zone) : null;
  const ticketDate = new Intl.DateTimeFormat("en-US", { timeZone: zone, weekday: "long", month: "long", day: "numeric" });
  const amounts = (rows: typeof dashboard.risk) => rows.map(r => r.currency + " " + r.amount).join(" · ") || "None known";
  const ticket = next ? ticketDate.formatToParts(new Date(next.action)) : [];
  const part = (type: string) => ticket.find((token) => token.type === type)?.value;

  return (
    <div className={styles.overview}>
      <div className={styles.heading}><PageHeading title="What’s coming up" context={new Date(now).toLocaleDateString("en-US", { timeZone: zone, dateStyle: "full" })} />{records.length > 0 && <Link href="/add">+ Add subscription</Link>}</div>
      {next && date ? (
        <article className={styles.feature} aria-labelledby="next-record">
          <div className={styles.featureCopy}>
            <span className={styles.tab}>Next decision{Date.parse(next.action) >= Date.parse(dashboard.window.end) && " · Beyond this period"}</span>
            <h2 id="next-record">{next.name}</h2>
            <p>{next.kind}<span aria-hidden="true"> / </span><strong>{next.price ?? "Price unknown"}</strong></p>
            <Link className={shell.button} href={filePath(next.id)}>Review subscription</Link>
          </div>
          <time dateTime={next.action} className={styles.ticket}>
            <span className={styles.srOnly}>{next.decision} {date.day} at {date.time}{next.estimated && " · Estimated"}</span>
            <span aria-hidden="true" className={styles.ticketVerb}>{next.decision}</span>
            <span aria-hidden="true" className={styles.ticketDay}>{part("day")}</span>
            <span aria-hidden="true">{part("weekday")}, {part("month")}</span>
            <strong aria-hidden="true">{date.time}{next.estimated && " · Estimated"}</strong>
          </time>
        </article>
      ) : (
        <section className={styles.empty}>
          <h2>{records.length ? needsReview.size ? "Review your files" : `No decisions in the next ${days} days` : "No subscriptions yet"}</h2>
          <p>{records.length ? needsReview.size ? "Check the files below for overdue or unresolved dates." : "Browse your files to review expected billing." : "File your first trial or subscription to track its next deadline."}</p>
          <Link className={shell.button} href={records.length ? "/subscriptions" : "/add"}>
            {records.length ? "Browse subscriptions" : "+ Add subscription"}
          </Link>
        </section>
      )}

      {needsReview.size > 0 && <section><h2>Needs review</h2><ul className={styles.queue}>{records.filter(r => needsReview.has(r.id)).map(r =>
        <li key={r.id}><Link href={filePath(r.id)}><FileMark label={r.name} /><span className={styles.queueCopy}><strong>{r.name}</strong><span>Check dates or status</span></span><span className={styles.arrow} /></Link></li>)}</ul></section>}
      {records.length > 0 && (
        <div className={styles.followUp}>
          <section aria-labelledby="more-heading">
            <h2 id="more-heading">{later.length ? "Also coming up" : "Subscription files"}</h2>
            {later.length > 0 && (
              <ul className={styles.queue}>
                {later.slice(0, 5).map((record) => (
                  <li key={record.id}>
                    <Link href={filePath(record.id)}>
                      <FileMark label={record.name} />
                      <span className={styles.queueCopy}>
                        <strong>{record.name}</strong>
                        <span>{record.decision} <DateLabel value={record.action} />{record.estimated && " · Estimated"}</span>
                      </span>
                      <span aria-hidden="true" className={styles.arrow} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Link className={styles.directory} href="/subscriptions">Browse {records.length} {records.length === 1 ? "subscription" : "subscriptions"}</Link>
          </section>
          <details className={styles.weekly}>
            <summary>Next {days} days <span>Spending summary · Risk and commitments</span></summary>
            <label className={styles.window}>Reporting period
              <select value={days} onChange={event => setDays(Number(event.target.value) as 7 | 30 | 90)}>
                {[7,30,90].map(n => <option key={n} value={n}>{n} days</option>)}
              </select>
            </label>
            <p className={styles.scope}>Active, unarchived files · {zone}</p>
            <dl>
              <div><dt>Known amount at risk</dt><dd>{amounts(dashboard.risk)}</dd></div>
              <div><dt>Price to resolve</dt><dd>{dashboard.unknownPriceCount.risk} at risk · {dashboard.unknownPriceCount.commitment} planned</dd></div>
              <div><dt>Planned commitment</dt><dd>{amounts(dashboard.commitment)}</dd></div>
            </dl>
          </details>
        </div>
      )}
    </div>
  );
}
