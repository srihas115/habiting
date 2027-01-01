"use client";
import {
  UniversalSearch,
  matchingSettings,
  type Setting,
} from "./universal-search";
import { KeyboardShortcuts, KeyboardShortcutsList } from "./keyboard-shortcuts";
import { ListSearch } from "../local-tracker/list-search";
import {
  SETTINGS_GROUPS,
  categoryForSetting,
  getSettingsCategory,
  type SettingsCategoryId,
} from "./settings-categories";
import settingsStyles from "./settings.module.css";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useTheme } from "next-themes";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  IconChartBar,
  IconCheck,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconCircleCheck,
  IconDownload,
  IconEye,
  IconEyeOff,
  IconFolder,
  IconLayoutGrid,
  IconLayoutList,
  IconLock,
  IconMinus,
  IconMoodPlus,
  IconPencil,
  IconPlayerPlay,
  IconPlus,
  IconSettings,
  IconShieldCheck,
  IconTargetArrow,
  IconUpload,
  IconTrash,
  IconRefresh,
  IconArrowBackUp,
  IconArrowDown,
  IconArrowUp,
  IconX,
} from "@tabler/icons-react";
import { ThemeControl } from "../../components/theme-control";
import { ThemePaletteSetting } from "../../components/theme-palette-setting";
import { SocialLinks } from "../../components/social-links";
import { zoneGroups } from "./time-zones";
import { elapsedBetween, formatElapsed } from "./elapsed";
import { PinSetup, PinUnlockDialog } from "./pin-setup";
import { PIN_PATTERN, verifyPinHash } from "./pin";
import { buildDecoyItems } from "./decoy";
import { localDateAt, nextLocalDate } from "../../domain/dates";
import {
  BACKUP_LIMIT,
  DEFAULT_TIMER_CONFIG,
  checklistItemsEqual,
  dayView,
  effectiveTrackingType,
  habitInputSchema,
  parseBackup,
  settingsOn,
  shiftDate,
  deletionExpiry,
  timerConfigEqual,
  trackingSince,
  timeZoneSchema,
  type ChecklistItem,
  type DeleteTiming,
  type HabitInput,
  type HabitRingColorMode,
  type HabitView,
  type HiddenDecoyContent,
  type HiddenDecoyMode,
  type TrackerCommand,
  type LocalHabit,
  type TimerConfig,
  type TimerDisplay,
  type TrackerData,
  type TrackingType,
} from "./model";
import {
  currentBackup,
  getServerSnapshot,
  getSnapshot,
  serverClockOffset,
  initialise,
  perform,
  localCandidate,
  importLocalHistory,
  retryLastChange,
  replaceWithBackup,
  subscribe,
} from "../cloud-tracker/store";
import { SignOutButton } from "../auth/auth-buttons";
import { MonthRings } from "../progress/month-rings";
import { HabitActivityChart } from "../progress/habit-activity-chart";
import { ConfirmDialog } from "./confirm-dialog";
import { ChangelogSetting } from "./changelog-setting";
import { FocusTimer } from "./focus-timer";
import { NotificationsSetting } from "./notifications-setting";
import { formatDuration } from "./timer";
import {
  defaultIntervalConfig,
  describeIntervalSchedule,
  intervalConfigEqual,
  normalizeDaysOfWeek,
  weekdayLabels,
  type IntervalConfig,
  type IntervalGoalType,
  type IntervalMode,
  type IntervalOffDayVisibility,
} from "./interval";
import {
  collectReminders,
  dueReminders,
  formatReminderTime,
  localTimeHHMM,
  readSentReminders,
  reminderNotificationContent,
  writeSentReminders,
} from "./reminders";
import { WhatsNewPopup } from "./whats-new-popup";
import {
  FolderBar,
  ManageFoldersDialog,
  MoveToFolderDialog,
  type FolderFilter,
} from "./folders";
import { HabitMenu } from "./habit-menu";
import { SortControl } from "./sort-control";
import { defaultSortPreference, moveId, sortHabits } from "./sort";
import styles from "./tracker.module.css";
import { BrandMark, BrandName } from "@/components/brand-name";
import { HabitIcon } from "../habit-icons/icons";

import {
  HiddenQuitsList,
  DeletedQuits,
  QuitAppearanceSettings,
  QuitTab,
} from "../quit/quit-tab";
import { YearlyTab } from "../yearly/yearly-tab";

const sections = [
  { id: "habits", label: "Habits", Icon: IconCircleCheck },
  { id: "quit", label: "Quit", Icon: IconShieldCheck },
  { id: "progress", label: "Progress", Icon: IconChartBar },
  { id: "yearly", label: "Yearly", Icon: IconTargetArrow },
  { id: "settings", label: "Settings", Icon: IconSettings },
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

function HabitChecklistItem({
  habitName,
  label,
  checked,
  disabled,
  onChange,
}: {
  habitName: string;
  label: string;
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => Promise<boolean>;
}) {
  const [requested, setRequested] = useState<boolean | null>(null);
  const isChecked = requested ?? checked;
  return (
    <label
      className={`${styles.checklistChip}${isChecked ? ` ${styles.checklistChipDone}` : ""}`}
    >
      <input
        type="checkbox"
        aria-label={`Mark ${habitName} — ${label} complete`}
        aria-busy={requested !== null}
        checked={isChecked}
        disabled={disabled || requested !== null}
        onChange={async (event) => {
          const next = event.target.checked;
          setRequested(next);
          try {
            await onChange(next);
          } finally {
            setRequested(null);
          }
        }}
      />
      <span>{requested !== null ? "Saving…" : label}</span>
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
      <h1 id="setup-title">Set your timezone</h1>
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
          later in Settings if you move.
        </p>
        {error && <p role="alert">{error}</p>}
        <button className={styles.primary} disabled={pending}>
          Start tracking
        </button>
      </form>
    </section>
  );
}

/** Log out button paired with the shared sign-out confirmation dialog. */
function LogOutButton({
  pending,
  className = styles.dangerOutline,
}: {
  pending: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <button
        type="button"
        className={className}
        aria-haspopup="dialog"
        disabled={pending}
        onClick={() => setOpen(true)}
      >
        Log out…
      </button>
      <ConfirmDialog
        open={open}
        title="Log out of habiting?"
        onClose={close}
        actions={
          <>
            <button type="button" className={styles.button} onClick={close}>
              Cancel
            </button>
            <SignOutButton />
          </>
        }
      >
        <p>
          You’ll be signed out on this device. Your habits stay in your account
          and come back when you sign in again.
        </p>
      </ConfirmDialog>
    </>
  );
}

type DangerAction = "logout" | "habits";
/** Account-level and irreversible actions, each behind a pop-up warning. */
function DangerZone({
  habitCount,
  pending,
  onDeleteAll,
  showHeading = true,
}: {
  habitCount: number;
  pending: boolean;
  onDeleteAll: () => Promise<boolean>;
  showHeading?: boolean;
}) {
  const [open, setOpen] = useState<DangerAction | null>(null);
  const [typed, setTyped] = useState("");
  const close = () => setOpen(null);
  const rows: [DangerAction, string, string, string][] = [
    [
      "logout",
      "Log out",
      "Sign out of habiting on this device. Your habits stay in your account.",
      "Log out…",
    ],
    [
      "habits",
      "Delete all habits",
      "Permanently delete every habit and all its history. This cannot be undone.",
      "Delete all habits…",
    ],
  ];
  return (
    <section
      className={`${styles.panel} ${styles.dangerZone}`}
      aria-labelledby={showHeading ? "danger-title" : undefined}
      aria-label={showHeading ? undefined : "Danger zone"}
    >
      {showHeading && <h2 id="danger-title">Danger zone</h2>}
      {rows.map(([action, title, description, label]) => (
        <div key={action} className={styles.dangerRow}>
          <div className={styles.dangerText}>
            <h3>{title}</h3>
            <p className={styles.hint}>{description}</p>
          </div>
          {action === "logout" ? (
            <LogOutButton pending={pending} />
          ) : (
            <button
              className={styles.dangerOutline}
              aria-haspopup="dialog"
              disabled={pending || !habitCount}
              onClick={() => {
                setTyped("");
                setOpen(action);
              }}
            >
              {label}
            </button>
          )}
        </div>
      ))}
      <ConfirmDialog
        open={open === "habits"}
        title="Delete all habits?"
        destructive
        onClose={close}
        actions={
          <>
            <button className={styles.button} onClick={close}>
              Cancel
            </button>
            <button
              className={styles.danger}
              form="delete-all-form"
              disabled={pending || typed !== "DELETE"}
            >
              Delete all habits
            </button>
          </>
        }
      >
        <form
          id="delete-all-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (typed !== "DELETE") return;
            void onDeleteAll().then((done) => {
              if (done) close();
            });
          }}
        >
          <p>
            This permanently deletes{" "}
            {habitCount === 1
              ? "your 1 habit and its history"
              : `all ${habitCount} habits and their history`}
            , on every device. This cannot be undone. Download a backup first if
            you might want them back. Your timezone and settings stay.
          </p>
          <label htmlFor="confirm-delete-all">Type DELETE to confirm</label>
          <input
            id="confirm-delete-all"
            className={styles.confirmInput}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
          />
        </form>
      </ConfirmDialog>
    </section>
  );
}

/** A live "tracking for" stopwatch from when the account started tracking. */
function TrackingSince({
  since,
  timeZone,
}: {
  since: string;
  timeZone: string;
}) {
  const start = useMemo(() => new Date(since), [since]);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <p className={styles.trackingSince}>
      Tracking since{" "}
      <time dateTime={since}>
        {new Intl.DateTimeFormat("en", {
          dateStyle: "long",
          timeZone,
        }).format(start)}
      </time>{" "}
      ·{" "}
      <span
        className={styles.stopwatch}
        role="timer"
        aria-label="Time tracking"
      >
        {formatElapsed(elapsedBetween(start, now))}
      </span>
    </p>
  );
}

/** Settings: whether Delete and Restore act right away, from tomorrow, or ask each time. */
type PinDialogMode = "set" | "change" | "remove" | null;

function PinGate({
  pinHash,
  onUnlock,
}: {
  pinHash: string;
  onUnlock: () => void;
}) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [shakeKey, setShakeKey] = useState(0);
  const [checking, setChecking] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!PIN_PATTERN.test(pin)) {
      setError("Enter your app PIN.");
      setShakeKey((k) => k + 1);
      return;
    }
    setChecking(true);
    try {
      const ok = await verifyPinHash(pin, pinHash);
      if (ok) {
        onUnlock();
      } else {
        setError("Incorrect PIN. Try again.");
        setShakeKey((k) => k + 1);
        setPin("");
      }
    } finally {
      setChecking(false);
    }
  }

  return (
    <section className={styles.pinGate} aria-labelledby="pin-gate-title">
      <div className={styles.pinIcon} aria-hidden="true">
        <IconLock size={22} stroke={1.75} />
      </div>
      <h1 id="pin-gate-title">Enter PIN</h1>
      <p className={styles.hint}>Enter your app PIN to unlock habits.</p>
      <form className={styles.form} onSubmit={submit}>
        <label htmlFor="pin-unlock-input" className="sr-only">
          4-digit PIN
        </label>
        <input
          key={shakeKey}
          id="pin-unlock-input"
          className={
            error ? `${styles.pinInput} ${styles.pinShake}` : styles.pinInput
          }
          aria-invalid={error ? true : undefined}
          type="password"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={4}
          autoComplete="off"
          placeholder="••••"
          value={pin}
          onChange={(event) => {
            setPin(event.target.value.replace(/\D/g, "").slice(0, 4));
            setError("");
          }}
          required
          autoFocus
        />
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        <button
          className={styles.primary}
          disabled={checking || pin.length !== 4}
        >
          {checking ? "Unlocking…" : "Unlock"}
        </button>
      </form>
    </section>
  );
}

function PinLockSetting({
  hidden = false,
  pinHash,
  pending,
  onSetPin,
  onLock,
}: {
  hidden?: boolean;
  pinHash?: string;
  pending: boolean;
  onSetPin: (hash: string | null) => Promise<boolean>;
  onLock: () => void;
}) {
  const titleId = useId();
  const [mode, setMode] = useState<PinDialogMode>(null);
  return (
    <section className={styles.panel} aria-labelledby={titleId}>
      <h2 id={titleId}>{hidden ? "Hidden items PIN" : "App PIN"}</h2>
      <p className={styles.hint}>
        {hidden
          ? "Protect hidden habits and quits with a separate 4-digit PIN."
          : "Require a 4-digit PIN to open the app."}{" "}
        There is no PIN recovery.
      </p>
      <div className={styles.actions}>
        {pinHash ? (
          <>
            {!hidden && (
              <button
                type="button"
                className={styles.button}
                disabled={pending}
                onClick={onLock}
              >
                Lock now
              </button>
            )}
            <button
              type="button"
              className={styles.button}
              disabled={pending}
              onClick={() => setMode("change")}
            >
              Change PIN
            </button>
            <button
              type="button"
              className={styles.dangerOutline}
              disabled={pending}
              onClick={() => setMode("remove")}
            >
              Remove PIN
            </button>
          </>
        ) : (
          <button
            type="button"
            className={styles.button}
            disabled={pending}
            onClick={() => setMode("set")}
          >
            Set 4-digit PIN
          </button>
        )}
      </div>
      {mode && (
        <PinSetup
          key={pinHash}
          mode={mode}
          hidden={hidden}
          pinHash={pinHash}
          pending={pending}
          onSetPin={onSetPin}
          onClose={() => setMode(null)}
        />
      )}
    </section>
  );
}

