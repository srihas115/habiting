import { IconSearch } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { ConfirmDialog } from "./confirm-dialog";
import { ShortcutCombo, useIsMac } from "./keyboard-shortcuts";
import { dayView, type TrackerData } from "./model";
import { isQuitDeleted } from "../quit/model";
import styles from "./tracker.module.css";

export const settingsIndex = {
  account: "Your account|Google email tracking since",
  timezone: "Timezone|time zone",
  appearance:
    "Appearance|dark light theme system ring rings progress green red classic #008000 #ff0800",
  themes:
    "Themes|color palette hunter green sage cream midnight lime lavender indigo ocean blue terracotta sand mint charcoal metallic brushed titanium gunmetal electric blue black steel gold",
  deletion: "When I delete a habit|timing tomorrow",
  habits: "Habits|move completed to bottom view list gallery",
  quit: "Quit|ask before resetting streak confirmation view list gallery indicator ring border bar tank fill",
  yearly: "Yearly|annual goals books tab show hide",
  notifications: "Notifications|reminders alerts time schedule push",
  shortcuts: "Keyboard shortcuts|hotkeys keybindings keystrokes ctrl cmd slash",
  appPin: "App PIN|lock",
  hiddenPin: "Hidden items PIN|lock decoy wrong fake plausible",
  hidden: "Hidden Habits|and quits unlock unhide",
  changelog: "Changelog|updates what's new release notes",
  deleted: "Deleted habits|restore",
  deletedQuits: "Deleted quits|restore",
  backups: "Backup & restore|import export JSON download",
  danger: "Danger zone|log out sign out delete all habits",
};
export type Setting = keyof typeof settingsIndex;
export function matchingSettings(query: string) {
  return (Object.keys(settingsIndex) as Setting[]).filter((key) =>
    settingsIndex[key]
      .replace("|", " ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
}
type Result = {
  section: "habits" | "quit" | "yearly" | "settings";
  label: string;
  year?: number;
  id: string;
};
export function UniversalSearch({
  data,
  today,
  onPick,
}: {
  data: TrackerData;
  today: string;
  onPick: (result: Result) => void;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const isMac = useIsMac();
  function close() {
    setOpen(false);
    setText("");
  }
  useEffect(() => {
    function handle(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.altKey ||
        document.querySelector("dialog[open]")
      )
        return;
      if (
        (event.metaKey || event.ctrlKey) &&
        !event.shiftKey &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        setOpen(true);
        return;
      }
      const isFindShortcut =
        (event.metaKey || event.ctrlKey) &&
        !event.shiftKey &&
        event.key.toLowerCase() === "f";
      if (
        !isFindShortcut &&
        (event.key !== "/" || event.ctrlKey || event.metaKey || event.shiftKey)
      )
        return;
      if (
        !isFindShortcut &&
        event.target instanceof HTMLElement &&
        (event.target.isContentEditable ||
          event.target.closest("input,textarea,select,[role=textbox]"))
      )
        return;
      const input = document.querySelector<HTMLInputElement>(
        '[role="tabpanel"] input[type="search"]',
      );
      if (input) {
        event.preventDefault();
        input.focus();
        input.select();
      }
    }
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, []);
  const query = text.trim().toLowerCase();
  const results: Result[] = open
    ? [
        ...dayView(data, today)
          .rows.filter(({ habit }) => habit.name.toLowerCase().includes(query))
          .map(({ habit }) => ({
            section: "habits" as const,
            label: habit.name,
            id: habit.id,
          })),
        ...(data.quits ?? [])
          .filter(
            (q) =>
              !q.hidden &&
              !isQuitDeleted(q) &&
              q.name.toLowerCase().includes(query),
          )
          .map((q) => ({ section: "quit" as const, label: q.name, id: q.id })),
        ...(data.preferences?.showYearlyTab !== false
          ? (data.yearlyGoals ?? [])
              .filter(
                (goal) =>
                  goal.name.toLowerCase().includes(query) ||
                  goal.unit.toLowerCase().includes(query),
              )
              .map((goal) => ({
                section: "yearly" as const,
                label: goal.name,
                year: goal.year,
                id: goal.id,
              }))
          : []),
        ...matchingSettings(query).map((id) => ({
          section: "settings" as const,
          label: settingsIndex[id].split("|")[0],
          id,
        })),
      ]
    : [];
  function pick(result: Result) {
    close();
    onPick(result);
  }
  return (
    <>
      <button
        type="button"
        className={`${styles.button} ${styles.searchTrigger}`}
        aria-keyshortcuts="Meta+k Control+k"
        title="Search all (⌘K / Ctrl+K)"
        onClick={() => setOpen(true)}
      >
        <span className={styles.searchTriggerLabel}>
          <IconSearch size={16} stroke={1.75} aria-hidden="true" />
          <span>Search all</span>
        </span>
        <ShortcutCombo keys={[isMac ? "⌘" : "Ctrl", "K"]} />
      </button>
      <ConfirmDialog
        open={open}
        title="Search all"
        onClose={close}
        actions={
          <button className={styles.button} onClick={close}>
            Close
          </button>
        }
      >
        <div
          className={styles.stack}
          onKeyDown={(event) => {
            if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
            const controls = Array.from(
              event.currentTarget.querySelectorAll<HTMLElement>(
                "input, button",
              ),
            );
            const index = controls.indexOf(
              document.activeElement as HTMLElement,
            );
            if (index < 0 || controls.length === 1) return;
            event.preventDefault();
            controls[
              (index + (event.key === "ArrowDown" ? 1 : -1) + controls.length) %
                controls.length
            ].focus();
          }}
        >
          <input
            className={styles.listSearch}
            type="search"
            autoFocus
            placeholder="Search habits, quits and settings"
            aria-label="Search all"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.nativeEvent.isComposing &&
                results.length
              )
                pick(results[0]);
            }}
          />
          <div className={styles.searchResults}>
            {results.map((result) => (
              <button
                type="button"
                className={styles.button}
                key={result.section + result.id}
                onClick={() => pick(result)}
              >
                <span>{result.label}</span>
                <small>
                  {result.section === "habits"
                    ? "Habit"
                    : result.section === "quit"
                      ? "Quit"
                      : result.section === "yearly"
                        ? `Yearly · ${result.year}`
                        : "Setting"}
                </small>
              </button>
            ))}
            {!results.length && <p role="status">No matches.</p>}
          </div>
        </div>
      </ConfirmDialog>
    </>
  );
}
