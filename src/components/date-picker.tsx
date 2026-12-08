"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { calendarWeeks, civilDay, civilToday, maxCivilDate, minCivilDate, parseCivilDate, shiftDay, shiftMonth } from "../demo/civil-date";
import styles from "./pickers.module.css";

const monthLabel = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
const dayLabel = new Intl.DateTimeFormat("en-US", { dateStyle: "full", timeZone: "UTC" });
const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const invalidDate = "Enter a valid date from 1900 to 9999 in YYYY-MM-DD format.";

type Props = {
  initialValue?: string;
  name: string;
  label: string;
  onChange: () => void;
};

export function DatePicker({ initialValue, name, label, onChange }: Props) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const activeDay = useRef<HTMLButtonElement>(null);
  const focusDay = useRef(false);
  const [value, setValue] = useState(initialValue ?? "");
  const [error, setError] = useState(false);
  const [cursor, setCursor] = useState<Date | null>(null);
  const [today, setToday] = useState<Date | null>(null);

  useEffect(() => {
    if (cursor && focusDay.current) {
      activeDay.current?.focus();
      focusDay.current = false;
    }
  }, [cursor]);

  function updateDate(next: string) {
    const invalid = next !== "" && !parseCivilDate(next);
    setValue(next);
    input.current?.setCustomValidity(invalid ? invalidDate : "");
    if (!invalid) setError(false);
    onChange();
  }

  function choose(date: Date | null) {
    updateDate(date ? civilDay(date) : "");
    panel.current?.hidePopover();
    trigger.current?.focus();
  }

  function move(date: Date | null, focus = false) {
    if (!date || date < minCivilDate || date > maxCivilDate) return;
    focusDay.current = focus;
    setCursor(date);
  }

  function handleDayKeys(event: KeyboardEvent<HTMLButtonElement>, day: Date) {
    const weekday = day.getUTCDay();
    const actions: Record<string, () => Date> = {
      ArrowLeft: () => shiftDay(day, -1),
      ArrowRight: () => shiftDay(day, 1),
      ArrowUp: () => shiftDay(day, -7),
      ArrowDown: () => shiftDay(day, 7),
      Home: () => shiftDay(day, -weekday),
      End: () => shiftDay(day, 6 - weekday),
      PageUp: () => shiftMonth(day, event.shiftKey ? -12 : -1),
      PageDown: () => shiftMonth(day, event.shiftKey ? 12 : 1),
    };
    if (!actions[event.key]) return;
    event.preventDefault();
    move(actions[event.key](), true);
  }

  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label} <small>(optional)</small></label>
      <div className={styles.dateInput}>
        <input ref={input} id={id} type="text" name={name} placeholder="YYYY-MM-DD" autoComplete="off" maxLength={10}
          value={value} aria-invalid={error || undefined} aria-describedby={error ? `${id}-error` : undefined}
          onChange={(event) => updateDate(event.target.value)}
          onBlur={() => setError(value !== "" && !parseCivilDate(value))}
          onInvalid={() => setError(true)} />
        <button type="button" ref={trigger} title={`Open ${label.toLowerCase()} calendar`} aria-label={`Open ${label.toLowerCase()} calendar`}
          aria-haspopup="dialog" popoverTarget={`${id}-calendar`}>
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
            <rect x="3.5" y="5.5" width="17" height="15" rx="2" />
            <path d="M3.5 10h17M8 3v5M16 3v5" />
          </svg>
        </button>
      </div>
      {error && <p className={styles.error} id={`${id}-error`}>{invalidDate}</p>}
      <div ref={panel} className={`${styles.popover} ${styles.calendar}`} id={`${id}-calendar`} popover="auto"
        role="dialog" aria-label={`Choose ${label.toLowerCase()}`} onToggle={(event) => {
          if (event.currentTarget.matches(":popover-open")) {
            const currentDate = civilToday();
            setToday(currentDate);
            move(parseCivilDate(value) ?? currentDate, true);
          } else {
            setCursor(null);
          }
        }}>
        {cursor && (
          <>
            <div className={styles.calendarHeader}>
              <button type="button" title="Previous month" aria-label="Previous month" disabled={shiftMonth(cursor, -1) < minCivilDate}
                onClick={() => move(shiftMonth(cursor, -1))}>‹</button>
              <strong aria-live="polite">{monthLabel.format(cursor)}</strong>
              <button type="button" title="Next month" aria-label="Next month" disabled={shiftMonth(cursor, 1) > maxCivilDate}
                onClick={() => move(shiftMonth(cursor, 1))}>›</button>
            </div>
            <table className={styles.days} aria-label={monthLabel.format(cursor)}>
              <thead><tr>{weekdays.map((day) => <th key={day} scope="col" abbr={day}>{day.slice(0, 2)}</th>)}</tr></thead>
              <tbody>{calendarWeeks(cursor).map((week, index) => (
                <tr key={index}>{week.map((date, column) => {
                  const active = date?.getTime() === cursor.getTime();
                  return (
                    <td key={column}>
                      {date && <button type="button" ref={active ? activeDay : undefined} tabIndex={active ? 0 : -1}
                        aria-label={dayLabel.format(date)} aria-pressed={civilDay(date) === value}
                        aria-current={date.getTime() === today?.getTime() ? "date" : undefined}
                        onKeyDown={(event) => handleDayKeys(event, date)} onClick={() => choose(date)}>
                        {date.getUTCDate()}
                      </button>}
                    </td>
                  );
                })}</tr>
              ))}</tbody>
            </table>
            <div className={styles.calendarFooter}>
              <button type="button" disabled={!value} onClick={() => choose(null)}>Clear</button>
              <button type="button" onClick={() => choose(today)}>Today</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
