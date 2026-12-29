import { useRef } from "react";
import { Keycap } from "./keyboard-shortcuts";
import styles from "./tracker.module.css";

export function ListSearch({
  items,
  value,
  onChange,
}: {
  items: "habits" | "quits" | "settings" | "yearly goals";
  value: string;
  onChange: (value: string) => void;
}) {
  const label = `Search ${items}`;
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div className={styles.searchField}>
      <input
        ref={inputRef}
        className={`${styles.listSearch} ${styles.listSearchWithHint}`}
        type="search"
        aria-keyshortcuts="/"
        title="Press / to search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
      {!value && (
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          title="Press / to search"
          className={styles.searchKey}
          onClick={() => inputRef.current?.focus()}
        >
          <Keycap>/</Keycap>
        </button>
      )}
    </div>
  );
}