function DecoyHiddenList({
  data,
  today,
}: {
  data: TrackerData;
  today: string;
}) {
  const existingNames = useMemo(
    () => [
      ...data.habits.map((h) => h.name),
      ...(data.quits ?? []).map((q) => q.name),
    ],
    [data.habits, data.quits],
  );
  const items = useMemo(
    () =>
      buildDecoyItems(
        existingNames,
        `${data.createdAt ?? "habiting"}:${today.slice(0, 7)}`,
      ),
    [existingNames, data.createdAt, today],
  );
  const [counts, setCounts] = useState<Record<string, number>>(() =>
    Object.fromEntries(items.habits.map((h) => [h.id, h.initialCount])),
  );
  const [resetQuits, setResetQuits] = useState<Record<string, boolean>>({});
  return (
    <>
      {items.habits.length > 0 && (
        <div className={styles.habitList}>
          {items.habits.map((habit) => {
            const count = counts[habit.id] ?? habit.initialCount;
            const complete = count >= habit.target;
            return (
              <article
                key={habit.id}
                className={`${styles.habit} ${complete ? styles.complete : ""}`}
                aria-label={habit.name}
              >
                <div className={styles.habitInfo}>
                  <h2>
                    <HabitIcon
                      value={habit.icon}
                      className={styles.habitIcon}
                    />
                    {habit.name}
                  </h2>
                  {habit.trackingType === "counter" && (
                    <>
                      <p>
                        {count} / {habit.target}
                        {habit.unit ? ` ${habit.unit}` : ""}
                      </p>
                      <progress
                        max={habit.target}
                        value={count}
                        aria-label={`${habit.name} progress`}
                      />
                    </>
                  )}
                </div>
                <div className={styles.habitActions}>
                  {habit.trackingType === "boolean" ? (
                    <HabitCheck
                      name={habit.name}
                      checked={complete}
                      disabled={false}
                      onChange={async (checked) => {
                        setCounts((prev) => ({
                          ...prev,
                          [habit.id]: checked ? 1 : 0,
                        }));
                        return true;
                      }}
                    />
                  ) : (
                    <div className={styles.counter}>
                      <button
                        type="button"
                        className={styles.iconButton}
                        aria-label={`Decrease ${habit.name}`}
                        disabled={count === 0}
                        onClick={() =>
                          setCounts((prev) => ({
                            ...prev,
                            [habit.id]: Math.max(0, count - 1),
                          }))
                        }
                      >
                        <IconMinus size={19} aria-hidden="true" />
                      </button>
                      <span className={styles.count}>{count}</span>
                      <button
                        type="button"
                        className={styles.iconButton}
                        aria-label={`Increase ${habit.name}`}
                        disabled={count >= habit.target}
                        onClick={() =>
                          setCounts((prev) => ({
                            ...prev,
                            [habit.id]: Math.min(habit.target, count + 1),
                          }))
                        }
                      >
                        <IconPlus size={19} aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
      {items.quits.length > 0 && (
        <div className={styles.habitList}>
          {items.quits.map((quit) => {
            const days = resetQuits[quit.id] ? 0 : quit.daysClean;
            return (
              <article
                key={quit.id}
                className={styles.habit}
                aria-label={quit.name}
              >
                <div className={styles.habitInfo}>
                  <h2>
                    <HabitIcon value={quit.icon} className={styles.habitIcon} />
                    {quit.name}
                  </h2>
                  <p>{days === 1 ? "1 day" : `${days} days`} clean</p>
                </div>
                <div className={styles.habitActions}>
                  <button
                    type="button"
                    className={styles.button}
                    onClick={() =>
                      setResetQuits((prev) => ({ ...prev, [quit.id]: true }))
                    }
                  >
                    Start again…
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}

function HiddenDecoyPinSetting({
  realPinHash,
  decoyMode,
  decoyPinHash,
  decoyContent,
  pending,
  onSave,
}: {
  realPinHash: string;
  decoyMode: HiddenDecoyMode;
  decoyPinHash?: string | null;
  decoyContent: HiddenDecoyContent;
  pending: boolean;
  onSave: (patch: {
    hiddenDecoyMode?: HiddenDecoyMode;
    hiddenDecoyPinHash?: string | null;
    hiddenDecoyContent?: HiddenDecoyContent;
  }) => Promise<boolean>;
}) {
  const titleId = useId();
  const [authorized, setAuthorized] = useState(false);
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [pinDialogMode, setPinDialogMode] = useState<PinDialogMode>(null);
  const [modeChoice, setModeChoice] = useState<HiddenDecoyMode>(decoyMode);
  const [contentChoice, setContentChoice] =
    useState<HiddenDecoyContent>(decoyContent);

  return (
    <section className={styles.panel} aria-labelledby={titleId}>
      <h2 id={titleId}>Decoy PIN</h2>
      <p className={styles.hint}>
        Optionally show an empty or sample hidden list when a wrong PIN is
        entered. Enter your hidden items PIN to view or change these settings.
      </p>
      {!authorized ? (
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.button}
            disabled={pending}
            onClick={() => setVerifyOpen(true)}
          >
            Manage decoy PIN
          </button>
        </div>
      ) : (
        <div className={styles.stack} style={{ marginTop: 8 }}>
          <fieldset className={styles.choiceList} disabled={pending}>
            <legend>
              <h3>When to show the decoy list</h3>
            </legend>
            {(
              [
                [
                  "off",
                  "Off",
                  "Wrong PINs show an incorrect PIN error as usual.",
                ],
                [
                  "specific",
                  "Specific decoy PIN",
                  "Only a separate 4-digit decoy PIN opens the decoy list.",
                ],
                [
                  "any-wrong",
                  "Any wrong PIN",
                  "Every wrong 4-digit PIN silently opens the decoy list.",
                ],
              ] as const
            ).map(([key, label, desc]) => (
              <label key={key}>
                <input
                  type="radio"
                  name="hidden-decoy-mode"
                  checked={modeChoice === key}
                  onChange={() => {
                    setModeChoice(key);
                    void onSave({ hiddenDecoyMode: key }).then((saved) => {
                      if (!saved) setModeChoice(decoyMode);
                    });
                  }}
                />
                <span>
                  <span>{label}</span>
                  <span className={styles.muted}>{desc}</span>
                </span>
              </label>
            ))}
          </fieldset>

          {modeChoice === "specific" && (
            <div className={styles.stack}>
              <div className={styles.actions}>
                {decoyPinHash ? (
                  <>
                    <button
                      type="button"
                      className={styles.button}
                      disabled={pending}
                      onClick={() => setPinDialogMode("change")}
                    >
                      Change decoy PIN
                    </button>
                    <button
                      type="button"
                      className={styles.dangerOutline}
                      disabled={pending}
                      onClick={() => void onSave({ hiddenDecoyPinHash: null })}
                    >
                      Remove decoy PIN
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    className={styles.primary}
                    disabled={pending}
                    onClick={() => setPinDialogMode("set")}
                  >
                    Set decoy PIN
                  </button>
                )}
              </div>
              {!decoyPinHash && (
                <p className={styles.hint}>
                  Set a 4-digit decoy PIN to activate specific-PIN mode.
                </p>
              )}
            </div>
          )}

          {modeChoice !== "off" && (
            <fieldset className={styles.choiceList} disabled={pending}>
              <legend>
                <h3>What the decoy list shows</h3>
              </legend>
              {(
                [
                  ["empty", "Empty list", "Shows “No hidden habits or quits.”"],
                  [
                    "sample",
                    "Sample habits & quits",
                    "Shows harmless placeholder habits and quits that aren’t your real hidden items.",
                  ],
                ] as const
              ).map(([key, label, desc]) => (
                <label key={key}>
                  <input
                    type="radio"
                    name="hidden-decoy-content"
                    checked={contentChoice === key}
                    onChange={() => {
                      setContentChoice(key);
                      void onSave({ hiddenDecoyContent: key }).then((saved) => {
                        if (!saved) setContentChoice(decoyContent);
                      });
                    }}
                  />
                  <span>
                    <span>{label}</span>
                    <span className={styles.muted}>{desc}</span>
                  </span>
                </label>
              ))}
            </fieldset>
          )}

          <div className={styles.actions}>
            <button
              type="button"
              className={styles.button}
              onClick={() => setAuthorized(false)}
            >
              Done
            </button>
          </div>
        </div>
      )}

      {verifyOpen && (
        <PinUnlockDialog
          title="Hidden items PIN"
          prompt="Enter your real hidden items PIN"
          pinHash={realPinHash}
          pending={pending}
          onUnlock={() => {
            setAuthorized(true);
            setVerifyOpen(false);
          }}
          onClose={() => setVerifyOpen(false)}
        />
      )}
      {pinDialogMode && (
        <PinSetup
          key={decoyPinHash ?? "none"}
          mode={pinDialogMode}
          hidden
          titleOverride="Decoy PIN"
          pinHash={decoyPinHash ?? undefined}
          disallowHash={realPinHash}
          disallowMessage="Decoy PIN must be different from your real PIN."
          pending={pending}
          onSetPin={async (hash) => onSave({ hiddenDecoyPinHash: hash })}
          onClose={() => setPinDialogMode(null)}
        />
      )}
    </section>
  );
}

function HiddenHabitsSetting({
  renderHabit,
  data,
  today,
  pinHash,
  decoyMode,
  decoyPinHash,
  decoyContent,
  unlocked,
  unlockMode,
  pending,
  perform,
  notify,
  onUnlock,
  onUnlockDecoy,
  onLock,
  onUnhideHabit,
  onUnhideQuit,
}: {
  data: TrackerData;
  today: string;
  pinHash?: string;
  decoyMode: HiddenDecoyMode;
  decoyPinHash?: string | null;
  decoyContent: HiddenDecoyContent;
  unlocked: boolean;
  unlockMode: "real" | "decoy" | null;
  pending: boolean;
  perform: (command: TrackerCommand) => Promise<boolean>;
  notify: (value: Omit<Notice, "id">) => void;
  onUnlock: (hash: string) => void;
  onUnlockDecoy: (hash: string) => void;
  onLock: () => void;
  renderHabit: (
    row: ReturnType<typeof dayView>["rows"][number],
    day: string,
    unhide: (id: string) => void,
    onOpenDay: (date: string) => void,
  ) => React.ReactNode;
  onUnhideHabit: (habitId: string) => void;
  onUnhideQuit: (quitId: string) => void;
}) {
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [revealWithoutPin, setRevealWithoutPin] = useState(false);
  const [hiddenDayChoice, setHiddenDayChoice] = useState("today");

  const hiddenHabits = data.habits.filter((habit) => habit.hidden);
  const hiddenQuits = (data.quits ?? []).filter((quit) => quit.hidden);
  const showItems = pinHash ? unlocked : revealWithoutPin;
  const showDecoy = Boolean(pinHash) && unlocked && unlockMode === "decoy";
  const hiddenDay = hiddenDayChoice === "today" ? today : hiddenDayChoice;
  const hiddenHabitRows = dayView(data, hiddenDay, {
    includeHidden: true,
  }).rows.filter((row) => row.habit.hidden);
  const hiddenInactiveHabits = hiddenHabits.filter(
    (h) => !settingsOn(h, hiddenDay)?.active,
  );

  return (
    <section className={styles.panel} aria-labelledby="hidden-habits-title">
      <div className={styles.panelHead}>
        <h2 id="hidden-habits-title">Hidden Habits</h2>
      </div>
      <p className={styles.hint}>
        {pinHash
          ? "Hidden habits and quits are completely hidden from your lists. Enter your hidden items PIN to view, log, or manage them."
          : "Hidden habits and quits are completely hidden from your lists. Set a 4-digit PIN in PIN & lock to protect them."}
      </p>
      <div className={styles.actions}>
        {pinHash ? (
          unlocked ? (
            <button
              type="button"
              className={styles.button}
              disabled={pending}
              onClick={onLock}
            >
              Lock Hidden Habits
            </button>
          ) : (
            <button
              type="button"
              className={styles.primary}
              disabled={pending}
              onClick={() => setUnlockOpen(true)}
            >
              Unlock Hidden Habits
            </button>
          )
        ) : (
          (hiddenHabits.length > 0 || hiddenQuits.length > 0) && (
            <button
              type="button"
              className={styles.button}
              disabled={pending}
              onClick={() => setRevealWithoutPin((current) => !current)}
            >
              {revealWithoutPin ? "Hide hidden list" : "View hidden items"}
            </button>
          )
        )}
      </div>

      {showItems && (
        <div className={styles.stack} style={{ marginTop: 12 }}>
          {showDecoy ? (
            decoyContent === "sample" ? (
              <DecoyHiddenList data={data} today={today} />
            ) : (
              <p className={styles.hint}>No hidden habits or quits.</p>
            )
          ) : hiddenHabits.length === 0 && hiddenQuits.length === 0 ? (
            <p className={styles.hint}>No hidden habits or quits.</p>
          ) : (
            <>
              {hiddenHabits.length > 0 && (
                <>
                  <div className={styles.dateBar}>
                    <div className={styles.dateControls}>
                      <button
                        type="button"
                        className={styles.iconButton}
                        aria-label="Previous day for hidden habits"
                        onClick={() =>
                          setHiddenDayChoice(shiftDate(hiddenDay, -1))
                        }
                      >
                        <IconChevronLeft size={20} aria-hidden="true" />
                      </button>
                      <label className={styles.dateLabel}>
                        <span className="sr-only">
                          Tracking date for hidden habits
                        </span>
                        <input
                          type="date"
                          aria-label="Tracking date for hidden habits"
                          value={hiddenDay}
                          max={today}
                          onChange={(event) => {
                            if (
                              event.target.value &&
                              event.target.value <= today
                            )
                              setHiddenDayChoice(
                                event.target.value === today
                                  ? "today"
                                  : event.target.value,
                              );
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        className={styles.iconButton}
                        aria-label="Next day for hidden habits"
                        disabled={hiddenDay >= today}
                        onClick={() =>
                          setHiddenDayChoice(
                            nextLocalDate(hiddenDay) === today
                              ? "today"
                              : nextLocalDate(hiddenDay),
                          )
                        }
                      >
                        <IconChevronRight size={20} aria-hidden="true" />
                      </button>
                    </div>
                    {hiddenDay !== today && (
                      <button
                        type="button"
                        className={styles.button}
                        onClick={() => setHiddenDayChoice("today")}
                      >
                        Today
                      </button>
                    )}
                  </div>
                  <div className={styles.habitList}>
                    {hiddenHabitRows.map((row) =>
                      renderHabit(row, hiddenDay, onUnhideHabit, (date) =>
                        setHiddenDayChoice(date === today ? "today" : date),
                      ),
                    )}
                  </div>
                  {hiddenInactiveHabits.map((h) => (
                    <button
                      key={h.id}
                      className={styles.button}
                      disabled={pending}
                      onClick={() => onUnhideHabit(h.id)}
                    >
                      Unhide {h.name}
                    </button>
                  ))}
                </>
              )}
              {hiddenQuits.length > 0 && (
                <HiddenQuitsList
                  data={data}
                  today={today}
                  clockOffset={serverClockOffset()}
                  pending={pending}
                  perform={perform}
                  notify={notify}
                  onUnhide={onUnhideQuit}
                />
              )}
            </>
          )}
        </div>
      )}

      {unlockOpen && pinHash && (
        <PinUnlockDialog
          title="Unlock Hidden Habits"
          prompt="Enter your hidden items PIN"
          pinHash={pinHash}
          decoyMode={decoyMode}
          decoyPinHash={decoyPinHash}
          pending={pending}
          onUnlock={() => {
            onUnlock(pinHash);
            setUnlockOpen(false);
          }}
          onUnlockDecoy={() => {
            onUnlockDecoy(pinHash);
            setUnlockOpen(false);
          }}
          onClose={() => setUnlockOpen(false)}
        />
      )}
    </section>
  );
}

function AppearanceSetting({ showHeading = true }: { showHeading?: boolean }) {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    useMemo(() => () => () => {}, []),
    () => true,
    () => false,
  );
  const current = mounted ? (theme ?? "system") : "system";
  const options: ["light" | "dark" | "system", string][] = [
    ["light", "Light"],
    ["dark", "Dark"],
    ["system", "System"],
  ];
  return (
    <section
      className={styles.panel}
      aria-label={showHeading ? undefined : "Appearance"}
    >
      <fieldset className={styles.choiceList}>
        <legend className={showHeading ? undefined : "sr-only"}>
          {showHeading ? <h2>Appearance</h2> : "Appearance"}
        </legend>
        {options.map(([key, label]) => (
          <label key={key}>
            <input
              type="radio"
              name="appearance-theme"
              checked={current === key}
              onChange={() => setTheme(key)}
            />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>
    </section>
  );
}

function HabitRingColorsSetting({
  value,
  pending,
  onChange,
}: {
  value: HabitRingColorMode;
  pending: boolean;
  onChange: (value: HabitRingColorMode) => Promise<boolean>;
}) {
  const [checked, setChecked] = useState(value === "classic");
  return (
    <section className={styles.panel}>
      <div className={styles.choiceList}>
        <h2>Progress ring colors</h2>
        <label>
          <input
            type="checkbox"
            checked={checked}
            disabled={pending}
            onChange={(event) => {
              const next = event.target.checked;
              setChecked(next);
              void onChange(next ? "classic" : "theme").then((saved) => {
                if (!saved) setChecked(value === "classic");
              });
            }}
          />
          <span>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <span>Use classic green &amp; red rings</span>
              <span
                aria-hidden="true"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    backgroundColor: "#008000",
                    boxShadow: "inset 0 0 0 1px var(--border)",
                  }}
                />
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    backgroundColor: "#ff0800",
                    boxShadow: "inset 0 0 0 1px var(--border)",
                  }}
                />
              </span>
            </span>
            <span className={styles.muted}>
              Habits in #008000 and Quits on track in #FF0800 on the Progress
              calendar.
            </span>
          </span>
        </label>
      </div>
    </section>
  );
}

function DeleteTimingSetting({
  value,
  pending,
  onChange,
}: {
  value: DeleteTiming;
  pending: boolean;
  onChange: (value: DeleteTiming) => Promise<boolean>;
}) {
  // Shows the new choice at once; goes back if saving fails.
  const [choice, setChoice] = useState(value);
  const options: [DeleteTiming, string][] = [
    ["now", "Right away"],
    ["tomorrow", "From tomorrow"],
    ["ask", "Ask me each time"],
  ];
  return (
    <section className={styles.panel}>
      <fieldset className={styles.choiceList} disabled={pending}>
        <legend>
          <h2>When I delete a habit</h2>
        </legend>
        {options.map(([key, label]) => (
          <label key={key}>
            <input
              type="radio"
              name="delete-timing"
              checked={choice === key}
              onChange={() => {
                setChoice(key);
                void onChange(key).then((saved) => {
                  if (!saved) setChoice(value);
                });
              }}
            />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>
    </section>
  );
}

/** Settings: change the account timezone after the one-time setup. */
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
        <label htmlFor="settings-zone" className="sr-only">
          Account timezone
        </label>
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

const IconPicker = dynamic(() => import("../habit-icons/picker"), {
  ssr: false,
});

const trackingOptions: { value: TrackingType; label: string }[] = [
  { value: "boolean", label: "Checkbox" },
  { value: "counter", label: "Counter" },
  { value: "checklist", label: "Checklist" },
  { value: "timer", label: "Timer" },
  { value: "interval", label: "Interval" },
];

function TrackingSelect({
  id,
  value,
  onChange,
}: {
  id: string;
  value: TrackingType;
  onChange: (next: TrackingType) => void;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [open]);

  const currentLabel =
    trackingOptions.find((item) => item.value === value)?.label ?? "Checkbox";

  return (
    <div ref={rootRef} className={styles.selectWrap}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className={styles.selectTrigger}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => setOpen((was) => !was)}
      >
        <span>{currentLabel}</span>
        <IconChevronDown size={16} stroke={1.75} aria-hidden="true" />
      </button>
      {open && (
        <div
          id={listId}
          role="listbox"
          aria-label="Tracking"
          className={styles.selectMenu}
        >
          {trackingOptions.map((option) => {
            const selected = option.value === value;
            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={selected}
                className={styles.selectOption}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
              >
                <span className={styles.selectCheck}>
                  {selected && (
                    <IconCheck size={16} stroke={2} aria-hidden="true" />
                  )}
                </span>
                <span>{option.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

const habitPresets: {
  name: string;
  icon: string;
  trackingType: TrackingType;
  target: number;
  unit: string;
  itemLabels?: string[];
}[] = [
  {
    name: "Brush teeth",
    icon: "icon:droplet",
    trackingType: "checklist",
    target: 2,
    unit: "",
    itemLabels: ["Morning", "Evening"],
  },
  {
    name: "Reading",
    icon: "icon:book",
    trackingType: "counter",
    target: 10,
    unit: "pages",
  },
  {
    name: "Gym",
    icon: "icon:barbell",
    trackingType: "boolean",
    target: 1,
    unit: "",
  },
  {
    name: "Drink water",
    icon: "icon:droplet",
    trackingType: "counter",
    target: 8,
    unit: "glasses",
  },
  {
    name: "Walk",
    icon: "icon:walk",
    trackingType: "counter",
    target: 30,
    unit: "minutes",
  },
  {
    name: "Meditate",
    icon: "icon:yoga",
    trackingType: "counter",
    target: 10,
    unit: "minutes",
  },
  {
    name: "Journal",
    icon: "icon:pencil",
    trackingType: "boolean",
    target: 1,
    unit: "",
  },
];

function makeChecklistItem(label = ""): ChecklistItem {
  return { id: crypto.randomUUID(), label };
}

function HabitForm({
  formId,
  today,
  initial,
  onSave,
  onCancel,
}: {
  formId: string;
  today: string;
  initial?: HabitInput;
  onSave: (input: HabitInput, startsToday: boolean) => Promise<boolean>;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [icon, setIcon] = useState(initial?.icon ?? "");
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [picking, setPicking] = useState(false);
  const [startsToday, setStartsToday] = useState(true);
  const iconButton = useRef<HTMLButtonElement>(null);
  const [type, setType] = useState<TrackingType>(
    initial?.trackingType ?? "boolean",
  );
  const [target, setTarget] = useState(String(initial?.target ?? 1));
  const [unit, setUnit] = useState(initial?.unit ?? "");
  const [reminderTime, setReminderTime] = useState(initial?.reminderTime ?? "");
  const [timerMinutes, setTimerMinutes] = useState(() =>
    initial?.trackingType === "timer"
      ? String(Math.max(1, Math.round(initial.target / 60)))
      : "20",
  );
  const [timerDisplay, setTimerDisplay] = useState<TimerDisplay>(
    initial?.timer?.display ?? DEFAULT_TIMER_CONFIG.display,
  );
  const [focusLock, setFocusLock] = useState(
    initial?.timer?.focusLock ?? DEFAULT_TIMER_CONFIG.focusLock,
  );
  const [holdSeconds, setHoldSeconds] = useState(
    String(
      initial?.timer?.holdToExitSeconds ??
        DEFAULT_TIMER_CONFIG.holdToExitSeconds,
    ),
  );
  const [pauseOnHidden, setPauseOnHidden] = useState(
    initial?.timer?.pauseOnHidden ?? DEFAULT_TIMER_CONFIG.pauseOnHidden,
  );
  const [keepLockPastGoal, setKeepLockPastGoal] = useState(
    initial?.timer?.keepLockPastGoal ?? DEFAULT_TIMER_CONFIG.keepLockPastGoal,
  );
  const [items, setItems] = useState<ChecklistItem[]>(() =>
    initial?.items?.length
      ? initial.items.map((item) => ({ ...item }))
      : [makeChecklistItem("Morning"), makeChecklistItem("Evening")],
  );
  const initialInterval = initial?.interval ?? defaultIntervalConfig(today);
  const [intervalMode, setIntervalMode] = useState<IntervalMode>(
    initialInterval.mode,
  );
  const [intervalDays, setIntervalDays] = useState(
    String(initialInterval.intervalDays),
  );
  const [intervalAnchor, setIntervalAnchor] = useState(
    initialInterval.anchorDate,
  );
  const [intervalWeekdays, setIntervalWeekdays] = useState<number[]>(() =>
    normalizeDaysOfWeek(initialInterval.daysOfWeek),
  );
  const [intervalGoalType, setIntervalGoalType] = useState<IntervalGoalType>(
    initialInterval.goalType,
  );
  const [intervalOffDays, setIntervalOffDays] =
    useState<IntervalOffDayVisibility>(initialInterval.offDays);
  const [error, setError] = useState("");
  const selectedPreset =
    habitPresets.find(
      (preset) =>
        name === preset.name &&
        icon === preset.icon &&
        type === preset.trackingType &&
        (type === "boolean" ||
          (type === "checklist"
            ? preset.itemLabels?.length === items.length &&
              preset.itemLabels.every((label, i) => items[i]?.label === label)
            : target === String(preset.target) && unit === preset.unit)),
    )?.name ?? "";
  const trimmedItems = items.map((item) => ({
    id: item.id,
    label: item.label.trim(),
    ...(item.reminderTime ? { reminderTime: item.reminderTime } : {}),
  }));
  const cleanReminderTime = reminderTime.trim() || undefined;
  const parsedTimerConfig: TimerConfig = {
    display: timerDisplay,
    focusLock,
    holdToExitSeconds: Math.min(60, Math.max(3, Number(holdSeconds) || 15)),
    pauseOnHidden,
    keepLockPastGoal,
  };
  const parsedTimerSeconds = Math.max(
    60,
    Math.min(86_400, Math.round((Number(timerMinutes) || 0) * 60)),
  );
  const effectiveGoal = type === "interval" ? intervalGoalType : type;
  const parsedIntervalConfig: IntervalConfig = {
    mode: intervalMode,
    intervalDays: Math.min(365, Math.max(1, Number(intervalDays) || 3)),
    anchorDate: /^\d{4}-\d{2}-\d{2}$/.test(intervalAnchor)
      ? intervalAnchor
      : today,
    daysOfWeek: normalizeDaysOfWeek(
      intervalWeekdays.length > 0 ? intervalWeekdays : [1, 3, 5],
    ),
    goalType: intervalGoalType,
    offDays: intervalOffDays,
  };
  const goalChanged =
    !!initial &&
    (initial.trackingType !== type ||
      (effectiveGoal === "counter" &&
        (String(initial.target) !== target || initial.unit !== unit)) ||
      (type === "timer" &&
        (initial.target !== parsedTimerSeconds ||
          !timerConfigEqual(initial.timer, parsedTimerConfig))) ||
      (type === "interval" &&
        !intervalConfigEqual(initial.interval, parsedIntervalConfig)) ||
      (effectiveGoal !== "checklist" &&
        (initial.reminderTime ?? undefined) !== cleanReminderTime) ||
      (effectiveGoal === "checklist" &&
        !checklistItemsEqual(initial.items, trimmedItems)));
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const chosen = icon.trim();
    if (
      effectiveGoal === "checklist" &&
      (trimmedItems.length < 1 || trimmedItems.some((item) => !item.label))
    ) {
      setError("Give every check-in a label (or remove empty rows).");
      return;
    }
    if (
      type === "timer" &&
      (!Number.isFinite(Number(timerMinutes)) ||
        Number(timerMinutes) < 1 ||
        Number(timerMinutes) > 1440)
    ) {
      setError("Choose a goal duration between 1 and 1,440 minutes.");
      return;
    }
    if (
      type === "interval" &&
      intervalMode !== "weekly" &&
      (!Number.isInteger(Number(intervalDays)) ||
        Number(intervalDays) < 1 ||
        Number(intervalDays) > 365)
    ) {
      setError("Choose an interval between 1 and 365 days.");
      return;
    }
    if (
      type === "interval" &&
      intervalMode === "weekly" &&
      intervalWeekdays.length === 0
    ) {
      setError("Select at least one day of the week.");
      return;
    }
    const result = habitInputSchema.safeParse({
      name,
      ...(chosen ? { icon: chosen } : {}),
      trackingType: type,
      target:
        effectiveGoal === "boolean"
          ? 1
          : effectiveGoal === "checklist"
            ? trimmedItems.length
            : effectiveGoal === "timer"
              ? parsedTimerSeconds
              : Number(target),
      unit: effectiveGoal === "counter" ? unit : "",
      ...(effectiveGoal !== "checklist" && cleanReminderTime
        ? { reminderTime: cleanReminderTime }
        : {}),
      ...(effectiveGoal === "checklist" ? { items: trimmedItems } : {}),
      ...(type === "timer" ? { timer: parsedTimerConfig } : {}),
      ...(type === "interval" ? { interval: parsedIntervalConfig } : {}),
    });
    if (!result.success) {
      setError(
        effectiveGoal === "checklist"
          ? "Add a habit name and 1–20 labeled check-ins."
          : type === "timer"
            ? "Add a habit name, goal minutes (1–1,440), and hold duration (3–60s)."
            : type === "interval"
              ? "Add a habit name and valid schedule settings."
              : "Use a name and a positive whole-number target, up to 1,000,000.",
      );
      return;
    }
    if (await onSave(result.data, goalChanged && startsToday)) onCancel();
  }
  return (
    <form id={formId} className={styles.form} onSubmit={submit}>
      <div className={styles.iconField}>
        <button
          ref={iconButton}
          type="button"
          className={styles.iconTrigger}
          aria-label={icon ? "Change icon" : "Add icon"}
          aria-haspopup="dialog"
          aria-expanded={picking}
          onClick={() => setPicking((open) => !open)}
        >
          {icon ? (
            <HabitIcon value={icon} size={28} />
          ) : (
            <>
              <IconMoodPlus size={20} stroke={1.75} aria-hidden="true" />
              <span>Add icon</span>
            </>
          )}
        </button>
        {picking && (
          <IconPicker
            value={icon}
            onChange={setIcon}
            onClose={() => {
              setPicking(false);
              iconButton.current?.focus();
            }}
          />
        )}
      </div>
      {!initial && (
        <div className={styles.presetAccordion}>
          <button
            type="button"
            className={styles.presetToggle}
            aria-expanded={presetsOpen}
            aria-controls={`${formId}-presets`}
            onClick={() => setPresetsOpen((open) => !open)}
          >
            <span className={styles.presetTitle}>
              <span>Presets</span>
              <span className={styles.presetMeta}>
                {selectedPreset || "Optional"}
              </span>
            </span>
            <span className={styles.presetChevron} aria-hidden="true">
              <IconChevronDown size={16} stroke={1.75} />
            </span>
          </button>
          {presetsOpen && (
            <div id={`${formId}-presets`} className={styles.presetBody}>
              <p className={styles.presetLabel}>
                Choose a preset or add your own
              </p>
              <div className={styles.presetGrid}>
                <button
                  type="button"
                  className={
                    !selectedPreset
                      ? `${styles.presetCard} ${styles.presetActive}`
                      : styles.presetCard
                  }
                  onClick={() => {
                    setName("");
                    setIcon("");
                    setType("boolean");
                    setTarget("1");
                    setUnit("");
                    setItems([
                      makeChecklistItem("Morning"),
                      makeChecklistItem("Evening"),
                    ]);
                  }}
                >
                  <IconMoodPlus size={18} stroke={1.75} aria-hidden="true" />
                  <span>Custom</span>
                </button>
                {habitPresets.map((preset) => {
                  const selected = selectedPreset === preset.name;
                  return (
                    <button
                      key={preset.name}
                      type="button"
                      className={
                        selected
                          ? `${styles.presetCard} ${styles.presetActive}`
                          : styles.presetCard
                      }
                      onClick={() => {
                        setName(preset.name);
                        setIcon(preset.icon);
                        setType(preset.trackingType);
                        setTarget(String(preset.target));
                        setUnit(preset.unit);
                        if (preset.itemLabels?.length) {
                          setItems(
                            preset.itemLabels.map((label) =>
                              makeChecklistItem(label),
                            ),
                          );
                        }
                      }}
                    >
                      <HabitIcon value={preset.icon} size={18} />
                      <span>{preset.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
      <div>
        <label htmlFor="habit-name">Habit name</label>
        <input
          id="habit-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={120}
          required
          autoFocus
        />
      </div>
      <div className={styles.formColumns}>
        <div>
          <label htmlFor="habit-type">Tracking</label>
          <TrackingSelect id="habit-type" value={type} onChange={setType} />
        </div>
        {effectiveGoal === "counter" && (
          <>
            <div>
              <label htmlFor="habit-target">
                {type === "interval" ? "Interval target" : "Daily target"}
              </label>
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
      {type === "interval" && (
        <fieldset className={styles.checklistEditor}>
          <legend>Interval schedule</legend>
          <fieldset className={styles.choiceList}>
            <legend>Schedule mode</legend>
            <label>
              <input
                type="radio"
                name="interval-mode"
                checked={intervalMode === "every_days"}
                onChange={() => setIntervalMode("every_days")}
              />
              <span>
                <strong>Every N days</strong>
                <span className={styles.hint}>
                  Due on a repeating fixed schedule from a start date.
                </span>
              </span>
            </label>
            <label>
              <input
                type="radio"
                name="interval-mode"
                checked={intervalMode === "weekly"}
                onChange={() => setIntervalMode("weekly")}
              />
              <span>
                <strong>Weekly (specific days)</strong>
                <span className={styles.hint}>
                  Due on the days of the week you choose.
                </span>
              </span>
            </label>
            <label>
              <input
                type="radio"
                name="interval-mode"
                checked={intervalMode === "rolling"}
                onChange={() => setIntervalMode("rolling")}
              />
              <span>
                <strong>Rolling window</strong>
                <span className={styles.hint}>
                  Complete it anytime in the window to cover the next N−1 days.
                </span>
              </span>
            </label>
          </fieldset>
          {intervalMode !== "weekly" ? (
            <>
              <div>
                <label htmlFor="interval-days">
                  {intervalMode === "rolling"
                    ? "Window length (days)"
                    : "Repeat every (days)"}
                </label>
                <input
                  id="interval-days"
                  type="number"
                  min={1}
                  max={365}
                  step={1}
                  value={intervalDays}
                  onChange={(event) => setIntervalDays(event.target.value)}
                  required
                />
              </div>
              <div
                className={styles.intervalPresets}
                role="group"
                aria-label="Quick interval presets"
              >
                {[2, 3, 4, 5, 7, 14, 30].map((d) => (
                  <button
                    key={d}
                    type="button"
                    className={styles.intervalPresetBtn}
                    aria-pressed={Number(intervalDays) === d}
                    onClick={() => setIntervalDays(String(d))}
                  >
                    {d}d
                  </button>
                ))}
              </div>
              {intervalMode === "every_days" && (
                <div>
                  <label htmlFor="interval-anchor">First due date</label>
                  <input
                    id="interval-anchor"
                    type="date"
                    value={intervalAnchor}
                    onChange={(event) => setIntervalAnchor(event.target.value)}
                    required
                  />
                </div>
              )}
            </>
          ) : (
            <div>
              <p className={styles.hint} style={{ marginBottom: 8 }}>
                Choose the days this habit is due:
              </p>
              <div
                className={styles.intervalWeekdays}
                role="group"
                aria-label="Days of week"
              >
                {weekdayLabels.map((wd) => {
                  const selected = intervalWeekdays.includes(wd.value);
                  return (
                    <button
                      key={wd.value}
                      type="button"
                      className={styles.weekdayBtn}
                      aria-label={wd.name}
                      aria-pressed={selected}
                      onClick={() =>
                        setIntervalWeekdays((prev) =>
                          prev.includes(wd.value)
                            ? prev.filter((d) => d !== wd.value)
                            : normalizeDaysOfWeek([...prev, wd.value]),
                        )
                      }
                    >
                      {wd.short}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <div>
            <label htmlFor="interval-goal-type">Track each due day as</label>
            <select
              id="interval-goal-type"
              value={intervalGoalType}
              onChange={(event) =>
                setIntervalGoalType(event.target.value as IntervalGoalType)
              }
            >
              <option value="boolean">Checkbox (done / not done)</option>
              <option value="counter">
                Counter (custom target &amp; unit)
              </option>
              <option value="checklist">Checklist (named steps)</option>
            </select>
          </div>
          <fieldset className={styles.choiceList}>
            <legend>On off days</legend>
            <label>
              <input
                type="radio"
                name="interval-off-days"
                checked={intervalOffDays === "muted"}
                onChange={() => setIntervalOffDays("muted")}
              />
              <span>Show muted with next due date (lets you log early)</span>
            </label>
            <label>
              <input
                type="radio"
                name="interval-off-days"
                checked={intervalOffDays === "hide"}
                onChange={() => setIntervalOffDays("hide")}
              />
              <span>Hide from Habits list until due</span>
            </label>
          </fieldset>
          <p className={styles.hint}>
            Only due days count toward your daily score — off days never lower
            your percentage.
          </p>
        </fieldset>
      )}
      {type === "timer" && (
        <fieldset className={styles.checklistEditor}>
          <legend>Timer &amp; focus lock</legend>
          <div className={styles.formColumns}>
            <div>
              <label htmlFor="timer-minutes">Goal (minutes)</label>
              <input
                id="timer-minutes"
                type="number"
                min={1}
                max={1440}
                step={1}
                value={timerMinutes}
                onChange={(event) => setTimerMinutes(event.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="timer-display">Default view</label>
              <select
                id="timer-display"
                value={timerDisplay}
                onChange={(event) =>
                  setTimerDisplay(event.target.value as TimerDisplay)
                }
              >
                <option value="countdown">Countdown timer</option>
                <option value="stopwatch">Stopwatch</option>
                <option value="clock">Clock + progress</option>
              </select>
            </div>
          </div>
          <label className={styles.checkbox}>
            <input
              type="checkbox"
              checked={focusLock}
              onChange={(event) => setFocusLock(event.target.checked)}
            />
            <span>Focus lock (hold to exit in hard mode)</span>
          </label>
          {focusLock && (
            <>
              <div>
                <label htmlFor="timer-hold-seconds">
                  Hold to exit (seconds)
                </label>
                <input
                  id="timer-hold-seconds"
                  type="number"
                  min={3}
                  max={60}
                  step={1}
                  value={holdSeconds}
                  onChange={(event) => setHoldSeconds(event.target.value)}
                />
              </div>
              <label className={styles.checkbox}>
                <input
                  type="checkbox"
                  checked={keepLockPastGoal}
                  onChange={(event) =>
                    setKeepLockPastGoal(event.target.checked)
                  }
                />
                <span>Keep hard lock active after reaching goal</span>
              </label>
              <fieldset className={styles.choiceList}>
                <legend>When you leave this tab</legend>
                <label>
                  <input
                    type="radio"
                    name="timer-hidden-mode"
                    checked={!pauseOnHidden}
                    onChange={() => setPauseOnHidden(false)}
                  />
                  <span>Keep counting in background</span>
                </label>
                <label>
                  <input
                    type="radio"
                    name="timer-hidden-mode"
                    checked={pauseOnHidden}
                    onChange={() => setPauseOnHidden(true)}
                  />
                  <span>Pause automatically when tab is hidden</span>
                </label>
              </fieldset>
              <p className={styles.hint}>
                Browsers can’t lock your OS, so Focus Lock uses fullscreen, Wake
                Lock, and a hold-to-exit ring. After reaching the goal, it keeps
                counting extra time until you tap Done (score caps at 100%).
              </p>
            </>
          )}
        </fieldset>
      )}
      {effectiveGoal !== "checklist" && (
        <div>
          <label htmlFor="habit-reminder">Reminder time (optional)</label>
          <input
            id="habit-reminder"
            type="time"
            value={reminderTime}
            onChange={(event) => setReminderTime(event.target.value)}
          />
          <p className={styles.hint}>
            Uses your account timezone. Turn on alerts in Settings →
            Notifications.
          </p>
        </div>
      )}
      {effectiveGoal === "checklist" && (
        <fieldset className={styles.checklistEditor}>
          <legend>Check-ins</legend>
          <p className={styles.hint}>
            Name each part of the habit so you can see which one you completed
            or missed, with an optional reminder time for each. Each check-in
            earns equal credit toward today’s score.
          </p>
          <div className={styles.checklistEditorList}>
            {items.map((item, idx) => (
              <div key={item.id} className={styles.checklistEditorRow}>
                <input
                  value={item.label}
                  aria-label={`Check-in ${idx + 1}`}
                  placeholder={
                    idx === 0
                      ? "Morning"
                      : idx === 1
                        ? "Evening"
                        : "Check-in label"
                  }
                  maxLength={60}
                  onChange={(event) => {
                    const value = event.target.value;
                    setItems((prev) =>
                      prev.map((row) =>
                        row.id === item.id ? { ...row, label: value } : row,
                      ),
                    );
                  }}
                />
                <input
                  type="time"
                  aria-label={`Reminder time for check-in ${idx + 1}`}
                  value={item.reminderTime ?? ""}
                  onChange={(event) => {
                    const value = event.target.value || undefined;
                    setItems((prev) =>
                      prev.map((row) =>
                        row.id === item.id
                          ? { ...row, reminderTime: value }
                          : row,
                      ),
                    );
                  }}
                />
                <button
                  type="button"
                  className={styles.iconButton}
                  aria-label={`Remove check-in ${idx + 1}`}
                  disabled={items.length <= 1}
                  onClick={() =>
                    setItems((prev) => prev.filter((row) => row.id !== item.id))
                  }
                >
                  <IconTrash size={18} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
          {items.length < 20 && (
            <button
              type="button"
              className={styles.button}
              onClick={() =>
                setItems((prev) => [...prev, makeChecklistItem("")])
              }
            >
              <IconPlus size={18} aria-hidden="true" />
              Add check-in
            </button>
          )}
        </fieldset>
      )}
      {goalChanged && (
        <fieldset className={styles.startChoice}>
          <legend>Start this change</legend>
          <label>
            <input
              type="radio"
              name="starts"
              checked={startsToday}
              onChange={() => setStartsToday(true)}
            />
            Today
          </label>
          <label>
            <input
              type="radio"
              name="starts"
              checked={!startsToday}
              onChange={() => setStartsToday(false)}
            />
            Tomorrow
          </label>
          <p className={styles.hint}>
            {startsToday
              ? "Today’s progress carries over (a checked box counts as 1). Earlier days keep their goal."
              : "Today keeps its current goal."}
          </p>
        </fieldset>
      )}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

function Backups({
  data,
  pending,
  onReplace,
  cloud = true,
  showHeading = true,
}: {
  data: TrackerData | null;
  pending: boolean;
  onReplace: (data: TrackerData) => Promise<boolean>;
  cloud?: boolean;
  showHeading?: boolean;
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
    <section
      className={styles.panel}
      aria-labelledby={showHeading ? "backup-title" : undefined}
      aria-label={showHeading ? undefined : "Backup & restore"}
    >
      {showHeading && <h2 id="backup-title">Backup &amp; restore</h2>}
      <p className={styles.hint}>
        Saves a .json file locally. Google Drive backup sync coming soon.
      </p>
      <div className={styles.actions}>
        <button
          type="button"
          className={styles.button}
          disabled={!data || pending}
          onClick={() => exportData(currentBackup, "habiting-backup.json")}
        >
          <IconDownload size={18} aria-hidden="true" />
          Download backup
        </button>
        <label className={styles.fileButton} htmlFor="tracker-import">
          <IconUpload size={18} aria-hidden="true" />
          <span>
            Restore backup
            <span className="sr-only">
              {" "}
              (Restore a habiting backup, JSON up to 2 MB)
            </span>
          </span>
        </label>
        <input
          id="tracker-import"
          className="sr-only"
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
      </div>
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

const CONFETTI_PIECES = [
  {
    dx: -76,
    dy: -46,
    rot: -210,
    delay: 0,
    color: "var(--primary)",
    round: false,
  },
  {
    dx: -52,
    dy: -66,
    rot: 140,
    delay: 20,
    color: "var(--warning)",
    round: true,
  },
  {
    dx: -24,
    dy: -74,
    rot: -160,
    delay: 10,
    color: "var(--quit-progress)",
    round: false,
  },
  { dx: 8, dy: -78, rot: 190, delay: 30, color: "var(--primary)", round: true },
  {
    dx: 36,
    dy: -70,
    rot: -120,
    delay: 15,
    color: "var(--warning)",
    round: false,
  },
  {
    dx: 64,
    dy: -56,
    rot: 220,
    delay: 25,
    color: "var(--quit-progress)",
    round: false,
  },
  { dx: 84, dy: -28, rot: 150, delay: 5, color: "var(--primary)", round: true },
  {
    dx: 82,
    dy: 12,
    rot: -180,
    delay: 40,
    color: "var(--warning)",
    round: false,
  },
  {
    dx: 56,
    dy: 34,
    rot: 130,
    delay: 35,
    color: "var(--quit-progress)",
    round: true,
  },
  {
    dx: 22,
    dy: 42,
    rot: -140,
    delay: 20,
    color: "var(--primary)",
    round: false,
  },
  {
    dx: -18,
    dy: 40,
    rot: 170,
    delay: 30,
    color: "var(--warning)",
    round: true,
  },
  {
    dx: -54,
    dy: 30,
    rot: -200,
    delay: 15,
    color: "var(--quit-progress)",
    round: false,
  },
  {
    dx: -82,
    dy: 6,
    rot: 160,
    delay: 35,
    color: "var(--primary)",
    round: false,
  },
  {
    dx: -86,
    dy: -24,
    rot: -130,
    delay: 10,
    color: "var(--warning)",
    round: true,
  },
] as const;

export type Notice = {
  id: number;
  text: string;
  icon?: "trash" | "restart";
  action?: { label: string; onClick: () => void };
};
export function CloudTracker({
  email,
  initialSection = "habits",
}: {
  email: string;
  initialSection?: Section;
}) {
  const snapshot = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
  const { data, error, ready } = snapshot;
  const cloud = snapshot.mode === "cloud";
  const [section, setSection] = useState<Section>(initialSection);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [purgeTarget, setPurgeTarget] = useState<string[] | null>(null);
  const [dayChoice, setDayChoice] = useState("today");
  const [editor, setEditor] = useState<"new" | LocalHabit | null>(null);
  const [historyId, setHistoryId] = useState<string | null>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const [saving, setPending] = useState(false);
  const [popScore, setPopScore] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);
  const [popHabits, setPopHabits] = useState<Record<string, boolean>>({});
  const popScoreTimer = useRef<number | null>(null);
  const popScoreFrame = useRef<number | null>(null);
  const confettiTimer = useRef<number | null>(null);
  const popHabitTimers = useRef<Record<string, number>>({});
  const popHabitFrames = useRef<Record<string, number>>({});
  useEffect(() => {
    const habitTimers = popHabitTimers.current;
    const habitFrames = popHabitFrames.current;
    return () => {
      if (popScoreTimer.current !== null)
        window.clearTimeout(popScoreTimer.current);
      if (popScoreFrame.current !== null)
        window.cancelAnimationFrame(popScoreFrame.current);
      if (confettiTimer.current !== null)
        window.clearTimeout(confettiTimer.current);
      Object.values(habitTimers).forEach((id) => window.clearTimeout(id));
      Object.values(habitFrames).forEach((id) =>
        window.cancelAnimationFrame(id),
      );
    };
  }, []);
  function triggerConfetti() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (confettiTimer.current !== null)
      window.clearTimeout(confettiTimer.current);
    setConfettiKey((k) => k + 1);
    confettiTimer.current = window.setTimeout(() => {
      confettiTimer.current = null;
      setConfettiKey(0);
    }, 950);
  }
  function maybeCelebrateToday(
    targetDay: string,
    previousScore: number | null,
  ) {
    if (targetDay !== today || previousScore === 100) return;
    const latest = getSnapshot().data;
    if (latest && dayView(latest, today).score === 100) triggerConfetti();
  }
  function triggerScorePop() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (popScoreTimer.current !== null)
      window.clearTimeout(popScoreTimer.current);
    if (popScoreFrame.current !== null)
      window.cancelAnimationFrame(popScoreFrame.current);
    setPopScore(false);
    popScoreFrame.current = window.requestAnimationFrame(() => {
      popScoreFrame.current = null;
      setPopScore(true);
      popScoreTimer.current = window.setTimeout(() => {
        popScoreTimer.current = null;
        setPopScore(false);
      }, 300);
    });
  }
  function triggerHabitPop(habitId: string) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (popHabitTimers.current[habitId] !== undefined)
      window.clearTimeout(popHabitTimers.current[habitId]);
    if (popHabitFrames.current[habitId] !== undefined)
      window.cancelAnimationFrame(popHabitFrames.current[habitId]);
    setPopHabits((prev) =>
      prev[habitId] ? { ...prev, [habitId]: false } : prev,
    );
    popHabitFrames.current[habitId] = window.requestAnimationFrame(() => {
      delete popHabitFrames.current[habitId];
      setPopHabits((prev) => ({ ...prev, [habitId]: true }));
      popHabitTimers.current[habitId] = window.setTimeout(() => {
        delete popHabitTimers.current[habitId];
        setPopHabits((prev) => {
          if (!prev[habitId]) return prev;
          const next = { ...prev };
          delete next[habitId];
          return next;
        });
      }, 300);
    });
  }
  const [unlockedPinHash, setUnlockedPinHash] = useState<string | null>(null);
  const [unlockedHiddenHash, setUnlockedHiddenHash] = useState<string | null>(
    null,
  );
  const [unlockedHiddenMode, setUnlockedHiddenMode] = useState<
    "real" | "decoy" | null
  >(null);
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const settings = matchingSettings(query);
  const [settingsCategory, setSettingsCategory] =
    useState<SettingsCategoryId>("account");
  const [mobileSettingsDetail, setMobileSettingsDetail] = useState(false);
  const activeSettingsCategory = getSettingsCategory(settingsCategory);
  const visibleSettings: readonly Setting[] = query
    ? settings
    : activeSettingsCategory.settings;
  const [quitSearchKey, setQuitSearchKey] = useState(0);
  const [searchYear, setSearchYear] = useState<number>();
  const [yearlySearchKey, setYearlySearchKey] = useState(0);
  const [habitFolderFilter, setHabitFolderFilter] =
    useState<FolderFilter>("all");
  const [showHiddenOffDays, setShowHiddenOffDays] = useState(false);
  const [manageFoldersOpen, setManageFoldersOpen] = useState(false);
  const [movingHabitId, setMovingHabitId] = useState<string | null>(null);
  const [activeTimer, setActiveTimer] = useState<{
    habitId: string;
    date: string;
  } | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);
  const notificationsEnabled = data?.preferences?.notificationsEnabled ?? false;
  useEffect(() => {
    if (
      !data ||
      !notificationsEnabled ||
      typeof window === "undefined" ||
      !("Notification" in window) ||
      Notification.permission !== "granted"
    ) {
      return;
    }
    const check = () => {
      if (Notification.permission !== "granted") return;
      const now = new Date();
      const todayLocal = localDateAt(now, data.timeZone);
      const nowHHMM = localTimeHHMM(now, data.timeZone);
      const reminders = collectReminders(data, todayLocal);
      const sent = readSentReminders(todayLocal);
      const due = dueReminders(reminders, todayLocal, nowHHMM, sent);
      if (!due.length) return;
      for (const reminder of due) {
        const content = reminderNotificationContent(reminder);
        new Notification(content.title, {
          body: content.body,
          tag: `${reminder.id}:${todayLocal}`,
        });
        sent.add(`${reminder.id}:${todayLocal}:${reminder.time}`);
      }
      writeSentReminders(sent);
    };
    check();
    const timer = window.setInterval(check, 30_000);
    return () => window.clearInterval(timer);
  }, [data, notificationsEnabled]);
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
  function openEditor(next: "new" | LocalHabit) {
    returnFocusRef.current = document.activeElement as HTMLElement | null;
    setEditor(next);
  }
  function closeEditor() {
    setEditor(null);
    window.requestAnimationFrame(() => returnFocusRef.current?.focus());
  }
  function selectSection(next: Section) {
    setSearchYear(undefined);
    setEditor(null);
    setSearch("");
    setSection(next);
    if (next === "settings") setMobileSettingsDetail(false);
    window.scrollTo({ top: 0, behavior: "auto" });
  }
  function moveTab(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const key = event.key;
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(key)) return;
    event.preventDefault();
    const visibleTabs =
      data?.preferences?.showYearlyTab === false
        ? sections.filter((item) => item.id !== "yearly")
        : sections;
    const next =
      key === "Home"
        ? 0
        : key === "End"
          ? visibleTabs.length - 1
          : (index + (key === "ArrowRight" ? 1 : -1) + visibleTabs.length) %
            visibleTabs.length;
    selectSection(visibleTabs[next].id);
    document.getElementById(`tab-${visibleTabs[next].id}`)?.focus();
  }
  // Setup, loading and error screens keep Sign out in the header; in the
  // tracker itself it lives in Settings.
  const pinHash = data?.preferences?.pinHash;
  const isPinLocked = Boolean(pinHash) && unlockedPinHash !== pinHash;
  const storedHiddenPin = data?.preferences?.hiddenPasswordHash;
  const hiddenPin =
    storedHiddenPin === undefined ? pinHash : (storedHiddenPin ?? undefined);
  const isHiddenUnlocked =
    !!hiddenPin &&
    unlockedHiddenHash === hiddenPin &&
    unlockedHiddenMode !== null;
  const hiddenDecoyMode: HiddenDecoyMode =
    data?.preferences?.hiddenDecoyMode ?? "off";
  const hiddenDecoyPinHash = data?.preferences?.hiddenDecoyPinHash ?? null;
  const hiddenDecoyContent: HiddenDecoyContent =
    data?.preferences?.hiddenDecoyContent ?? "empty";
  const header = (signOut: boolean) => (
    <header className={styles.header}>
      <Link className="brand" href="/home">
        <BrandMark />
        <BrandName />
      </Link>
      <div className={styles.actions}>
        {pinHash && !isPinLocked && (
          <button
            type="button"
            className={styles.lockButton}
            aria-label="Lock habits"
            title="Lock habits"
            onClick={() => {
              setUnlockedHiddenHash(null);
              setUnlockedPinHash(null);
            }}
          >
            <IconLock size={18} stroke={1.75} aria-hidden="true" />
          </button>
        )}
        {signOut && (
          <>
            <ThemeControl />
            <SignOutButton />
          </>
        )}
      </div>
    </header>
  );
  if (!ready)
    return (
      <div className={styles.app} aria-busy="true">
        <div className={styles.skeletonSidebar} aria-hidden="true">
          <div className={`${styles.skeletonBlock} ${styles.skeletonBrand}`} />
          <div className={styles.skeletonNav}>
            <div className={styles.skeletonBlock} />
            <div className={styles.skeletonBlock} />
            <div className={styles.skeletonBlock} />
            <div className={styles.skeletonBlock} />
          </div>
        </div>
        <div className={styles.workspace}>
          <main
            id="main"
            className={styles.main}
            role="status"
            aria-label="Opening your habits"
          >
            <span className="sr-only">Opening your habits…</span>
            <div className={styles.skeletonStack} aria-hidden="true">
              <div
                className={`${styles.skeletonBlock} ${styles.skeletonTitle}`}
              />
              <div
                className={`${styles.skeletonBlock} ${styles.skeletonSummary}`}
              />
              <div className={styles.skeletonList}>
                <div className={styles.skeletonRow} />
                <div className={styles.skeletonRow} />
                <div className={styles.skeletonRow} />
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  if (snapshot.locked)
    return (
      <div className={styles.setup}>
        {header(true)}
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
        {header(true)}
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

  const deleted = data.habits.filter(
    (habit) => settingsOn(habit, today)?.active === false && !habit.hidden,
  );
  if (isPinLocked && pinHash) {
    return (
      <div className={styles.setup}>
        {header(cloud)}
        <main id="main" className={styles.main}>
          <PinGate
            pinHash={pinHash}
            onUnlock={() => setUnlockedPinHash(pinHash)}
          />
        </main>
      </div>
    );
  }
  const renderHabit = (
    {
      habit,
      settings,
      entry,
      count,
      fraction,
      startedDate,
      intervalStatus,
    }: ReturnType<typeof dayView>["rows"][number],
    day: string,
    order?: {
      rowIndex: number;
      orderedIds: string[];
      habitSort: typeof defaultSortPreference;
      total: number;
    },
    unhide?: (id: string) => void,
    onOpenDayOverride?: (date: string) => void,
    viewMode: HabitView = "list",
  ) => {
    const goal = effectiveTrackingType(settings);
    const isOffDay = intervalStatus !== null && !intervalStatus.due;
    const tomorrow = settingsOn(habit, nextLocalDate(today))!;
    const changing =
      tomorrow.target !== settings.target ||
      tomorrow.trackingType !== settings.trackingType ||
      tomorrow.unit !== settings.unit ||
      !checklistItemsEqual(tomorrow.items, settings.items) ||
      !timerConfigEqual(tomorrow.timer, settings.timer) ||
      !intervalConfigEqual(tomorrow.interval, settings.interval);
    const checklistItems =
      goal === "checklist"
        ? (entry?.itemsSnapshot ?? settings.items ?? [])
        : [];
    const checkedIds = new Set(entry?.checkedItems ?? []);
    const menuItems = [
      ...(viewMode === "gallery"
        ? [
            {
              label: "Stats",
              icon: <IconChartBar size={18} aria-hidden="true" />,
              onSelect: () => setHistoryId(habit.id),
            },
          ]
        : []),
      ...(order &&
      !query &&
      habitFolderFilter === "all" &&
      order.habitSort.by === "custom" &&
      order.total > 1
        ? [
            {
              label: "Move up",
              icon: <IconArrowUp size={18} aria-hidden="true" />,
              disabled: order.rowIndex === 0,
              onSelect: () =>
                void run(() =>
                  perform({
                    type: "reorder",
                    target: "habits",
                    ids: moveId(order.orderedIds, habit.id, "up"),
                    expectedToday: today,
                  }),
                ),
            },
            {
              label: "Move down",
              icon: <IconArrowDown size={18} aria-hidden="true" />,
              disabled: order.rowIndex === order.total - 1,
              onSelect: () =>
                void run(() =>
                  perform({
                    type: "reorder",
                    target: "habits",
                    ids: moveId(order.orderedIds, habit.id, "down"),
                    expectedToday: today,
                  }),
                ),
            },
          ]
        : []),
      {
        label: "Edit",
        icon: <IconPencil size={18} aria-hidden="true" />,
        onSelect: () => openEditor(habit),
      },
      {
        label: "Move to folder…",
        icon: <IconFolder size={18} aria-hidden="true" />,
        onSelect: () => setMovingHabitId(habit.id),
      },
      ...(unhide
        ? [
            {
              label: "Unhide",
              icon: <IconEye size={18} aria-hidden="true" />,
              onSelect: () => unhide(habit.id),
            },
          ]
        : [
            {
              label: "Hidden Habits",
              icon: <IconEyeOff size={18} aria-hidden="true" />,
              onSelect: () =>
                void run(() =>
                  perform({
                    type: "habitHidden",
                    habitId: habit.id,
                    hidden: true,
                    expectedToday: today,
                  }),
                ),
            },
          ]),
      {
        label: tomorrow.active ? "Delete" : "Cancel delete",
        icon: tomorrow.active ? (
          <IconTrash size={18} aria-hidden="true" />
        ) : (
          <IconArrowBackUp size={18} aria-hidden="true" />
        ),
        danger: tomorrow.active,
        disabled: day !== today,
        onSelect: () => {
          if (!tomorrow.active)
            void run(() =>
              perform({
                type: "active",
                habitId: habit.id,
                active: true,
                expectedToday: today,
              }),
            );
          else if (deleteTiming === "tomorrow") remove(habit.id, false);
          else setConfirmDelete(habit.id);
        },
      },
    ];
    const historyDialog = historyId === habit.id && (
      <ConfirmDialog
        open
        size="xl"
        title={`Stats for ${habit.name}`}
        onClose={() => setHistoryId(null)}
        actions={
          <button className={styles.button} onClick={() => setHistoryId(null)}>
            Close
          </button>
        }
      >
        <HabitActivityChart
          id={`habit-history-${habit.id}`}
          habit={habit}
          progress={data!.progress}
          today={today}
          selectedDay={day}
          onOpenDay={
            onOpenDayOverride
              ? (date) => {
                  setHistoryId(null);
                  onOpenDayOverride(date);
                }
              : order
                ? (date) => {
                    setHistoryId(null);
                    setDayChoice(date === today ? "today" : date);
                  }
                : undefined
          }
        />
      </ConfirmDialog>
    );
    const habitHints = (
      <>
        {settings.trackingType === "interval" &&
          settings.interval &&
          intervalStatus && (
            <span className={styles.hint}>
              {describeIntervalSchedule(settings.interval)} ·{" "}
              {intervalStatus.label}
            </span>
          )}
        {startedDate === null ? (
          <span className={styles.hint}>Starts when you first log it</span>
        ) : (
          day < startedDate && (
            <span className={styles.hint}>
              First logged {formatDay(startedDate)}
            </span>
          )
        )}
        {day === today && !tomorrow.active && (
          <span className={styles.hint}>Deletes tomorrow</span>
        )}
        {day === today && changing && (
          <span className={styles.hint}>
            Tomorrow: {tomorrow.target}{" "}
            {tomorrow.unit ||
              (tomorrow.trackingType === "boolean"
                ? "check-in"
                : tomorrow.trackingType === "checklist"
                  ? tomorrow.target === 1
                    ? "check-in"
                    : "check-ins"
                  : "steps")}
          </span>
        )}
      </>
    );
    if (viewMode === "gallery") {
      const done = count === 1;
      const pct = Math.max(0, Math.min(100, fraction * 100));
      return (
        <article
          key={habit.id}
          className={`${styles.habitGalleryCard} ${fraction === 1 ? styles.complete : ""} ${isOffDay ? styles.habitOffDay : ""}`}
          aria-label={habit.name}
        >
          <div className={styles.habitGalleryHead}>
            <h2 className={styles.habitGalleryTitle}>
              {habit.icon && <HabitIcon value={habit.icon} />}
              {habit.name}
            </h2>
            <div className={styles.habitGalleryMenuWrap}>
              <HabitMenu
                name={habit.name}
                disabled={pending}
                items={menuItems}
              />
            </div>
          </div>
          <div className={styles.habitGalleryBody}>
            <div
              className={styles.habitGalleryRingWrap}
              role="img"
              aria-label={
                goal === "timer"
                  ? `${habit.name}: ${formatDuration(count)} of ${formatDuration(settings.target)}`
                  : goal === "boolean"
                    ? `${habit.name}: ${done ? "complete" : "not complete"}`
                    : `${habit.name}: ${count} of ${settings.target}${goal === "counter" && settings.unit ? ` ${settings.unit}` : ""}`
              }
            >
              <svg
                className={styles.habitGalleryRing}
                viewBox="0 0 100 100"
                aria-hidden="true"
              >
                <circle
                  className={styles.habitGalleryRingTrack}
                  cx="50"
                  cy="50"
                  r="42"
                />
                {pct > 0 && (
                  <circle
                    className={styles.habitGalleryRingValue}
                    cx="50"
                    cy="50"
                    r="42"
                    pathLength="100"
                    strokeDasharray={`${pct} 100`}
                  />
                )}
              </svg>
              <div className={styles.habitGalleryRingCenter}>
                {goal === "boolean" ? (
                  done ? (
                    <IconCheck
                      size={30}
                      stroke={2}
                      className={styles.habitGalleryRingCheck}
                      aria-hidden="true"
                    />
                  ) : (
                    <span className={styles.habitGalleryRingSub}>To do</span>
                  )
                ) : goal === "timer" ? (
                  <>
                    <span
                      className={`${styles.habitGalleryRingLabel} ${styles.habitGalleryRingLabelTimer}`}
                    >
                      {formatDuration(count)}
                    </span>
                    <span className={styles.habitGalleryRingSub}>
                      of {formatDuration(settings.target)}
                    </span>
                  </>
                ) : (
                  <>
                    <span className={styles.habitGalleryRingLabel}>
                      {count}/{settings.target}
                    </span>
                    <span className={styles.habitGalleryRingSub}>
                      {goal === "checklist" ? "done" : settings.unit || "steps"}
                    </span>
                  </>
                )}
              </div>
            </div>
            {(settings.trackingType === "interval" ||
              startedDate === null ||
              day < startedDate ||
              (day === today && (!tomorrow.active || changing))) && (
              <div className={styles.habitGalleryHints}>{habitHints}</div>
            )}
          </div>
          <div className={styles.habitGalleryFooter}>
            {goal === "boolean" ? (
              <button
                type="button"
                className={`${done ? `${styles.button} ${styles.habitGalleryDoneBtn}` : styles.primary} ${styles.habitGalleryAction}`}
                aria-label={
                  done
                    ? `Mark ${habit.name} incomplete`
                    : `Mark ${habit.name} complete`
                }
                aria-pressed={done}
                disabled={pending}
                onClick={() => {
                  const next = !done;
                  const previousScore =
                    next && day === today ? dayView(data!, today).score : null;
                  void run(() =>
                    perform({
                      type: "check",
                      habitId: habit.id,
                      date: day,
                      checked: next,
                      expectedVersion: entry?.version ?? 0,
                      expectedToday: today,
                    }),
                  ).then((ok) => {
                    if (ok && next) {
                      triggerHabitPop(habit.id);
                      triggerScorePop();
                      maybeCelebrateToday(day, previousScore);
                    }
                  });
                }}
              >
                {done ? (
                  <>
                    <IconCheck size={17} stroke={2} aria-hidden="true" />
                    Done
                  </>
                ) : (
                  "Mark done"
                )}
              </button>
            ) : goal === "counter" ? (
              <div className={styles.habitGalleryCounter}>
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
                  <IconMinus size={18} aria-hidden="true" />
                </button>
                <span
                  className={`${styles.count}${popHabits[habit.id] ? " pop" : ""}`}
                >
                  {count}
                </span>
                <button
                  className={styles.iconButton}
                  aria-label={`Increase ${habit.name}`}
                  disabled={pending || count === settings.target}
                  onClick={() => {
                    const previousScore =
                      day === today ? dayView(data!, today).score : null;
                    void run(() =>
                      perform({
                        type: "delta",
                        habitId: habit.id,
                        date: day,
                        delta: 1,
                        expectedToday: today,
                      }),
                    ).then((ok) => {
                      if (ok) {
                        triggerHabitPop(habit.id);
                        triggerScorePop();
                        maybeCelebrateToday(day, previousScore);
                      }
                    });
                  }}
                >
                  <IconPlus size={18} aria-hidden="true" />
                </button>
              </div>
            ) : goal === "timer" ? (
              <div className={styles.habitGalleryCounter}>
                <button
                  type="button"
                  className={styles.iconButton}
                  aria-label={`Remove 1 minute from ${habit.name}`}
                  disabled={pending || count === 0}
                  onClick={() =>
                    void run(() =>
                      perform({
                        type: "setSeconds",
                        habitId: habit.id,
                        date: day,
                        seconds: Math.max(0, count - 60),
                        expectedToday: today,
                      }),
                    )
                  }
                >
                  <IconMinus size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className={`${styles.primary} ${styles.habitGalleryTimerStart}`}
                  aria-label={`${count > 0 && count < settings.target ? "Resume" : "Start"} ${habit.name}`}
                  disabled={pending}
                  onClick={() =>
                    setActiveTimer({ habitId: habit.id, date: day })
                  }
                >
                  <IconPlayerPlay size={16} aria-hidden="true" />
                  {count > 0 && count < settings.target ? "Resume" : "Start"}
                </button>
                <button
                  type="button"
                  className={styles.iconButton}
                  aria-label={`Add 1 minute to ${habit.name}`}
                  disabled={pending || count >= settings.target}
                  onClick={() => {
                    const previousScore =
                      day === today ? dayView(data!, today).score : null;
                    void run(() =>
                      perform({
                        type: "setSeconds",
                        habitId: habit.id,
                        date: day,
                        seconds: Math.min(settings.target, count + 60),
                        expectedToday: today,
                      }),
                    ).then((ok) => {
                      if (ok) {
                        triggerScorePop();
                        maybeCelebrateToday(day, previousScore);
                      }
                    });
                  }}
                >
                  <IconPlus size={18} aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className={styles.habitGalleryChecklist}>
                {checklistItems.map((item) => (
                  <HabitChecklistItem
                    key={`${habit.id}:${day}:${item.id}`}
                    habitName={habit.name}
                    label={
                      item.reminderTime
                        ? `${item.label} · ${formatReminderTime(item.reminderTime)}`
                        : item.label
                    }
                    checked={checkedIds.has(item.id)}
                    disabled={pending}
                    onChange={async (checked) => {
                      const previousScore =
                        checked && day === today
                          ? dayView(data!, today).score
                          : null;
                      const ok = await run(() =>
                        perform({
                          type: "checkItem",
                          habitId: habit.id,
                          date: day,
                          itemId: item.id,
                          checked,
                          expectedVersion: entry?.version ?? 0,
                          expectedToday: today,
                        }),
                      );
                      if (ok && checked) {
                        triggerScorePop();
                        maybeCelebrateToday(day, previousScore);
                      }
                      return ok;
                    }}
                  />
                ))}
              </div>
            )}
          </div>
          {historyDialog}
        </article>
      );
    }
    return (
      <article
        key={habit.id}
        className={`${styles.habit} ${fraction === 1 ? styles.complete : ""} ${isOffDay ? styles.habitOffDay : ""}`}
        aria-label={habit.name}
      >
        <div className={styles.habitInfo}>
          <h2>
            {habit.icon && (
              <HabitIcon value={habit.icon} className={styles.habitIcon} />
            )}
            {habit.name}
          </h2>
          {(goal === "counter" || goal === "checklist" || goal === "timer") && (
            <>
              <p>
                {goal === "timer"
                  ? `${formatDuration(count)} / ${formatDuration(settings.target)}`
                  : `${count} / ${settings.target}${goal === "counter" && settings.unit ? ` ${settings.unit}` : ""}`}
              </p>
              <progress
                max={settings.target}
                value={count}
                aria-label={`${habit.name} progress`}
              />
            </>
          )}
          {goal === "checklist" && checklistItems.length > 0 && (
            <div className={styles.checklistItems}>
              {checklistItems.map((item) => (
                <HabitChecklistItem
                  key={`${habit.id}:${day}:${item.id}`}
                  habitName={habit.name}
                  label={
                    item.reminderTime
                      ? `${item.label} · ${formatReminderTime(item.reminderTime)}`
                      : item.label
                  }
                  checked={checkedIds.has(item.id)}
                  disabled={pending}
                  onChange={async (checked) => {
                    const previousScore =
                      checked && day === today
                        ? dayView(data!, today).score
                        : null;
                    const ok = await run(() =>
                      perform({
                        type: "checkItem",
                        habitId: habit.id,
                        date: day,
                        itemId: item.id,
                        checked,
                        expectedVersion: entry?.version ?? 0,
                        expectedToday: today,
                      }),
                    );
                    if (ok && checked) {
                      triggerScorePop();
                      maybeCelebrateToday(day, previousScore);
                    }
                    return ok;
                  }}
                />
              ))}
            </div>
          )}
          {settings.trackingType === "interval" &&
            settings.interval &&
            intervalStatus && (
              <span className={styles.hint}>
                {describeIntervalSchedule(settings.interval)} ·{" "}
                {intervalStatus.label}
              </span>
            )}
          {startedDate === null ? (
            <span className={styles.hint}>Starts when you first log it</span>
          ) : (
            day < startedDate && (
              <span className={styles.hint}>
                First logged {formatDay(startedDate)}
              </span>
            )
          )}
          {day === today && !tomorrow.active && (
            <span className={styles.hint}>Deletes tomorrow</span>
          )}
          {day === today && changing && (
            <span className={styles.hint}>
              Tomorrow: {tomorrow.target}{" "}
              {tomorrow.unit ||
                (tomorrow.trackingType === "boolean"
                  ? "check-in"
                  : tomorrow.trackingType === "checklist"
                    ? tomorrow.target === 1
                      ? "check-in"
                      : "check-ins"
                    : "steps")}
            </span>
          )}
        </div>
        <div className={styles.habitActions}>
          {goal === "boolean" ? (
            <HabitCheck
              key={`${habit.id}:${day}`}
              name={habit.name}
              checked={count === 1}
              disabled={pending}
              onChange={async (checked) => {
                const previousScore =
                  checked && day === today ? dayView(data!, today).score : null;
                const ok = await run(() =>
                  perform({
                    type: "check",
                    habitId: habit.id,
                    date: day,
                    checked,
                    expectedVersion: entry?.version ?? 0,
                    expectedToday: today,
                  }),
                );
                if (ok && checked) {
                  triggerScorePop();
                  maybeCelebrateToday(day, previousScore);
                }
                return ok;
              }}
            />
          ) : goal === "counter" ? (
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
              <span
                className={`${styles.count}${popHabits[habit.id] ? " pop" : ""}`}
              >
                {count}
              </span>
              <button
                className={styles.iconButton}
                aria-label={`Increase ${habit.name}`}
                disabled={pending || count === settings.target}
                onClick={() => {
                  const previousScore =
                    day === today ? dayView(data!, today).score : null;
                  void run(() =>
                    perform({
                      type: "delta",
                      habitId: habit.id,
                      date: day,
                      delta: 1,
                      expectedToday: today,
                    }),
                  ).then((ok) => {
                    if (ok) {
                      triggerHabitPop(habit.id);
                      triggerScorePop();
                      maybeCelebrateToday(day, previousScore);
                    }
                  });
                }}
              >
                <IconPlus size={19} aria-hidden="true" />
              </button>
            </div>
          ) : goal === "timer" ? (
            <div className={styles.counter}>
              <button
                type="button"
                className={styles.iconButton}
                aria-label={`Remove 1 minute from ${habit.name}`}
                disabled={pending || count === 0}
                onClick={() =>
                  void run(() =>
                    perform({
                      type: "setSeconds",
                      habitId: habit.id,
                      date: day,
                      seconds: Math.max(0, count - 60),
                      expectedToday: today,
                    }),
                  )
                }
              >
                <IconMinus size={19} aria-hidden="true" />
              </button>
              <button
                type="button"
                className={styles.primary}
                aria-label={`${count > 0 && count < settings.target ? "Resume" : "Start"} ${habit.name}`}
                disabled={pending}
                onClick={() => setActiveTimer({ habitId: habit.id, date: day })}
              >
                <IconPlayerPlay size={17} aria-hidden="true" />
                {count > 0 && count < settings.target ? "Resume" : "Start"}
              </button>
              <button
                type="button"
                className={styles.iconButton}
                aria-label={`Add 1 minute to ${habit.name}`}
                disabled={pending || count >= settings.target}
                onClick={() => {
                  const previousScore =
                    day === today ? dayView(data!, today).score : null;
                  void run(() =>
                    perform({
                      type: "setSeconds",
                      habitId: habit.id,
                      date: day,
                      seconds: Math.min(settings.target, count + 60),
                      expectedToday: today,
                    }),
                  ).then((ok) => {
                    if (ok) {
                      triggerScorePop();
                      maybeCelebrateToday(day, previousScore);
                    }
                  });
                }}
              >
                <IconPlus size={19} aria-hidden="true" />
              </button>
            </div>
          ) : null}
          <button
            type="button"
            className={`${styles.iconButton} ${styles.activityToggle}`}
            aria-label={`Activity for ${habit.name}`}
            aria-haspopup="dialog"
            aria-expanded={historyId === habit.id}
            aria-controls={
              historyId === habit.id ? `habit-history-${habit.id}` : undefined
            }
            title="Activity history"
            onClick={() => setHistoryId(habit.id)}
          >
            <IconChartBar size={20} stroke={1.75} aria-hidden="true" />
          </button>
          <HabitMenu name={habit.name} disabled={pending} items={menuItems} />
          {unhide && (
            <button
              type="button"
              className={styles.primary}
              aria-label={`Unhide ${habit.name}`}
              disabled={pending}
              onClick={() => unhide(habit.id)}
            >
              <IconEye size={18} aria-hidden="true" />
              Unhide
            </button>
          )}
        </div>
        {historyDialog}
      </article>
    );
  };
  const since = trackingSince(data);
  const act = (command: TrackerCommand) => run(() => perform(command));
  const notify = (value: Omit<Notice, "id">) =>
    setNotice({ id: Date.now(), ...value });
  const deleteTiming: DeleteTiming =
    data.preferences?.deleteTiming ?? "tomorrow";
  function remove(habitId: string, startsToday: boolean) {
    setConfirmDelete(null);
    const name = data?.habits.find((habit) => habit.id === habitId)?.name;
    void run(() =>
      perform({
        type: "active",
        habitId,
        active: false,
        ...(startsToday ? { startsToday } : {}),
        expectedToday: today,
      }),
    ).then((done) => {
      if (done && name)
        setNotice({
          id: Date.now(),
          text: startsToday
            ? `Deleted “${name}”.`
            : `“${name}” will be deleted tomorrow.`,
          action: startsToday
            ? {
                label: "Restore in Settings",
                onClick: () => {
                  selectSection("settings");
                  setSettingsCategory("deleted");
                  setMobileSettingsDetail(true);
                },
              }
            : {
                label: "Undo",
                // Cancels the scheduled delete; nothing changed today.
                onClick: () =>
                  void run(() =>
                    perform({
                      type: "active",
                      habitId,
                      active: true,
                      expectedToday: today,
                    }),
                  ),
              },
        });
    });
  }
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
        ...(editInput.reminderTime
          ? { reminderTime: editInput.reminderTime }
          : {}),
        ...(editInput.items
          ? { items: editInput.items.map((item) => ({ ...item })) }
          : {}),
        ...(editInput.timer ? { timer: { ...editInput.timer } } : {}),
        ...(editInput.interval
          ? {
              interval: {
                ...editInput.interval,
                daysOfWeek: [...editInput.interval.daysOfWeek],
              },
            }
          : {}),
      }
    : undefined;
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div className={styles.app}>
        <aside className={styles.sidebar}>
          <div className={styles.sidebarTop}>
            <Link className={styles.sidebarBrand} href="/home">
              <BrandMark />
              <BrandName />
            </Link>
            {pinHash && (
              <button
                type="button"
                className={styles.lockButton}
                aria-label="Lock habits"
                title="Lock habits"
                onClick={() => {
                  setUnlockedHiddenHash(null);
                  setUnlockedPinHash(null);
                }}
              >
                <IconLock size={18} stroke={1.75} aria-hidden="true" />
              </button>
            )}
          </div>
          <div className={styles.sidebarSearch}>
            <UniversalSearch
              data={data}
              today={today}
              onPick={(result) => {
                selectSection(result.section);
                if (result.section === "settings") {
                  setSettingsCategory(categoryForSetting(result.id as Setting));
                  setMobileSettingsDetail(true);
                  setSearch("");
                  return;
                }
                setSearch(result.label);
                setSearchYear(result.year);
                if (result.section === "habits") {
                  setDayChoice("today");
                  setHabitFolderFilter("all");
                }
                if (result.section === "quit") setQuitSearchKey((k) => k + 1);
                if (result.section === "yearly")
                  setYearlySearchKey((k) => k + 1);
                requestAnimationFrame(() => {
                  const field = document.querySelector<HTMLInputElement>(
                    '[role="tabpanel"] input[type="search"]',
                  );
                  field?.focus();
                  field?.select();
                  field?.scrollIntoView({ block: "center" });
                });
              }}
            />
          </div>
          <div
            className={styles.nav}
            role="tablist"
            aria-label="Tracker sections"
          >
            {(data.preferences?.showYearlyTab === false
              ? sections.filter((item) => item.id !== "yearly")
              : sections
            ).map(({ id, label, Icon }, index) => (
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
                <Icon size={24} stroke={1.75} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>
          <div className={styles.sidebarFooter}>
            <KeyboardShortcuts />
            <SocialLinks className={styles.sidebarLinks} />
          </div>
        </aside>
        <div className={styles.workspace}>
          {header(false)}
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
                className={`${styles.stack} page-fade`}
              >
                <div className={styles.titleRow}>
                  <h1>Habits</h1>
                  <div className={styles.titleActions}>
                    <button
                      type="button"
                      className={styles.button}
                      onClick={() => setManageFoldersOpen(true)}
                      disabled={pending}
                    >
                      <IconFolder size={17} aria-hidden="true" />
                      Folders
                    </button>
                    <SortControl
                      value={
                        data.preferences?.habitSort ?? defaultSortPreference
                      }
                      onChange={(sort) =>
                        void run(() =>
                          perform({
                            type: "sort",
                            target: "habits",
                            sort,
                            expectedToday: today,
                          }),
                        )
                      }
                      disabled={pending}
                      label="Sort habits"
                    />
                    <button
                      className={styles.primary}
                      onClick={() => openEditor("new")}
                      disabled={pending}
                    >
                      <IconPlus size={19} aria-hidden="true" />
                      New habit
                    </button>
                  </div>
                </div>
                <FolderBar
                  folders={data.folders ?? []}
                  selected={habitFolderFilter}
                  showUnfiled={view!.rows.some((r) => !r.habit.folderId)}
                  onSelect={setHabitFolderFilter}
                  onManage={() => setManageFoldersOpen(true)}
                />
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
                      <span className="sr-only">Tracking date</span>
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
                  {day !== today && (
                    <button
                      className={styles.button}
                      onClick={() => {
                        setDayChoice("today");
                        // The button disappears on today; keep focus nearby.
                        document
                          .querySelector<HTMLInputElement>(
                            'input[aria-label="Tracking date"]',
                          )
                          ?.focus();
                      }}
                    >
                      Today
                    </button>
                  )}
                  <div className={styles.dateSearch}>
                    <ListSearch
                      items="habits"
                      value={search}
                      onChange={setSearch}
                      autoSize
                    />
                  </div>
                  <div
                    className={styles.viewToggle}
                    role="group"
                    aria-label="Habits view"
                  >
                    <button
                      type="button"
                      className={styles.viewButton}
                      aria-pressed={
                        (data.preferences?.habitView ?? "list") === "list"
                      }
                      disabled={pending}
                      onClick={() =>
                        void run(() =>
                          perform({
                            type: "preferences",
                            habitView: "list",
                            expectedToday: today,
                          }),
                        )
                      }
                    >
                      <IconLayoutList size={17} aria-hidden="true" />
                      <span>List</span>
                    </button>
                    <button
                      type="button"
                      className={styles.viewButton}
                      aria-pressed={data.preferences?.habitView === "gallery"}
                      disabled={pending}
                      onClick={() =>
                        void run(() =>
                          perform({
                            type: "preferences",
                            habitView: "gallery",
                            expectedToday: today,
                          }),
                        )
                      }
                    >
                      <IconLayoutGrid size={17} aria-hidden="true" />
                      <span>Gallery</span>
                    </button>
                  </div>
                </div>
                <section
                  className={`${styles.summary}${view!.score === 100 ? ` ${styles.summaryComplete}` : ""}`}
                  aria-label="Daily summary"
                >
                  <div>
                    <p className={styles.eyebrow}>{formatDay(day)}</p>
                    <span className={styles.scoreWrap}>
                      <output
                        aria-label="Daily progress"
                        aria-live="polite"
                        className={`${styles.score}${popScore ? " pop" : ""}`}
                      >
                        {view!.score === null
                          ? "—"
                          : `${view!.score.toFixed(2)}%`}
                      </output>
                      {confettiKey > 0 && day === today && (
                        <span
                          key={confettiKey}
                          className={styles.confettiBurst}
                          aria-hidden="true"
                          data-testid="score-confetti"
                        >
                          {CONFETTI_PIECES.map((piece, idx) => (
                            <i
                              key={idx}
                              className={
                                piece.round
                                  ? `${styles.confettiPiece} ${styles.confettiDot}`
                                  : styles.confettiPiece
                              }
                              style={
                                {
                                  "--dx": `${piece.dx}px`,
                                  "--dy": `${piece.dy}px`,
                                  "--rot": `${piece.rot}deg`,
                                  "--delay": `${piece.delay}ms`,
                                  "--piece-color": piece.color,
                                } as React.CSSProperties
                              }
                            />
                          ))}
                        </span>
                      )}
                    </span>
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
                    {view!.score !== null && view!.score > 0 && (
                      <circle
                        className={styles.ringValue}
                        cx="50"
                        cy="50"
                        r="40"
                        pathLength="100"
                        strokeDasharray={`${view!.score} 100`}
                      />
                    )}
                    {view!.score !== null && (
                      <IconCheck
                        x="36"
                        y="36"
                        width="28"
                        height="28"
                        stroke={1.5}
                        aria-hidden="true"
                      />
                    )}
                  </svg>
                </section>
                {view!.rows.length > 0 ? (
                  <div className={styles.habitList}>
                    {(() => {
                      const habitSort =
                        data.preferences?.habitSort ?? defaultSortPreference;
                      const sortedRows = sortHabits(
                        view!.rows.map((row) => ({
                          ...row,
                          count: row.count,
                          target: row.settings.target,
                        })),
                        habitSort,
                        data.preferences?.moveCompletedToBottom ?? false,
                      );
                      const orderedIds = sortedRows.map((row) => row.habit.id);
                      const folders = data.folders ?? [];
                      const validFolderIds = new Set(folders.map((f) => f.id));
                      const folderRows =
                        habitFolderFilter === "all"
                          ? sortedRows
                          : habitFolderFilter === "unfiled"
                            ? sortedRows.filter(
                                (r) =>
                                  !r.habit.folderId ||
                                  !validFolderIds.has(r.habit.folderId),
                              )
                            : sortedRows.filter(
                                (r) => r.habit.folderId === habitFolderFilter,
                              );
                      const matchedRows = folderRows.filter((row) =>
                        row.habit.name.toLowerCase().includes(query),
                      );
                      const hiddenOffDayCount =
                        query || showHiddenOffDays
                          ? 0
                          : matchedRows.filter(
                              (row) =>
                                row.settings.interval?.offDays === "hide" &&
                                row.intervalStatus !== null &&
                                !row.intervalStatus.due &&
                                row.count === 0,
                            ).length;
                      const visibleRows =
                        hiddenOffDayCount > 0
                          ? matchedRows.filter(
                              (row) =>
                                !(
                                  row.settings.interval?.offDays === "hide" &&
                                  row.intervalStatus !== null &&
                                  !row.intervalStatus.due &&
                                  row.count === 0
                                ),
                            )
                          : matchedRows;
                      if (visibleRows.length === 0 && hiddenOffDayCount === 0) {
                        return (
                          <p className={styles.hint}>
                            {query
                              ? "No matching habits."
                              : "No habits in this folder."}
                          </p>
                        );
                      }
                      const habitView: HabitView =
                        data.preferences?.habitView ?? "list";
                      return (
                        <>
                          <div
                            className={
                              habitView === "gallery"
                                ? styles.habitGalleryGrid
                                : styles.habitList
                            }
                          >
                            {visibleRows.map((row, rowIndex) =>
                              renderHabit(
                                row,
                                day,
                                {
                                  rowIndex,
                                  orderedIds,
                                  habitSort,
                                  total: sortedRows.length,
                                },
                                undefined,
                                undefined,
                                habitView,
                              ),
                            )}
                          </div>
                          {(hiddenOffDayCount > 0 ||
                            (showHiddenOffDays &&
                              matchedRows.some(
                                (r) =>
                                  r.settings.interval?.offDays === "hide" &&
                                  r.intervalStatus !== null &&
                                  !r.intervalStatus.due &&
                                  r.count === 0,
                              ))) && (
                            <div className={styles.offDaysToggleBar}>
                              <span>
                                {hiddenOffDayCount > 0
                                  ? `${hiddenOffDayCount} off-day interval ${hiddenOffDayCount === 1 ? "habit" : "habits"} hidden`
                                  : "Showing off-day interval habits"}
                              </span>
                              <button
                                type="button"
                                className={styles.button}
                                onClick={() =>
                                  setShowHiddenOffDays((open) => !open)
                                }
                              >
                                {showHiddenOffDays ? "Hide off-days" : "Show"}
                              </button>
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </div>
                ) : (
                  <div className={styles.empty}>
                    <IconCircleCheck
                      size={32}
                      stroke={1.5}
                      aria-hidden="true"
                    />
                    <h2>
                      {data.habits.length
                        ? "No habits on this date"
                        : "No habits yet"}
                    </h2>
                    <p>
                      {data.habits.length
                        ? "Only habits active on this date contribute to your score. New habits start today."
                        : "Add a checkbox or a daily counter to begin tracking."}
                    </p>
                    {!data.habits.length && (
                      <button
                        className={styles.button}
                        onClick={() => openEditor("new")}
                      >
                        Add your first habit
                      </button>
                    )}
                  </div>
                )}
              </section>
            )}
            {section === "quit" && (
              <QuitTab
                key={quitSearchKey}
                initialSearch={search}
                data={data}
                today={today}
                clockOffset={serverClockOffset()}
                pending={pending}
                perform={act}
                notify={notify}
              />
            )}
            {section === "progress" && (
              <section
                role="tabpanel"
                id="panel-progress"
                aria-labelledby="tab-progress"
                className={`${styles.stack} page-fade`}
              >
                <div>
                  <h1>Progress</h1>
                  <p className={styles.muted}>
                    Each ring fills with that day’s score. Tap a day to preview
                    it.
                  </p>
                </div>
                <MonthRings
                  data={data}
                  today={today}
                  since={
                    since ? localDateAt(new Date(since), data.timeZone) : null
                  }
                  onOpenDay={(date) => {
                    setDayChoice(date === today ? "today" : date);
                    selectSection("habits");
                  }}
                  onOpenQuits={() => selectSection("quit")}
                />
              </section>
            )}
            {section === "yearly" &&
              data.preferences?.showYearlyTab !== false && (
                <YearlyTab
                  key={yearlySearchKey}
                  initialYear={searchYear}
                  initialSearch={search}
                  data={data}
                  today={today}
                  pending={pending}
                  perform={act}
                  notify={(text) => notify({ text })}
                />
              )}
            {section === "settings" && (
              <section
                role="tabpanel"
                id="panel-settings"
                aria-labelledby="tab-settings"
                className={`${settingsStyles.shell} page-fade`}
              >
                <div
                  className={settingsStyles.layout}
                  data-mobile-view={
                    mobileSettingsDetail || query ? "detail" : "list"
                  }
                >
                  <div className={settingsStyles.rail}>
                    <h1 className={settingsStyles.railHeading}>Settings</h1>
                    <div className={settingsStyles.searchSlot}>
                      <ListSearch
                        items="settings"
                        value={search}
                        onChange={setSearch}
                      />
                    </div>
                    <nav
                      className={settingsStyles.nav}
                      aria-label="Settings categories"
                    >
                      {SETTINGS_GROUPS.map((group) => (
                        <div
                          key={group.id}
                          className={settingsStyles.groupWrap}
                        >
                          {group.id !== "danger" && (
                            <p className={settingsStyles.groupLabel}>
                              {group.label}
                            </p>
                          )}
                          <div className={settingsStyles.group}>
                            {group.items.map((item) => {
                              const active =
                                !query && settingsCategory === item.id;
                              return (
                                <button
                                  key={item.id}
                                  type="button"
                                  aria-current={active ? "page" : undefined}
                                  className={`${settingsStyles.navButton} ${
                                    item.danger
                                      ? settingsStyles.navButtonDanger
                                      : ""
                                  }`}
                                  onClick={() => {
                                    setSearch("");
                                    setSettingsCategory(item.id);
                                    setMobileSettingsDetail(true);
                                    window.scrollTo({
                                      top: 0,
                                      behavior: "auto",
                                    });
                                  }}
                                >
                                  <item.Icon
                                    size={18}
                                    stroke={1.75}
                                    className={settingsStyles.navIcon}
                                    aria-hidden="true"
                                  />
                                  <span className={settingsStyles.navLabel}>
                                    {item.label}
                                  </span>
                                  <IconChevronRight
                                    size={16}
                                    stroke={1.75}
                                    className={settingsStyles.navChevron}
                                    aria-hidden="true"
                                  />
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </nav>
                  </div>
                  <div className={settingsStyles.detail}>
                    <button
                      type="button"
                      className={settingsStyles.backButton}
                      onClick={() => {
                        setSearch("");
                        setMobileSettingsDetail(false);
                        window.scrollTo({ top: 0, behavior: "auto" });
                      }}
                    >
                      <IconChevronLeft
                        size={18}
                        stroke={1.75}
                        aria-hidden="true"
                      />
                      <span>Settings</span>
                    </button>
                    <header className={settingsStyles.detailHead}>
                      <h2
                        className={`${settingsStyles.detailTitle} ${
                          !query && activeSettingsCategory.danger
                            ? settingsStyles.detailTitleDanger
                            : ""
                        }`}
                      >
                        {query
                          ? "Search results"
                          : activeSettingsCategory.label}
                      </h2>
                      <p className={settingsStyles.detailSubtitle}>
                        {query
                          ? settings.length === 1
                            ? "1 matching setting"
                            : `${settings.length} matching settings`
                          : activeSettingsCategory.description}
                      </p>
                    </header>
                    {query && !settings.length ? (
                      <p className={settingsStyles.emptySearch} role="status">
                        No matching settings.
                      </p>
                    ) : (
                      <div className={settingsStyles.sections}>
                        {visibleSettings.includes("account") && (
                          <section className={styles.panel}>
                            <h2>Your account</h2>
                            <p>Signed in with Google as {email}.</p>
                            <p>
                              {cloud
                                ? "Your habits sync to any device signed in with this Google account."
                                : "Saved only in this browser. Keep a backup before switching devices."}
                            </p>
                            {since && (
                              <TrackingSince
                                since={since}
                                timeZone={data.timeZone}
                              />
                            )}
                            <div className={styles.actions}>
                              <LogOutButton
                                pending={pending}
                                className={styles.button}
                              />
                            </div>
                          </section>
                        )}
                        {visibleSettings.includes("timezone") && (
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
                        )}
                        {visibleSettings.includes("appearance") && (
                          <>
                            <AppearanceSetting showHeading={Boolean(query)} />
                            <HabitRingColorsSetting
                              key={data.preferences?.habitRingColors ?? "theme"}
                              value={
                                data.preferences?.habitRingColors ?? "theme"
                              }
                              pending={pending}
                              onChange={(habitRingColors) =>
                                run(() =>
                                  perform({
                                    type: "preferences",
                                    habitRingColors,
                                    expectedToday: today,
                                  }),
                                )
                              }
                            />
                          </>
                        )}
                        {visibleSettings.includes("themes") && (
                          <ThemePaletteSetting showHeading />
                        )}
                        {visibleSettings.includes("habits") && (
                          <section className={styles.panel}>
                            <div className={styles.choiceList}>
                              <fieldset
                                style={{
                                  border: 0,
                                  margin: "0 0 8px",
                                  padding: 0,
                                }}
                                role="radiogroup"
                                aria-label="Habit view"
                              >
                                <legend
                                  style={{
                                    padding: 0,
                                    marginBottom: 8,
                                    fontWeight: 600,
                                  }}
                                >
                                  Habit view
                                </legend>
                                <div className={styles.settingOptionRow}>
                                  <button
                                    type="button"
                                    role="radio"
                                    aria-checked={
                                      (data.preferences?.habitView ??
                                        "list") === "list"
                                    }
                                    className={styles.settingOptionCard}
                                    disabled={pending}
                                    onClick={() =>
                                      void run(() =>
                                        perform({
                                          type: "preferences",
                                          habitView: "list",
                                          expectedToday: today,
                                        }),
                                      )
                                    }
                                  >
                                    <IconLayoutList
                                      size={18}
                                      aria-hidden="true"
                                    />
                                    <span>List</span>
                                  </button>
                                  <button
                                    type="button"
                                    role="radio"
                                    aria-checked={
                                      data.preferences?.habitView === "gallery"
                                    }
                                    className={styles.settingOptionCard}
                                    disabled={pending}
                                    onClick={() =>
                                      void run(() =>
                                        perform({
                                          type: "preferences",
                                          habitView: "gallery",
                                          expectedToday: today,
                                        }),
                                      )
                                    }
                                  >
                                    <IconLayoutGrid
                                      size={18}
                                      aria-hidden="true"
                                    />
                                    <span>Gallery</span>
                                  </button>
                                </div>
                              </fieldset>
                              <h2>Behavior</h2>
                              <label>
                                <input
                                  type="checkbox"
                                  checked={
                                    data.preferences?.moveCompletedToBottom ??
                                    false
                                  }
                                  disabled={pending}
                                  onChange={(event) =>
                                    void run(() =>
                                      perform({
                                        type: "preferences",
                                        moveCompletedToBottom:
                                          event.target.checked,
                                        expectedToday: today,
                                      }),
                                    )
                                  }
                                />
                                <span>Move completed habits to the bottom</span>
                              </label>
                            </div>
                          </section>
                        )}
                        {visibleSettings.includes("deletion") && (
                          <DeleteTimingSetting
                            key={deleteTiming}
                            value={deleteTiming}
                            pending={pending}
                            onChange={(value) =>
                              run(() =>
                                perform({
                                  type: "preferences",
                                  deleteTiming: value,
                                  expectedToday: today,
                                }),
                              )
                            }
                          />
                        )}
                        {visibleSettings.includes("quit") && (
                          <section
                            className={styles.panel}
                            aria-label={query ? undefined : "Quit"}
                          >
                            <div className={styles.choiceList}>
                              {Boolean(query) && <h2>Quit</h2>}
                              <QuitAppearanceSettings
                                quitView={data.preferences?.quitView ?? "list"}
                                quitIndicator={
                                  data.preferences?.quitIndicator ?? "ring"
                                }
                                disabled={pending}
                                onChangeView={(quitView) =>
                                  void run(() =>
                                    perform({
                                      type: "preferences",
                                      quitView,
                                      expectedToday: today,
                                    }),
                                  )
                                }
                                onChangeIndicator={(quitIndicator) =>
                                  void run(() =>
                                    perform({
                                      type: "preferences",
                                      quitIndicator,
                                      expectedToday: today,
                                    }),
                                  )
                                }
                              />
                              <label>
                                <input
                                  type="checkbox"
                                  checked={
                                    data.preferences?.confirmQuitReset ?? true
                                  }
                                  disabled={pending}
                                  onChange={(event) =>
                                    void run(() =>
                                      perform({
                                        type: "preferences",
                                        confirmQuitReset: event.target.checked,
                                        expectedToday: today,
                                      }),
                                    )
                                  }
                                />
                                <span>Ask before resetting a quit streak</span>
                              </label>
                            </div>
                          </section>
                        )}
                        {visibleSettings.includes("yearly") && (
                          <section
                            className={styles.panel}
                            aria-label={query ? undefined : "Yearly"}
                          >
                            <div className={styles.choiceList}>
                              {Boolean(query) && <h2>Yearly</h2>}
                              <label>
                                <input
                                  type="checkbox"
                                  checked={
                                    data.preferences?.showYearlyTab !== false
                                  }
                                  disabled={pending}
                                  onChange={(event) => {
                                    const checked = event.target.checked;
                                    void run(() =>
                                      perform({
                                        type: "preferences",
                                        showYearlyTab: checked,
                                        expectedToday: today,
                                      }),
                                    );
                                  }}
                                />
                                <span>Show Yearly tab in navigation</span>
                              </label>
                            </div>
                          </section>
                        )}
                        {visibleSettings.includes("notifications") && (
                          <NotificationsSetting
                            showHeading={Boolean(query)}
                            data={data}
                            today={today}
                            enabled={notificationsEnabled}
                            pending={pending}
                            onToggle={(enabled) =>
                              run(() =>
                                perform({
                                  type: "preferences",
                                  notificationsEnabled: enabled,
                                  expectedToday: today,
                                }),
                              )
                            }
                          />
                        )}
                        {visibleSettings.includes("shortcuts") && (
                          <section
                            className={styles.panel}
                            aria-labelledby={
                              query ? "shortcuts-setting-title" : undefined
                            }
                            aria-label={
                              query ? undefined : "Keyboard shortcuts"
                            }
                          >
                            {Boolean(query) && (
                              <h2 id="shortcuts-setting-title">
                                Keyboard shortcuts
                              </h2>
                            )}
                            <KeyboardShortcutsList />
                          </section>
                        )}
                        {visibleSettings.includes("appPin") && (
                          <PinLockSetting
                            pinHash={pinHash}
                            pending={pending}
                            onLock={() => {
                              setUnlockedHiddenHash(null);
                              setUnlockedHiddenMode(null);
                              setUnlockedPinHash(null);
                            }}
                            onSetPin={async (hash) => {
                              const done = await run(() =>
                                perform({
                                  type: "preferences",
                                  pinHash: hash,
                                  expectedToday: today,
                                }),
                              );
                              if (done) setUnlockedPinHash(hash);
                              return done;
                            }}
                          />
                        )}
                        {visibleSettings.includes("hiddenPin") && (
                          <>
                            <PinLockSetting
                              hidden
                              pinHash={hiddenPin}
                              pending={pending}
                              onLock={() => {
                                setUnlockedHiddenHash(null);
                                setUnlockedHiddenMode(null);
                              }}
                              onSetPin={async (hash) => {
                                const done = await act({
                                  type: "preferences",
                                  hiddenPasswordHash: hash,
                                  expectedToday: today,
                                });
                                if (done) {
                                  setUnlockedHiddenHash(null);
                                  setUnlockedHiddenMode(null);
                                }
                                return done;
                              }}
                            />
                            {hiddenPin && (
                              <HiddenDecoyPinSetting
                                key={hiddenPin}
                                realPinHash={hiddenPin}
                                decoyMode={hiddenDecoyMode}
                                decoyPinHash={hiddenDecoyPinHash}
                                decoyContent={hiddenDecoyContent}
                                pending={pending}
                                onSave={(patch) =>
                                  act({
                                    type: "preferences",
                                    ...patch,
                                    expectedToday: today,
                                  })
                                }
                              />
                            )}
                          </>
                        )}
                        {visibleSettings.includes("hidden") && (
                          <HiddenHabitsSetting
                            renderHabit={(row, targetDay, unhide, onOpenDay) =>
                              renderHabit(
                                row,
                                targetDay,
                                undefined,
                                unhide,
                                onOpenDay,
                              )
                            }
                            key={hiddenPin ?? "none"}
                            data={data}
                            today={today}
                            pinHash={hiddenPin}
                            decoyMode={hiddenDecoyMode}
                            decoyPinHash={hiddenDecoyPinHash}
                            decoyContent={hiddenDecoyContent}
                            unlocked={isHiddenUnlocked}
                            unlockMode={unlockedHiddenMode}
                            pending={pending}
                            perform={act}
                            notify={notify}
                            onUnlock={(hash) => {
                              setUnlockedHiddenHash(hash);
                              setUnlockedHiddenMode("real");
                            }}
                            onUnlockDecoy={(hash) => {
                              setUnlockedHiddenHash(hash);
                              setUnlockedHiddenMode("decoy");
                            }}
                            onLock={() => {
                              setUnlockedHiddenHash(null);
                              setUnlockedHiddenMode(null);
                            }}
                            onUnhideHabit={(habitId) =>
                              void run(() =>
                                perform({
                                  type: "habitHidden",
                                  habitId,
                                  hidden: false,
                                  expectedToday: today,
                                }),
                              )
                            }
                            onUnhideQuit={(quitId) =>
                              void run(() =>
                                perform({
                                  type: "quitHidden",
                                  quitId,
                                  hidden: false,
                                  expectedToday: today,
                                }),
                              )
                            }
                          />
                        )}
                        {visibleSettings.includes("changelog") && (
                          <ChangelogSetting
                            showHeading={Boolean(query)}
                            showWhatsNew={
                              data.preferences?.showWhatsNew ?? true
                            }
                            disabled={pending}
                            onToggleWhatsNew={(showWhatsNew) =>
                              void run(() =>
                                perform({
                                  type: "preferences",
                                  showWhatsNew,
                                  expectedToday: today,
                                }),
                              )
                            }
                          />
                        )}
                        {visibleSettings.includes("deleted") && (
                          <section
                            className={styles.panel}
                            aria-labelledby="deleted-title"
                          >
                            <div className={styles.panelHead}>
                              <h2 id="deleted-title">Deleted habits</h2>
                              {deleted.length > 0 && (
                                <button
                                  className={styles.dangerOutline}
                                  aria-haspopup="dialog"
                                  disabled={pending}
                                  onClick={() =>
                                    setPurgeTarget(
                                      deleted.map((habit) => habit.id),
                                    )
                                  }
                                >
                                  Delete all forever…
                                </button>
                              )}
                            </div>
                            {deleted.length ? (
                              deleted.map((habit) => {
                                const next = settingsOn(
                                  habit,
                                  nextLocalDate(today),
                                )!;
                                const restore = (startsToday: boolean) =>
                                  void run(() =>
                                    perform({
                                      type: "active",
                                      habitId: habit.id,
                                      active: true,
                                      ...(startsToday ? { startsToday } : {}),
                                      expectedToday: today,
                                    }),
                                  );
                                return (
                                  <div
                                    key={habit.id}
                                    className={styles.archivedRow}
                                  >
                                    <div>
                                      <strong>
                                        {habit.icon && (
                                          <HabitIcon
                                            value={habit.icon}
                                            className={styles.habitIcon}
                                          />
                                        )}
                                        {habit.name}
                                      </strong>
                                      <p className={styles.hint}>
                                        {next.active
                                          ? "Restores tomorrow"
                                          : `Permanently deletes on ${deletionExpiry(settingsOn(habit, today)!.from)}.`}
                                      </p>
                                    </div>
                                    <div className={styles.actions}>
                                      {next.active ? (
                                        <button
                                          className={styles.button}
                                          disabled={pending}
                                          aria-label={`Cancel restore for ${habit.name}`}
                                          onClick={() =>
                                            void run(() =>
                                              perform({
                                                type: "active",
                                                habitId: habit.id,
                                                active: false,
                                                expectedToday: today,
                                              }),
                                            )
                                          }
                                        >
                                          Cancel restore
                                        </button>
                                      ) : deleteTiming === "ask" ? (
                                        <>
                                          <button
                                            className={styles.button}
                                            disabled={pending}
                                            aria-label={`Restore ${habit.name} today`}
                                            onClick={() => restore(true)}
                                          >
                                            Restore today
                                          </button>
                                          <button
                                            className={styles.button}
                                            disabled={pending}
                                            aria-label={`Restore ${habit.name} tomorrow`}
                                            onClick={() => restore(false)}
                                          >
                                            Restore tomorrow
                                          </button>
                                        </>
                                      ) : (
                                        <button
                                          className={styles.button}
                                          disabled={pending}
                                          aria-label={`Restore ${habit.name}`}
                                          onClick={() =>
                                            restore(deleteTiming === "now")
                                          }
                                        >
                                          Restore
                                        </button>
                                      )}
                                      <button
                                        className={styles.dangerOutline}
                                        aria-haspopup="dialog"
                                        disabled={pending}
                                        aria-label={`Delete ${habit.name} forever`}
                                        onClick={() =>
                                          setPurgeTarget([habit.id])
                                        }
                                      >
                                        Delete forever…
                                      </button>
                                    </div>
                                  </div>
                                );
                              })
                            ) : (
                              <p className={styles.hint}>No deleted habits.</p>
                            )}
                          </section>
                        )}
                        {visibleSettings.includes("deletedQuits") && (
                          <DeletedQuits
                            data={data}
                            today={today}
                            pending={pending}
                            perform={act}
                            notify={notify}
                          />
                        )}
                        {visibleSettings.includes("backups") && (
                          <Backups
                            showHeading={Boolean(query)}
                            cloud={cloud}
                            data={data}
                            pending={pending}
                            onReplace={(value) =>
                              run(() => replaceWithBackup(value))
                            }
                          />
                        )}
                        {visibleSettings.includes("danger") && (
                          <DangerZone
                            showHeading={Boolean(query)}
                            habitCount={data.habits.length}
                            pending={pending}
                            onDeleteAll={() =>
                              run(() =>
                                perform({
                                  type: "clearAll",
                                  expectedToday: today,
                                }),
                              )
                            }
                          />
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </section>
            )}
          </main>
        </div>
      </div>
      {(() => {
        const habit = data.habits.find((item) => item.id === confirmDelete);
        const count = habit
          ? (data.progress.find(
              (row) => row.habitId === habit.id && row.date === today,
            )?.count ?? 0)
          : 0;
        return (
          <ConfirmDialog
            open={!!habit}
            title={habit ? `Delete “${habit.name}”?` : "Delete habit?"}
            destructive
            onClose={() => setConfirmDelete(null)}
            actions={
              habit && (
                <>
                  <button
                    className={styles.button}
                    onClick={() => setConfirmDelete(null)}
                  >
                    Cancel
                  </button>
                  {deleteTiming === "ask" && (
                    <button
                      className={styles.button}
                      disabled={pending}
                      onClick={() => remove(habit.id, false)}
                    >
                      Delete from tomorrow
                    </button>
                  )}
                  <button
                    className={styles.danger}
                    disabled={pending}
                    onClick={() => remove(habit.id, true)}
                  >
                    Delete now
                  </button>
                </>
              )
            }
          >
            <p>
              {count > 0 && "Deleting now discards today’s progress for it. "}
              Restore it in Settings within 30 days before its history is
              permanently deleted.
            </p>
          </ConfirmDialog>
        );
      })()}
      <ConfirmDialog
        open={Boolean(editor)}
        wide
        title={editor && editor !== "new" ? "Edit habit" : "New habit"}
        onClose={closeEditor}
        actions={
          <>
            <button
              className={styles.button}
              type="button"
              onClick={closeEditor}
            >
              Cancel
            </button>
            <button
              className={styles.primary}
              type="submit"
              form="habit-editor-form"
              disabled={pending}
            >
              {editor && editor !== "new" ? "Save changes" : "Save habit"}
            </button>
          </>
        }
      >
        {editor && (
          <HabitForm
            key={editor === "new" ? "new" : editor.id}
            formId="habit-editor-form"
            today={today}
            initial={initial}
            onCancel={closeEditor}
            onSave={(input, startsToday) =>
              run(() =>
                perform(
                  editor === "new"
                    ? { type: "add", input, expectedToday: today }
                    : {
                        type: "edit",
                        habitId: editor.id,
                        input,
                        ...(startsToday ? { startsToday } : {}),
                        expectedToday: today,
                      },
                ),
              )
            }
          />
        )}
      </ConfirmDialog>
      <ManageFoldersDialog
        open={manageFoldersOpen}
        folders={data.folders ?? []}
        today={today}
        pending={pending}
        perform={(command) => run(() => perform(command))}
        onClose={() => setManageFoldersOpen(false)}
      />
      {(() => {
        const movingHabit = movingHabitId
          ? (data.habits.find((h) => h.id === movingHabitId) ?? null)
          : null;
        return (
          <MoveToFolderDialog
            open={!!movingHabit}
            itemName={movingHabit?.name ?? ""}
            currentFolderId={movingHabit?.folderId}
            folders={data.folders ?? []}
            today={today}
            pending={pending}
            perform={(command) => run(() => perform(command))}
            onSelectFolder={(folderId) =>
              movingHabit
                ? run(() =>
                    perform({
                      type: "habitFolder",
                      habitId: movingHabit.id,
                      folderId,
                      expectedToday: today,
                    }),
                  )
                : Promise.resolve(false)
            }
            onClose={() => setMovingHabitId(null)}
          />
        );
      })()}
      {(() => {
        const targets = (purgeTarget ?? [])
          .map((id) => data.habits.find((habit) => habit.id === id))
          .filter((habit) => habit !== undefined);
        const one = targets.length === 1 ? targets[0] : null;
        const days = new Set(
          data.progress
            .filter((row) => targets.some((habit) => habit.id === row.habitId))
            .map((row) => row.date),
        ).size;
        return (
          <ConfirmDialog
            open={targets.length > 0}
            title={
              one
                ? `Delete “${one.name}” forever?`
                : `Delete ${targets.length} habits forever?`
            }
            destructive
            onClose={() => setPurgeTarget(null)}
            actions={
              <>
                <button
                  className={styles.button}
                  onClick={() => setPurgeTarget(null)}
                >
                  Cancel
                </button>
                <button
                  className={styles.danger}
                  disabled={pending}
                  onClick={() => {
                    const habitIds = targets.map((habit) => habit.id);
                    void run(() =>
                      perform({
                        type: "purge",
                        habitIds,
                        expectedToday: today,
                      }),
                    ).then((done) => {
                      if (done) {
                        setPurgeTarget(null);
                        setNotice({
                          id: Date.now(),
                          text: one
                            ? `“${one.name}” was deleted forever.`
                            : `${habitIds.length} habits were deleted forever.`,
                        });
                      }
                    });
                  }}
                >
                  {one ? "Delete forever" : "Delete all forever"}
                </button>
              </>
            }
          >
            <p>
              {one ? "This habit" : "These habits"}
              {days > 0 &&
                ` and ${days === 1 ? "1 day" : `${days} days`} of history`}{" "}
              will be removed from every device. Past scores will no longer
              include {one ? "it" : "them"}. This cannot be undone.
            </p>
          </ConfirmDialog>
        );
      })()}
      <div className={styles.toastRegion} role="status" aria-live="polite">
        {notice && (
          <div key={notice.id} className={styles.toast}>
            {notice.icon === "restart" ? (
              <IconRefresh aria-hidden="true" size={18} />
            ) : (
              <IconTrash aria-hidden="true" size={18} />
            )}
            <span>
              {notice.text}{" "}
              {notice.action && (
                <button
                  className={styles.toastLink}
                  disabled={pending}
                  onClick={() => {
                    const action = notice.action!;
                    setNotice(null);
                    action.onClick();
                  }}
                >
                  {notice.action.label}
                </button>
              )}
            </span>
            <button
              className={styles.toastClose}
              aria-label="Dismiss notification"
              onClick={() => setNotice(null)}
            >
              <IconX aria-hidden="true" size={16} />
            </button>
          </div>
        )}
      </div>
      <WhatsNewPopup
        enabled={data.preferences?.showWhatsNew ?? true}
        onDisable={() =>
          run(() =>
            perform({
              type: "preferences",
              showWhatsNew: false,
              expectedToday: today,
            }),
          )
        }
      />
      {(() => {
        if (!activeTimer) return null;
        const timerHabit = data.habits.find(
          (item) => item.id === activeTimer.habitId,
        );
        const timerSettings =
          timerHabit && settingsOn(timerHabit, activeTimer.date);
        if (
          !timerHabit ||
          !timerSettings?.active ||
          timerSettings.trackingType !== "timer" ||
          !timerSettings.timer
        ) {
          return null;
        }
        const existingEntry = data.progress.find(
          (row) =>
            row.habitId === timerHabit.id && row.date === activeTimer.date,
        );
        return (
          <FocusTimer
            key={`${timerHabit.id}:${activeTimer.date}`}
            habitId={timerHabit.id}
            habitName={timerHabit.name}
            date={activeTimer.date}
            timeZone={data.timeZone}
            targetSeconds={timerSettings.target}
            initialSeconds={existingEntry?.count ?? 0}
            config={timerSettings.timer}
            onSaveAndClose={async (elapsedSeconds) => {
              const previousScore =
                activeTimer.date === today ? dayView(data, today).score : null;
              const ok = await run(() =>
                perform({
                  type: "setSeconds",
                  habitId: timerHabit.id,
                  date: activeTimer.date,
                  seconds: Math.min(timerSettings.target, elapsedSeconds),
                  expectedToday: today,
                }),
              );
              setActiveTimer(null);
              if (ok) {
                triggerScorePop();
                maybeCelebrateToday(activeTimer.date, previousScore);
              }
            }}
          />
        );
      })()}
    </>
  );
}
