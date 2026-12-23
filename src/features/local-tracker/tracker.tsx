"use client";

import Link from "next/link";
import {
  useMemo,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  IconArchive,
  IconChartBar,
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconCircleCheck,
  IconDownload,
  IconMinus,
  IconPencil,
  IconPlus,
  IconUpload,
  IconUser,
} from "@tabler/icons-react";
import { ThemeControl } from "../../components/theme-control";
import { SocialLinks } from "../../components/social-links";
import { zoneGroups } from "./time-zones";
import { localDateAt, nextLocalDate } from "../../domain/dates";
import {
  BACKUP_LIMIT,
  dayView,
  habitInputSchema,
  isSingleEmoji,
  parseBackup,
  settingsOn,
  shiftDate,
  timeZoneSchema,
  type HabitInput,
  type LocalHabit,
  type TrackerData,
} from "./model";
import {
  currentBackup,
  getServerSnapshot,
  getSnapshot,
  initialise,
  perform,
  localCandidate,
  importLocalHistory,
  retryLastChange,
  replaceWithBackup,
  subscribe,
} from "../cloud-tracker/store";
import { SignOutButton } from "../auth/auth-buttons";
import styles from "./tracker.module.css";
import { BrandName } from "@/components/brand-name";

const sections = [
  { id: "habits", label: "Habits", Icon: IconCircleCheck },
  { id: "progress", label: "Progress", Icon: IconChartBar },
  { id: "profile", label: "Profile", Icon: IconUser },
] as const;
type Section = (typeof sections)[number]["id"];
const formatDay = (day: string) =>
  new Intl.DateTimeFormat("en", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${day}T12:00:00Z`));

function download(raw: string, name: string) {
  const url = URL.createObjectURL(
    new Blob([raw], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function HabitCheck({
  name,
  checked,
  disabled,
  onChange,
}: {
  name: string;
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => Promise<boolean>;
}) {
  const [requested, setRequested] = useState<boolean | null>(null);
  return (
    <label className={styles.checkbox}>
      <input
        type="checkbox"
        aria-label={`Mark ${name} complete`}
        aria-busy={requested !== null}
        checked={requested ?? checked}
        disabled={disabled || requested !== null}
        onChange={async (event) => {
          const next = event.target.checked;
          // A native checkbox needs an immediate controlled value. The score
          // still reflects saved data, and a failed save rolls this back.
          setRequested(next);
          try {
            await onChange(next);
          } finally {
            setRequested(null);
          }
        }}
      />
      <span>{requested !== null ? "Saving…" : "Done"}</span>
    </label>
  );
}

/** Native dropdown of every IANA zone, grouped by region with current offsets. */
function ZoneSelect({
  id,
  value,
  keep,
  onChange,
}: {
  id: string;
  value: string;
  keep: readonly string[];
  onChange: (zone: string) => void;
}) {
  const groups = useMemo(() => zoneGroups(keep), [keep]);
  return (
    <select
      id={id}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      required
    >
      {groups.map((group) => (
        <optgroup key={group.region} label={group.region}>
          {group.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}

function TimeZoneSetup({
  pending,
  onSave,
  cloud,
}: {
  pending: boolean;
  onSave: (zone: string) => void;
  cloud: boolean;
}) {
  const [detected] = useState(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
  );
  const [zone, setZone] = useState(detected);
  const keep = useMemo(() => [detected], [detected]);
  const [error, setError] = useState("");
  return (
    <section className={styles.panel} aria-labelledby="setup-title">
      <p className={styles.eyebrow}>A small beginning</p>
      <h1 id="setup-title">Make a little room for progress.</h1>
      <p>
        {cloud
          ? "Choose the timezone for your account. Your habits and history will be available on every device signed in with the same Google account."
          : "Choose your timezone. Habits are saved for your Google account in this browser while cloud sync is being connected."}
      </p>
      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          if (!timeZoneSchema.safeParse(zone).success) {
            setError("Choose a valid IANA timezone, such as America/Chicago.");
            return;
          }
          onSave(zone);
        }}
      >
        <label htmlFor="tracker-zone">Your timezone</label>
        <ZoneSelect
          id="tracker-zone"
          value={zone}
          keep={keep}
          onChange={setZone}
        />
        <p className={styles.hint}>
          We detected this from your device. You only choose it once; change it
          later in Profile if you move.
        </p>
        {error && <p role="alert">{error}</p>}
        <button className={styles.primary} disabled={pending}>
          Start tracking
        </button>
      </form>
    </section>
  );
}

/** Profile setting: change the account timezone after the one-time setup. */
function TimeZoneSettings({
  current,
  pending,
  onSave,
}: {
  current: string;
  pending: boolean;
  onSave: (zone: string) => Promise<boolean>;
}) {
  const [zone, setZone] = useState(current);
  const [error, setError] = useState("");
  const [detected] = useState(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
  );
  // Always offer the saved selection and the device zone, even if unlisted.
  const keep = useMemo(() => [current, detected], [current, detected]);
  return (
    <section className={styles.panel} aria-labelledby="timezone-title">
      <h2 id="timezone-title">Timezone</h2>
      <p role="status">
        Your days follow <strong>{current}</strong>.
      </p>
      <form
        className={styles.form}
        onSubmit={async (event) => {
          event.preventDefault();
          if (!timeZoneSchema.safeParse(zone).success) {
            setError("Choose a valid IANA timezone, such as America/Chicago.");
            return;
          }
          setError("");
          if (!(await onSave(zone)))
            setError("Your timezone could not be saved. Try again.");
        }}
      >
        <label htmlFor="settings-zone">Account timezone</label>
        <ZoneSelect
          id="settings-zone"
          value={zone}
          keep={keep}
          onChange={setZone}
        />
        {detected !== current && detected !== zone && (
          <button
            type="button"
            className={styles.button}
            onClick={() => setZone(detected)}
          >
            Use this device’s timezone ({detected})
          </button>
        )}
        <p className={styles.hint}>
          A change applies from now on. Days you already tracked keep their
          dates, targets and recorded timezone.
        </p>
        {error && <p role="alert">{error}</p>}
        <button
          className={styles.primary}
          disabled={pending || zone === current}
        >
          Save timezone
        </button>
      </form>
    </section>
  );
}

// Common habit emoji. Any other emoji can be typed in the field below them.
const suggestedIcons = [
  ["💧", "Water"],
  ["📚", "Reading"],
  ["🏃", "Running"],
  ["🧘", "Meditation"],
  ["🙏", "Prayer"],
  ["💪", "Strength"],
  ["🚶", "Walking"],
  ["😴", "Sleep"],
  ["🥗", "Healthy eating"],
  ["🍎", "Fruit"],
  ["✍️", "Writing"],
  ["💻", "Coding"],
  ["🎸", "Music"],
  ["🗣️", "Language"],
  ["🧹", "Cleaning"],
  ["💊", "Medicine"],
  ["🪥", "Brushing teeth"],
  ["🌱", "Growth"],
  ["☀️", "Morning"],
  ["📵", "Less phone"],
  ["💰", "Saving"],
  ["🎨", "Art"],
  ["🧠", "Learning"],
  ["❤️", "Kindness"],
] as const;

function HabitForm({
  initial,
  pending,
  onSave,
  onCancel,
}: {
  initial?: HabitInput;
  pending: boolean;
  onSave: (input: HabitInput) => Promise<boolean>;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [icon, setIcon] = useState(initial?.icon ?? "");
  const [customIcon, setCustomIcon] = useState(
    initial?.icon && !suggestedIcons.some(([value]) => value === initial.icon)
      ? initial.icon
      : "",
  );
  const [type, setType] = useState<"boolean" | "counter">(
    initial?.trackingType ?? "boolean",
  );
  const [target, setTarget] = useState(String(initial?.target ?? 1));
  const [unit, setUnit] = useState(initial?.unit ?? "");
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const chosen = icon.trim();
    if (chosen && !isSingleEmoji(chosen)) {
      setError("Choose a single emoji for the icon, or none.");
      return;
    }
    const result = habitInputSchema.safeParse({
      name,
      ...(chosen ? { icon: chosen } : {}),
      trackingType: type,
      target: type === "boolean" ? 1 : Number(target),
      unit: type === "boolean" ? "" : unit,
    });
    if (!result.success) {
      setError(
        "Use a name and a positive whole-number target, up to 1,000,000.",
      );
      return;
    }
    if (await onSave(result.data)) onCancel();
  }
  return (
    <section className={styles.panel} aria-labelledby="habit-form-title">
      <h2 id="habit-form-title">{initial ? "Edit habit" : "New habit"}</h2>
      <form className={styles.form} onSubmit={submit}>
        <label htmlFor="habit-name">Habit name</label>
        <input
          id="habit-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={120}
          required
          autoFocus
        />
        <fieldset className={styles.iconPicker}>
          <legend>Icon (optional)</legend>
          <div className={styles.iconChoices}>
            <label className={styles.iconChoice}>
              <input
                type="radio"
                name="habit-icon"
                checked={!icon}
                onChange={() => {
                  setIcon("");
                  setCustomIcon("");
                }}
              />
              <span aria-hidden="true">—</span>
              <span className="sr-only">No icon</span>
            </label>
            {suggestedIcons.map(([value, label]) => (
              <label key={value} className={styles.iconChoice}>
                <input
                  type="radio"
                  name="habit-icon"
                  checked={icon === value}
                  onChange={() => {
                    setIcon(value);
                    setCustomIcon("");
                  }}
                />
                <span aria-hidden="true">{value}</span>
                <span className="sr-only">{label}</span>
              </label>
            ))}
          </div>
          <label htmlFor="habit-icon-custom">Or type any emoji</label>
          <input
            id="habit-icon-custom"
            className={styles.iconInput}
            value={customIcon}
            onChange={(event) => {
              setCustomIcon(event.target.value);
              setIcon(event.target.value);
            }}
            maxLength={32}
            autoComplete="off"
            inputMode="text"
            placeholder="🙂"
          />
        </fieldset>
        <div className={styles.formColumns}>
          <div>
            <label htmlFor="habit-type">Tracking</label>
            <select
              id="habit-type"
              value={type}
              onChange={(event) =>
                setType(event.target.value as "boolean" | "counter")
              }
            >
              <option value="boolean">Checkbox</option>
              <option value="counter">Counter</option>
            </select>
          </div>
          {type === "counter" && (
            <>
              <div>
                <label htmlFor="habit-target">Daily target</label>
                <input
                  id="habit-target"
                  type="number"
                  min={1}
                  max={1_000_000}
                  step={1}
                  value={target}
                  onChange={(event) => setTarget(event.target.value)}
                  required
                />
              </div>
              <div>
                <label htmlFor="habit-unit">Unit (optional)</label>
                <input
                  id="habit-unit"
                  value={unit}
                  onChange={(event) => setUnit(event.target.value)}
                  maxLength={40}
                  placeholder="pages, glasses, minutes…"
                />
              </div>
            </>
          )}
        </div>
        <p className={styles.hint}>
          {initial
            ? "Name changes appear now. Target, tracking type and unit changes start tomorrow; earlier progress keeps its original goal."
            : "Starts today, at zero. Every increment earns its share of progress."}
        </p>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        <div className={styles.actions}>
          <button className={styles.primary} disabled={pending}>
            {initial ? "Save changes" : "Save habit"}
          </button>
          <button className={styles.button} type="button" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}

function Backups({
  data,
  pending,
  onReplace,
  cloud = true,
}: {
  data: TrackerData | null;
  pending: boolean;
  onReplace: (data: TrackerData) => Promise<boolean>;
  cloud?: boolean;
}) {
  const [candidate, setCandidate] = useState<TrackerData | null>(null);
  const [error, setError] = useState("");
  const [reading, setReading] = useState(false);
  function exportData(raw: () => string, filename: string) {
    try {
      download(raw(), filename);
      setError("");
    } catch {
      setError(
        "A backup could not be read. Check this browser's storage permissions.",
      );
    }
  }
  return (
    <section className={styles.panel} aria-labelledby="backup-title">
      <h2 id="backup-title">Keep a copy of your progress.</h2>
      <p>
        Save a private backup before restoring older history. Backups contain
        your habit names and history; store them somewhere you trust.
      </p>
      <div className={styles.actions}>
        <button
          className={styles.button}
          disabled={!data || pending}
          onClick={() => exportData(currentBackup, "habiting-backup.json")}
        >
          <IconDownload size={18} aria-hidden="true" />
          Download backup
        </button>
      </div>
      <label className={styles.importLabel} htmlFor="tracker-import">
        <IconUpload size={18} aria-hidden="true" />
        Restore a habiting backup (JSON, up to 2 MB)
      </label>
      <input
        id="tracker-import"
        type="file"
        accept="application/json,.json"
        disabled={pending || reading}
        onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          setReading(true);
          setCandidate(null);
          setError("");
          try {
            if (file.size > BACKUP_LIMIT) throw new Error();
            setCandidate(parseBackup(await file.text()));
          } catch {
            setError(
              "This is not a supported habiting backup, or exceeds 2 MB. Your saved data has not changed.",
            );
          } finally {
            setReading(false);
          }
        }}
      />
      {candidate && (
        <div className={styles.confirmation}>
          <h3>
            {cloud
              ? "Replace your cloud history?"
              : "Replace this browser’s history?"}
          </h3>
          <p>
            This backup contains {candidate.habits.length} habits and{" "}
            {candidate.progress.length} daily records in {candidate.timeZone}.
            {cloud
              ? "Restoring replaces this account’s history on every device."
              : "Restoring replaces this account’s history in this browser."}{" "}
            Download your current backup first if you want to keep it.
          </p>
          <div className={styles.actions}>
            <button
              className={styles.primary}
              disabled={pending}
              onClick={async () => {
                if (await onReplace(candidate)) setCandidate(null);
              }}
            >
              {cloud ? "Replace cloud history" : "Replace browser history"}
            </button>
            <button
              className={styles.button}
              onClick={() => setCandidate(null)}
            >
              Cancel restore
            </button>
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </section>
  );
}

export function CloudTracker({ email }: { email: string }) {
  const snapshot = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
  const { data, error, ready } = snapshot;
  const cloud = snapshot.mode === "cloud";
  const [section, setSection] = useState<Section>("habits");
  const [dayChoice, setDayChoice] = useState("today");
  const [editor, setEditor] = useState<"new" | LocalHabit | null>(null);
  const [saving, setPending] = useState(false);
  const pending = saving || snapshot.uncertain;
  const today = data
    ? localDateAt(new Date(snapshot.clock), data.timeZone)
    : "";
  const day = dayChoice === "today" ? today : dayChoice;
  const view = data ? dayView(data, day) : null;
  async function run(operation: () => Promise<void>) {
    setPending(true);
    try {
      await operation();
      return true;
    } catch {
      return false;
    } finally {
      setPending(false);
    }
  }
  function selectSection(next: Section) {
    setEditor(null);
    setSection(next);
  }
  function moveTab(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const key = event.key;
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(key)) return;
    event.preventDefault();
    const next =
      key === "Home"
        ? 0
        : key === "End"
          ? sections.length - 1
          : (index + (key === "ArrowRight" ? 1 : -1) + sections.length) %
            sections.length;
    selectSection(sections[next].id);
    document.getElementById(`tab-${sections[next].id}`)?.focus();
  }
  const header = (
    <header className={styles.header}>
      <Link className="brand" href="/">
        <BrandName />
      </Link>
      <div className={styles.actions}>
        <ThemeControl />
        <SignOutButton />
      </div>
    </header>
  );
  if (!ready)
    return (
      <div className={styles.setup}>
        {header}
        <p role="status">Opening your habits…</p>
      </div>
    );
  if (snapshot.locked)
    return (
      <div className={styles.setup}>
        {header}
        <main id="main" className={styles.panel}>
          <h1>Your habits are locked.</h1>
          <p>{snapshot.error}</p>
          <Link href="/login">Sign in with Google</Link>
        </main>
      </div>
    );
  const candidate = !data ? localCandidate() : null;
  const retry = snapshot.uncertain ? (
    <button
      className={styles.button}
      disabled={saving}
      onClick={() => {
        void run(retryLastChange);
      }}
    >
      Retry last change
    </button>
  ) : null;
  if (!data)
    return (
      <div className={styles.setup}>
        {header}
        <main id="main" className={styles.stack}>
          {error ? (
            <section className={styles.panel}>
              <h1>Your saved data needs attention.</h1>
              <p role="alert">{error}</p>
              {retry}
              <button
                className={styles.button}
                onClick={() => {
                  void run(() =>
                    import("../cloud-tracker/store").then((store) =>
                      store.refresh(),
                    ),
                  );
                }}
              >
                Try again
              </button>
            </section>
          ) : (
            <TimeZoneSetup
              cloud={cloud}
              pending={pending}
              onSave={(zone) => {
                void run(() => initialise(zone));
              }}
            />
          )}
          {candidate && !error && (
            <section className={styles.panel}>
              <h2>Bring your browser history with you.</h2>
              <p>
                This browser has {candidate.habits.length} habits and{" "}
                {candidate.progress.length} daily records in{" "}
                {candidate.timeZone}. Import them into {email} to see them on
                your other devices once cloud sync is connected. The original
                browser copy stays intact.
              </p>
              <button
                className={styles.primary}
                disabled={pending}
                onClick={() => {
                  void run(importLocalHistory);
                }}
              >
                Import browser history to my account
              </button>
            </section>
          )}
          {snapshot.accountId && !error && (
            <Backups
              cloud={cloud}
              data={null}
              pending={pending}
              onReplace={(value) => run(() => replaceWithBackup(value))}
            />
          )}
        </main>
      </div>
    );

  const archived = data.habits.filter(
    (habit) => settingsOn(habit, today)?.active === false,
  );
  const editInput =
    editor && editor !== "new"
      ? {
          name: editor.name,
          icon: editor.icon,
          ...settingsOn(editor, nextLocalDate(today))!,
        }
      : undefined;
  const initial: HabitInput | undefined = editInput
    ? {
        name: editInput.name,
        ...(editInput.icon ? { icon: editInput.icon } : {}),
        trackingType: editInput.trackingType,
        target: editInput.target,
        unit: editInput.unit,
      }
    : undefined;
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className={styles.app}>
        <aside className={styles.sidebar}>
          <Link className={styles.sidebarBrand} href="/">
            habiting<span>Small steps, every day.</span>
          </Link>
          <div
            className={styles.nav}
            role="tablist"
            aria-label="Tracker sections"
          >
            {sections.map(({ id, label, Icon }, index) => (
              <button
                key={id}
                role="tab"
                id={`tab-${id}`}
                aria-selected={section === id}
                aria-controls={section === id ? `panel-${id}` : undefined}
                tabIndex={section === id ? 0 : -1}
                onKeyDown={(event) => moveTab(event, index)}
                onClick={() => selectSection(id)}
              >
                <Icon size={21} stroke={1.75} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>
          <SocialLinks className={styles.sidebarLinks} />
        </aside>
        <div className={styles.workspace}>
          {header}
          <main id="main" className={styles.main}>
            {(error || !cloud) && (
              <div className={styles.localNote}>
                {error
                  ? "Saving needs attention"
                  : "Saved in this browser · Cloud sync is not connected"}{" "}
                · {email}
              </div>
            )}
            {error && (
              <p role="alert" className={styles.error}>
                {error}
              </p>
            )}
            {retry}
            {!snapshot.tabLock && (
              <p className={styles.hint}>
                This browser cannot coordinate writes across tabs. Use one
                tracker tab at a time.
              </p>
            )}
            {section === "habits" && (
              <section
                role="tabpanel"
                id="panel-habits"
                aria-labelledby="tab-habits"
                className={styles.stack}
              >
                <div className={styles.titleRow}>
                  <h1>Your habits.</h1>
                  <button
                    className={styles.primary}
                    onClick={() => setEditor("new")}
                    disabled={pending}
                  >
                    <IconPlus size={19} aria-hidden="true" />
                    New habit
                  </button>
                </div>
                <div className={styles.dateBar}>
                  <div className={styles.dateControls}>
                    <button
                      className={styles.iconButton}
                      aria-label="Previous day"
                      onClick={() => setDayChoice(shiftDate(day, -1))}
                    >
                      <IconChevronLeft size={20} aria-hidden="true" />
                    </button>
                    <label className={styles.dateLabel}>
                      Tracking date
                      <input
                        type="date"
                        aria-label="Tracking date"
                        value={day}
                        max={today}
                        onChange={(event) => {
                          if (event.target.value && event.target.value <= today)
                            setDayChoice(
                              event.target.value === today
                                ? "today"
                                : event.target.value,
                            );
                        }}
                      />
                    </label>
                    <button
                      className={styles.iconButton}
                      aria-label="Next day"
                      disabled={day >= today}
                      onClick={() =>
                        setDayChoice(
                          nextLocalDate(day) === today
                            ? "today"
                            : nextLocalDate(day),
                        )
                      }
                    >
                      <IconChevronRight size={20} aria-hidden="true" />
                    </button>
                  </div>
                  <button
                    className={styles.button}
                    onClick={() => setDayChoice("today")}
                  >
                    Today
                  </button>
                </div>
                {editor && (
                  <HabitForm
                    key={editor === "new" ? "new" : editor.id}
                    initial={initial}
                    pending={pending}
                    onCancel={() => setEditor(null)}
                    onSave={(input) =>
                      run(() =>
                        perform(
                          editor === "new"
                            ? { type: "add", input, expectedToday: today }
                            : {
                                type: "edit",
                                habitId: editor.id,
                                input,
                                expectedToday: today,
                              },
                        ),
                      )
                    }
                  />
                )}
                <section className={styles.summary} aria-label="Daily summary">
                  <div>
                    <p className={styles.eyebrow}>{formatDay(day)}</p>
                    <output
                      aria-label="Daily progress"
                      aria-live="polite"
                      className={styles.score}
                    >
                      {view!.score === null
                        ? "—"
                        : `${view!.score.toFixed(2)}%`}
                    </output>
                    <p>
                      {view!.total
                        ? `${view!.completed} of ${view!.total} habits complete.`
                        : "No habits tracked on this date."}
                    </p>
                  </div>
                  <svg
                    className={styles.ring}
                    viewBox="0 0 100 100"
                    role="img"
                    aria-label={
                      view!.score === null
                        ? "No daily score"
                        : `Daily progress: ${view!.score.toFixed(2)} percent`
                    }
                  >
                    <circle
                      className={styles.ringTrack}
                      cx="50"
                      cy="50"
                      r="40"
                    />
                    <circle
                      className={styles.ringValue}
                      cx="50"
                      cy="50"
                      r="40"
                      pathLength="100"
                      strokeDasharray={`${view!.score ?? 0} 100`}
                    />
                    <IconCheck
                      x="36"
                      y="36"
                      width="28"
                      height="28"
                      stroke={1.5}
                      aria-hidden="true"
                    />
                  </svg>
                </section>
                <div className={styles.stack}>
                  {view!.rows.map(
                    ({ habit, settings, entry, count, fraction }) => {
                      const tomorrow = settingsOn(habit, nextLocalDate(today))!;
                      const changing =
                        tomorrow.target !== settings.target ||
                        tomorrow.trackingType !== settings.trackingType ||
                        tomorrow.unit !== settings.unit;
                      return (
                        <article
                          key={habit.id}
                          className={`${styles.habit} ${fraction === 1 ? styles.complete : ""}`}
                          aria-label={habit.name}
                        >
                          <div className={styles.habitInfo}>
                            <h2>
                              {habit.icon && (
                                <span
                                  className={styles.habitIcon}
                                  aria-hidden="true"
                                >
                                  {habit.icon}
                                </span>
                              )}
                              {habit.name}
                            </h2>
                            <p>
                              {settings.trackingType === "counter"
                                ? `${count} / ${settings.target}${settings.unit ? ` ${settings.unit}` : ""}`
                                : count
                                  ? "Done for this day"
                                  : "One small step"}
                            </p>
                            <progress
                              max={settings.target}
                              value={count}
                              aria-label={`${habit.name} progress`}
                            />
                            {day === today && !tomorrow.active && (
                              <span className={styles.hint}>
                                Archives tomorrow
                              </span>
                            )}
                            {day === today && changing && (
                              <span className={styles.hint}>
                                Tomorrow: {tomorrow.target}{" "}
                                {tomorrow.unit ||
                                  (tomorrow.trackingType === "boolean"
                                    ? "check-in"
                                    : "steps")}
                              </span>
                            )}
                          </div>
                          <div className={styles.habitActions}>
                            {settings.trackingType === "boolean" ? (
                              <HabitCheck
                                key={`${habit.id}:${day}`}
                                name={habit.name}
                                checked={count === 1}
                                disabled={pending}
                                onChange={(checked) =>
                                  run(() =>
                                    perform({
                                      type: "check",
                                      habitId: habit.id,
                                      date: day,
                                      checked,
                                      expectedVersion: entry?.version ?? 0,
                                      expectedToday: today,
                                    }),
                                  )
                                }
                              />
                            ) : (
                              <div className={styles.counter}>
                                <button
                                  className={styles.iconButton}
                                  aria-label={`Decrease ${habit.name}`}
                                  disabled={pending || count === 0}
                                  onClick={() => {
                                    void run(() =>
                                      perform({
                                        type: "delta",
                                        habitId: habit.id,
                                        date: day,
                                        delta: -1,
                                        expectedToday: today,
                                      }),
                                    );
                                  }}
                                >
                                  <IconMinus size={19} aria-hidden="true" />
                                </button>
                                <span className={styles.count}>{count}</span>
                                <button
                                  className={styles.iconButton}
                                  aria-label={`Increase ${habit.name}`}
                                  disabled={
                                    pending || count === settings.target
                                  }
                                  onClick={() => {
                                    void run(() =>
                                      perform({
                                        type: "delta",
                                        habitId: habit.id,
                                        date: day,
                                        delta: 1,
                                        expectedToday: today,
                                      }),
                                    );
                                  }}
                                >
                                  <IconPlus size={19} aria-hidden="true" />
                                </button>
                              </div>
                            )}
                            <div className={styles.rowTools}>
                              <button
                                className={styles.iconButton}
                                aria-label={`Edit ${habit.name}`}
                                onClick={() => setEditor(habit)}
                                disabled={pending}
                              >
                                <IconPencil size={18} aria-hidden="true" />
                              </button>
                              <button
                                className={styles.iconButton}
                                aria-label={
                                  tomorrow.active
                                    ? `Archive ${habit.name}`
                                    : `Cancel archive for ${habit.name}`
                                }
                                disabled={pending}
                                onClick={() => {
                                  void run(() =>
                                    perform({
                                      type: "active",
                                      habitId: habit.id,
                                      active: !tomorrow.active,
                                      expectedToday: today,
                                    }),
                                  );
                                }}
                              >
                                <IconArchive size={18} aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    },
                  )}
                  {!view!.total && (
                    <div className={styles.empty}>
                      <IconCircleCheck
                        size={32}
                        stroke={1.5}
                        aria-hidden="true"
                      />
                      <h2>
                        {data.habits.length
                          ? "A little room to breathe."
                          : "Your first small step."}
                      </h2>
                      <p>
                        {data.habits.length
                          ? "Only habits active on this date contribute to your score. New habits start today."
                          : "Add a checkbox or a daily target. Your story starts at zero, with you."}
                      </p>
                      {!data.habits.length && (
                        <button
                          className={styles.button}
                          onClick={() => setEditor("new")}
                        >
                          Add your first habit
                        </button>
                      )}
                    </div>
                  )}
                </div>
                {!!archived.length && (
                  <details className={styles.panel}>
                    <summary>Archived habits ({archived.length})</summary>
                    {archived.map((habit) => {
                      const next = settingsOn(habit, nextLocalDate(today))!;
                      return (
                        <div key={habit.id} className={styles.archivedRow}>
                          <div>
                            <strong>
                              {habit.icon && (
                                <span
                                  className={styles.habitIcon}
                                  aria-hidden="true"
                                >
                                  {habit.icon}
                                </span>
                              )}
                              {habit.name}
                            </strong>
                            <p className={styles.hint}>
                              {next.active
                                ? "Restores tomorrow"
                                : "History kept. Restore starts tomorrow."}
                            </p>
                          </div>
                          <button
                            className={styles.button}
                            disabled={pending}
                            onClick={() => {
                              void run(() =>
                                perform({
                                  type: "active",
                                  habitId: habit.id,
                                  active: !next.active,
                                  expectedToday: today,
                                }),
                              );
                            }}
                          >
                            {next.active ? "Cancel restore" : "Restore"}
                          </button>
                        </div>
                      );
                    })}
                  </details>
                )}
              </section>
            )}
            {section === "progress" && (
              <section
                role="tabpanel"
                id="panel-progress"
                aria-labelledby="tab-progress"
                className={styles.stack}
              >
                <div>
                  <p className={styles.eyebrow}>Little things add up</p>
                  <h1>Your progress.</h1>
                  <p className={styles.muted}>
                    The last 14 calendar days. Missing progress on an eligible
                    day is zero; an untracked day has no score.
                  </p>
                </div>
                <div className={styles.panel}>
                  {Array.from({ length: 14 }, (_, index) =>
                    shiftDate(today, -index),
                  ).map((date) => {
                    const summary = dayView(data, date);
                    return (
                      <button
                        key={date}
                        className={styles.historyRow}
                        onClick={() => {
                          setDayChoice(date === today ? "today" : date);
                          selectSection("habits");
                        }}
                      >
                        <span>
                          {date === today ? "Today" : formatDay(date)}
                        </span>
                        <span>
                          {summary.score === null
                            ? "Untracked"
                            : `${summary.score.toFixed(2)}% · ${summary.completed}/${summary.total} complete`}
                        </span>
                        <IconChevronRight size={18} aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              </section>
            )}
            {section === "profile" && (
              <section
                role="tabpanel"
                id="panel-profile"
                aria-labelledby="tab-profile"
                className={styles.stack}
              >
                <div>
                  <p className={styles.eyebrow}>Your private space</p>
                  <h1>A home for your habits.</h1>
                </div>
                <section className={styles.panel}>
                  <h2>Your account</h2>
                  <p>
                    Signed in as {email}.{" "}
                    {cloud
                      ? "Open this same website and sign in with the same Google account on your phone to see your habits."
                      : "Your habits stay in this browser for this Google account. Cloud sync is not connected yet."}
                  </p>
                  <Link className={styles.button} href="/account">
                    Manage your account
                  </Link>
                </section>
                <section className={styles.panel}>
                  <h2>
                    {cloud
                      ? "Your habits, across devices."
                      : "Your account, on this browser."}
                  </h2>
                  <p>
                    {cloud
                      ? "Synced to your Google account."
                      : "Saved only in this browser. Keep a backup before switching devices."}
                  </p>
                </section>
                <TimeZoneSettings
                  key={data.timeZone}
                  current={data.timeZone}
                  pending={pending}
                  onSave={(zone) =>
                    run(() =>
                      perform({
                        type: "timezone",
                        timeZone: zone.trim(),
                        expectedToday: today,
                      }),
                    )
                  }
                />
                <Backups
                  cloud={cloud}
                  data={data}
                  pending={pending}
                  onReplace={(value) => run(() => replaceWithBackup(value))}
                />
              </section>
            )}
          </main>
        </div>
      </div>
    </>
  );
}
