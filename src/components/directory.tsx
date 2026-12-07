"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { searchSubscriptions, type Subscription } from "../demo/subscriptions";
import { DateLabel, FileMark } from "./files";
import styles from "./index.module.css";

export function Directory({ records }: { records: readonly Subscription[] }) {
  const [query, setQuery] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const matches = searchSubscriptions(records, query);

  if (!records.length) {
    return (
      <section className={styles.empty}>
        <h2>No subscriptions yet</h2>
        <p><Link href="/add">Preview filing a subscription</Link> to see how a record is organized.</p>
      </section>
    );
  }

  return (
    <section aria-label="Subscription directory">
      <div className={styles.searchHeader}>
        <div className={styles.searchBox}>
          <label htmlFor="record-search">Search subscriptions</label>
          <input ref={search} id="record-search" name="subscription-search" type="search" autoComplete="off"
            value={query} placeholder="e.g. Film…"
            onChange={(event) => setQuery(event.target.value)} />
        </div>
        <p role="status" className={styles.meta}>{matches.length} of {records.length} records</p>
      </div>
      {matches.length ? (
        <ul className={styles.directory}>
          {matches.map((record) => (
            <li key={record.id}>
              <Link href={`/subscriptions/${record.id}`}>
                <FileMark label={record.name} />
                <span className={styles.recordInfo}>
                  <strong>{record.name}</strong>
                  <small>{record.kind} · {record.category}</small>
                </span>
                <span className={styles.recordDate}>
                  {record.decision && <>{record.decision} <DateLabel value={record.action} /></>}
                  {!record.decision && (record.renewal ? <>Renews <DateLabel value={record.renewal} /></> : "Renewal unknown")}
                </span>
                <span className={styles.recordAmount}>{record.price ?? "Price unknown"}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className={styles.empty}>
          <h2>No matching subscriptions</h2>
          <p>Try another name or category, or clear your search to see all records.</p>
          <button type="button" className={styles.secondary}
            onClick={() => {
              setQuery("");
              search.current?.focus();
            }}>Clear search</button>
        </div>
      )}
    </section>
  );
}
