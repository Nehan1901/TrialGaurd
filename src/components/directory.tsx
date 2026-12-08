"use client";

import { IndexLink as Link, useWorkspace } from "./workspace";
import { fileView, filePath, intentLabels } from "../local/presentation";
import { useRef, useState } from "react";
import { searchSubscriptions } from "../local/file-list";
import { DateLabel, FileMark, PageHeading } from "./files";
import shell from "./shell.module.css";
import styles from "./index.module.css";

export function Directory() {
  const { snapshot, now } = useWorkspace();
  const [filter, setFilter] = useState("current");
  const [intent, setIntent] = useState("");
  const [query, setQuery] = useState("");
  const search = useRef<HTMLInputElement>(null);
  if (!snapshot || !now) return null;
  const total = snapshot.records.length;
  const scoped = snapshot.records.filter(({ subscription }) =>
    (filter === "all" || (filter === "archived" ? !!subscription.archivedAt : !subscription.archivedAt)) &&
    (!intent || subscription.intent === intent));
  const matches = searchSubscriptions(scoped.map(r => fileView(r, now)), query)
    .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));

  if (!total) {
    return (
      <><PageHeading title="Subscriptions" /><section className={styles.empty}>
        <h2>No subscriptions yet</h2>
        <p><Link className={shell.button} href="/add">+ Add subscription</Link></p>
      </section></>
    );
  }

  return (
    <section aria-label="Subscription directory">
      <PageHeading title="Subscriptions" />
      <div className={styles.searchHeader}>
        <div className={styles.searchBox}>
          <label htmlFor="record-search">Search subscriptions</label>
          <input ref={search} id="record-search" name="subscription-search" type="search" autoComplete="off"
            value={query} placeholder="Search by name or status…"
            onChange={(event) => setQuery(event.target.value)} />
        </div>
        <label>Show files <select value={filter} onChange={e => setFilter(e.target.value)}>
          <option value="current">Current files</option><option value="archived">Archived files</option><option value="all">All files</option></select></label>
        <label>Intent <select value={intent} onChange={event => setIntent(event.target.value)}>
          <option value="">All intents</option>
          {Object.entries(intentLabels).map(([value,label]) => <option value={value} key={value}>{label}</option>)}
        </select></label>
        <Link className={shell.button} href="/add">+ Add subscription</Link>
        <p role="status" className={styles.meta}>{matches.length} of {total} {total === 1 ? "record" : "records"}</p>
      </div>
      {matches.length ? (
        <ul className={styles.directory}>
          {matches.map((record) => (
            <li key={record.id}>
              <Link href={filePath(record.id)}>
                <FileMark label={record.name} />
                <span className={styles.recordInfo}>
                  <strong>{record.name}</strong>
                  <small>{record.kind} · {record.category}</small>
                </span>
                <span className={styles.recordDate}>
                  {record.decision && <>{record.decision} <DateLabel value={record.action} /></>}
                  {!record.decision && (record.renewal ? <>Expected billing <DateLabel value={record.renewal} /></> : "Renewal unknown")}
                </span>
                <span className={styles.recordAmount}>{record.price ?? "Price unknown"}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className={styles.empty}>
          <h2>No matching subscriptions</h2>
          <p>Try another name or filter, or clear your search to see all records.</p>
          <button type="button" className={styles.secondary}
            onClick={() => {
              setQuery(""); setIntent(""); setFilter("all");
              search.current?.focus();
            }}>Clear search</button>
        </div>
      )}
    </section>
  );
}
