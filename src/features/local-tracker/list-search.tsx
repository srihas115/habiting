import styles from "./tracker.module.css";

export function ListSearch({
  items,
  value,
  onChange,
}: {
  items: "habits" | "quits" | "settings";
  value: string;
  onChange: (value: string) => void;
}) {
  const label = `Search ${items}`;
  return (
    <input
      className={styles.listSearch}
      type="search"
      aria-keyshortcuts="/"
      title="Press / to search"
      aria-label={label}
      placeholder={label}
      value={value}
      onChange={(event) => onChange(event.currentTarget.value)}
    />
  );
}
