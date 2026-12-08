"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import type { PickerOption } from "../demo/form-options";
import styles from "./pickers.module.css";

type Props = {
  initialValue?: string;
  errorId?: string;
  value?: string;
  name: string;
  label: string;
  options: readonly PickerOption[];
  searchLabel?: string;
  onChange: (value: string) => void;
};

export function OptionPicker({ errorId, value: controlled, initialValue, name, label, options, searchLabel, onChange }: Props) {
  const id = useId();
  const anchor = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [selection, setValue] = useState(initialValue ?? options[0]?.value ?? "");
  const value = controlled ?? selection;
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeOption, setActiveOption] = useState<string | null>(null);
  const selected = options.find((option) => option.value === value);
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = options.filter((option) => {
    const text = `${option.label} ${option.detail ?? ""}`.toLowerCase();
    return terms.every((term) => text.includes(term));
  });

  const tabStop = matches.find((option) => option.value === (activeOption ?? value)) ?? matches[0];

  useEffect(() => {
    if (!open) return;
    const target = search.current ?? panel.current?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]');
    target?.focus();
  }, [open]);

  function choose(option: PickerOption) {
    setValue(option.value);
    onChange(option.value);
    panel.current?.hidePopover();
    anchor.current?.focus();
  }

  function handleKeys(event: KeyboardEvent<HTMLDivElement>) {
    const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("li button"));
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    if (target === search.current) {
      if (event.key === "Enter") {
        event.preventDefault();
        if (matches.length === 1) choose(matches[0]);
      }
      if (event.key === "ArrowDown" && buttons.length) {
        event.preventDefault();
        buttons[0].focus();
      }
      return;
    }
    const index = buttons.indexOf(target as HTMLButtonElement);
    if (index < 0) return;

    const destinations: Record<string, HTMLElement | undefined> = {
      ArrowDown: buttons[index + 1] ?? buttons[0],
      ArrowUp: buttons[index - 1] ?? search.current ?? buttons.at(-1),
      Home: buttons[0],
      End: buttons.at(-1),
    };
    const next = destinations[event.key];
    if (next) {
      event.preventDefault();
      next.focus();
    }
  }

  return (
    <div className={styles.field}>
      <label id={`${id}-label`} htmlFor={id}>{label}</label>
      <button data-invalid={errorId ? true : undefined} aria-describedby={errorId} ref={anchor} id={id} type="button" className={styles.trigger} popoverTarget={`${id}-options`}
        aria-labelledby={`${id}-label ${id}-value`} aria-haspopup="dialog">
        <span id={`${id}-value`}>{selected?.label}</span>
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <input type="hidden" name={name} value={value} />
      <div ref={panel} id={`${id}-options`} className={styles.popover} popover="auto" role="dialog"
        aria-label={`Choose ${label.toLowerCase()}`} onKeyDown={handleKeys} onToggle={(event) => {
          const visible = event.currentTarget.matches(":popover-open");
          setOpen(visible);
          if (!visible) {
            setQuery("");
            setActiveOption(null);
          }
        }}>
        {open && (
          <>
            <div className={styles.menuHeading}>
              <strong>{label}</strong>
              <button type="button" className={styles.close} title="Close choices" aria-label="Close choices"
                onClick={() => {
                  panel.current?.hidePopover();
                  anchor.current?.focus();
                }}>×</button>
            </div>
            {searchLabel && <input ref={search} className={styles.filter} type="search" aria-label={searchLabel}
              placeholder={`${searchLabel}…`} value={query} onChange={(event) => setQuery(event.target.value)} />}
            {matches.length ? (
              <ul className={styles.options}>
                {matches.map((option) => (
                  <li key={option.value}>
                    <button type="button" onClick={() => choose(option)} aria-pressed={option.value === value}
                      tabIndex={option === tabStop ? 0 : -1} onFocus={() => setActiveOption(option.value)}>
                      <span>{option.label}{option.detail && <small>{option.detail}</small>}</span>
                      {option.value === value && <span className={styles.check} aria-hidden="true">✓</span>}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.noMatches} role="status">No matching options. Try another search.</p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
