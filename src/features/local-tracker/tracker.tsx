"use client";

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
  IconEyeOff,
  IconFolder,
  IconLock,
  IconMinus,
  IconMoodPlus,
  IconPencil,
  IconPlus,
  IconSettings,
  IconShieldCheck,
  IconUpload,
  IconTrash,
  IconRefresh,
  IconArrowBackUp,
  IconArrowDown,
  IconArrowUp,
  IconX,
} from "@tabler/icons-react";
import { ThemeControl } from "../../components/theme-control";
import { SocialLinks } from "../../components/social-links";
import { zoneGroups } from "./time-zones";
import { elapsedBetween, formatElapsed } from "./elapsed";
import { createPinHash, PIN_PATTERN, verifyPinHash } from "./pin";
import { localDateAt, nextLocalDate } from "../../domain/dates";
import {
  BACKUP_LIMIT,
  dayView,
  habitInputSchema,
  parseBackup,
  settingsOn,
  shiftDate,
  trackingSince,
  timeZoneSchema,
  type DeleteTiming,
  type HabitInput,
  type TrackerCommand,
  type LocalHabit,
  type TrackerData,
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
import { CHANGELOG_ENTRIES } from "./changelog-data";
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
import { BrandName } from "@/components/brand-name";
import { HabitIcon } from "../habit-icons/icons";
import { currentDays } from "../quit/model";
import { DeletedQuits, QuitTab } from "../quit/quit-tab";

const sections = [
  { id: "habits", label: "Habits", Icon: IconCircleCheck },
  { id: "quit", label: "Quit", Icon: IconShieldCheck },
  { id: "progress", label: "Progress", Icon: IconChartBar },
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
      <p className={styles.eyebrow}>Getting started</p>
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

type DangerAction = "logout" | "habits";
/** Account-level and irreversible actions, each behind a pop-up warning. */
function DangerZone({
  habitCount,
  pending,
  onDeleteAll,
}: {
  habitCount: number;
  pending: boolean;
  onDeleteAll: () => Promise<boolean>;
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
      aria-labelledby="danger-title"
    >
      <h2 id="danger-title">Danger zone</h2>
      {rows.map(([action, title, description, label]) => (
        <div key={action} className={styles.dangerRow}>
          <div className={styles.dangerText}>
            <h3>{title}</h3>
            <p className={styles.hint}>{description}</p>
          </div>
          <button
            className={styles.dangerOutline}
            aria-haspopup="dialog"
            disabled={pending || (action === "habits" && !habitCount)}
            onClick={() => {
              setTyped("");
              setOpen(action);
            }}
          >
            {label}
          </button>
        </div>
      ))}
      <ConfirmDialog
        open={open === "logout"}
        title="Log out of habiting?"
        onClose={close}
        actions={
          <>
            <button className={styles.button} onClick={close}>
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

function ForgotPinDialog({
  open,
  email,
  onClose,
  onResetPin,
}: {
  open: boolean;
  email: string;
  onClose: () => void;
  onResetPin: (hash: string | null) => Promise<boolean>;
}) {
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [nextPin, setNextPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function close() {
    setSent(false);
    setCode("");
    setNextPin("");
    setConfirmPin("");
    setError("");
    onClose();
  }

  async function sendCode() {
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/pin-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send" }),
      });
      const data = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !data.ok) {
        setError(data.error ?? "Could not send verification code.");
        return;
      }
      setSent(true);
    } catch {
      setError("Could not send verification code.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyAndApply(removePin: boolean) {
    setError("");
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit verification code.");
      return;
    }
    if (!removePin) {
      if (!PIN_PATTERN.test(nextPin)) {
        setError("New PIN must be exactly 4 digits.");
        return;
      }
      if (nextPin !== confirmPin) {
        setError("PINs do not match.");
        return;
      }
    }
    setBusy(true);
    try {
      const response = await fetch("/api/pin-reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify", code }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        verified?: boolean;
        error?: string;
      };
      if (!response.ok || !data.verified) {
        setError(data.error ?? "Invalid or expired verification code.");
        return;
      }
      const nextHash = removePin ? null : await createPinHash(nextPin);
      if (await onResetPin(nextHash)) {
        close();
      }
    } catch {
      setError("Could not verify code.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ConfirmDialog
      open={open}
      title="Forgot PIN"
      onClose={close}
      actions={
        sent ? (
          <>
            <button type="button" className={styles.button} onClick={close}>
              Cancel
            </button>
            <button
              type="button"
              className={styles.dangerOutline}
              disabled={busy}
              onClick={() => void verifyAndApply(true)}
            >
              Remove PIN
            </button>
            <button
              type="submit"
              form="forgot-pin-form"
              className={styles.primary}
              disabled={busy}
            >
              {busy ? "Resetting…" : "Reset PIN"}
            </button>
          </>
        ) : (
          <>
            <button type="button" className={styles.button} onClick={close}>
              Cancel
            </button>
            <button
              type="button"
              className={styles.primary}
              disabled={busy}
              onClick={() => void sendCode()}
            >
              {busy ? "Sending…" : "Send code"}
            </button>
          </>
        )
      }
    >
      {sent ? (
        <form
          id="forgot-pin-form"
          className={styles.form}
          onSubmit={(event) => {
            event.preventDefault();
            void verifyAndApply(false);
          }}
        >
          <p className={styles.hint}>
            Enter the 6-digit code sent to <strong>{email}</strong>.
          </p>
          <div>
            <label htmlFor="forgot-pin-code">Verification code</label>
            <input
              id="forgot-pin-code"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              autoComplete="one-time-code"
              value={code}
              onChange={(event) =>
                setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
              }
              required
              autoFocus
            />
          </div>
          <div>
            <label htmlFor="forgot-pin-next">New 4-digit PIN</label>
            <input
              id="forgot-pin-next"
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={4}
              autoComplete="off"
              value={nextPin}
              onChange={(event) =>
                setNextPin(event.target.value.replace(/\D/g, "").slice(0, 4))
              }
            />
          </div>
          <div>
            <label htmlFor="forgot-pin-confirm">Confirm new PIN</label>
            <input
              id="forgot-pin-confirm"
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={4}
              autoComplete="off"
              value={confirmPin}
              onChange={(event) =>
                setConfirmPin(event.target.value.replace(/\D/g, "").slice(0, 4))
              }
            />
          </div>
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
        </form>
      ) : (
        <div className={styles.stack}>
          <p className={styles.hint}>
            We’ll email a 6-digit verification code to{" "}
            <strong>{email || "your signed-in Google account"}</strong> so you
            can reset or remove your PIN.
          </p>
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
        </div>
      )}
    </ConfirmDialog>
  );
}

function PinGate({
  pinHash,
  email,
  onUnlock,
  onResetPin,
}: {
  pinHash: string;
  email: string;
  onUnlock: () => void;
  onResetPin: (hash: string | null) => Promise<boolean>;
}) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!PIN_PATTERN.test(pin)) {
      setError("Enter your 4-digit PIN.");
      return;
    }
    setChecking(true);
    try {
      const ok = await verifyPinHash(pin, pinHash);
      if (ok) {
        onUnlock();
      } else {
        setError("Incorrect PIN. Try again.");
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
      <p className={styles.hint}>Enter your 4-digit PIN to unlock habits.</p>
      <form className={styles.form} onSubmit={submit}>
        <label htmlFor="pin-unlock-input" className="sr-only">
          4-digit PIN
        </label>
        <input
          id="pin-unlock-input"
          className={styles.pinInput}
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
        <button
          type="button"
          className={styles.linkButton}
          onClick={() => setForgotOpen(true)}
        >
          Forgot PIN?
        </button>
      </form>
      <ForgotPinDialog
        open={forgotOpen}
        email={email}
        onClose={() => setForgotOpen(false)}
        onResetPin={onResetPin}
      />
    </section>
  );
}

function PinLockSetting({
  pinHash,
  email,
  pending,
  onSetPin,
  onLock,
}: {
  pinHash?: string;
  email: string;
  pending: boolean;
  onSetPin: (hash: string | null) => Promise<boolean>;
  onLock: () => void;
}) {
  const [mode, setMode] = useState<PinDialogMode>(null);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [currentPin, setCurrentPin] = useState("");
  const [nextPin, setNextPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [error, setError] = useState("");
  const [savingPin, setSavingPin] = useState(false);

  function close() {
    setMode(null);
    setCurrentPin("");
    setNextPin("");
    setConfirmPin("");
    setError("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSavingPin(true);
    try {
      if (mode === "change" || mode === "remove") {
        if (!pinHash || !(await verifyPinHash(currentPin, pinHash))) {
          setError("Current PIN is incorrect.");
          return;
        }
      }
      if (mode === "remove") {
        if (await onSetPin(null)) close();
        return;
      }
      if (!PIN_PATTERN.test(nextPin)) {
        setError("PIN must be 4 digits.");
        return;
      }
      if (nextPin !== confirmPin) {
        setError("PINs do not match.");
        return;
      }
      const hash = await createPinHash(nextPin);
      if (await onSetPin(hash)) close();
    } finally {
      setSavingPin(false);
    }
  }

  const title =
    mode === "change"
      ? "Change PIN"
      : mode === "remove"
        ? "Remove PIN"
        : "Set 4-digit PIN";

  return (
    <section className={styles.panel} aria-labelledby="pin-lock-title">
      <h2 id="pin-lock-title">PIN lock</h2>
      <p className={styles.hint}>
        {pinHash
          ? "A 4-digit PIN is required to open your habits and unlock Hidden Habits."
          : "Optional 4-digit PIN to lock your habits and protect Hidden Habits."}
      </p>
      <div className={styles.actions}>
        {pinHash ? (
          <>
            <button
              type="button"
              className={styles.button}
              disabled={pending}
              onClick={onLock}
            >
              Lock now
            </button>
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
            <button
              type="button"
              className={styles.linkButton}
              disabled={pending}
              onClick={() => setForgotOpen(true)}
            >
              Forgot PIN?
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
      <ConfirmDialog
        open={mode !== null}
        title={title}
        destructive={mode === "remove"}
        onClose={close}
        actions={
          <>
            <button type="button" className={styles.button} onClick={close}>
              Cancel
            </button>
            <button
              type="submit"
              form="pin-setting-form"
              className={
                mode === "remove" ? styles.dangerButton : styles.primary
              }
              disabled={pending || savingPin}
            >
              {mode === "remove" ? "Remove PIN" : "Save PIN"}
            </button>
          </>
        }
      >
        <form id="pin-setting-form" className={styles.form} onSubmit={submit}>
          {(mode === "change" || mode === "remove") && (
            <div>
              <label htmlFor="pin-current">Current PIN</label>
              <input
                id="pin-current"
                type="password"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={4}
                autoComplete="off"
                value={currentPin}
                onChange={(event) =>
                  setCurrentPin(
                    event.target.value.replace(/\D/g, "").slice(0, 4),
                  )
                }
                required
                autoFocus
              />
            </div>
          )}
          {(mode === "set" || mode === "change") && (
            <>
              <div>
                <label htmlFor="pin-next">
                  {mode === "change" ? "New 4-digit PIN" : "4-digit PIN"}
                </label>
                <input
                  id="pin-next"
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={4}
                  autoComplete="off"
                  value={nextPin}
                  onChange={(event) =>
                    setNextPin(
                      event.target.value.replace(/\D/g, "").slice(0, 4),
                    )
                  }
                  required
                  autoFocus={mode === "set"}
                />
              </div>
              <div>
                <label htmlFor="pin-confirm">Confirm PIN</label>
                <input
                  id="pin-confirm"
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={4}
                  autoComplete="off"
                  value={confirmPin}
                  onChange={(event) =>
                    setConfirmPin(
                      event.target.value.replace(/\D/g, "").slice(0, 4),
                    )
                  }
                  required
                />
              </div>
            </>
          )}
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
        </form>
      </ConfirmDialog>
      <ForgotPinDialog
        open={forgotOpen}
        email={email}
        onClose={() => setForgotOpen(false)}
        onResetPin={onSetPin}
      />
    </section>
  );
}

function HiddenHabitsSetting({
  data,
  today,
  pinHash,
  unlocked,
  pending,
  onUnlock,
  onLock,
  onUnhideHabit,
  onUnhideQuit,
}: {
  data: TrackerData;
  today: string;
  pinHash?: string;
  unlocked: boolean;
  pending: boolean;
  onUnlock: (hash: string) => void;
  onLock: () => void;
  onUnhideHabit: (habitId: string) => void;
  onUnhideQuit: (quitId: string) => void;
}) {
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [revealWithoutPin, setRevealWithoutPin] = useState(false);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [verifying, setVerifying] = useState(false);

  const hiddenHabits = data.habits.filter((habit) => habit.hidden);
  const hiddenQuits = (data.quits ?? []).filter((quit) => quit.hidden);
  const showItems = pinHash ? unlocked : revealWithoutPin;

  function close() {
    setUnlockOpen(false);
    setPin("");
    setError("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setVerifying(true);
    try {
      if (!pinHash || !(await verifyPinHash(pin, pinHash))) {
        setError("PIN is incorrect.");
        return;
      }
      onUnlock(pinHash);
      close();
    } finally {
      setVerifying(false);
    }
  }

  return (
    <section className={styles.panel} aria-labelledby="hidden-habits-title">
      <div className={styles.panelHead}>
        <h2 id="hidden-habits-title">Hidden Habits</h2>
      </div>
      <p className={styles.hint}>
        {pinHash
          ? "Hidden habits and quits are completely hidden from your lists. Enter your 4-digit PIN to view or unhide them."
          : "Hidden habits and quits are completely hidden from your lists. Set a 4-digit PIN above to protect them."}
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
        <div className={styles.stack} style={{ marginTop: "0.75rem" }}>
          {hiddenHabits.length === 0 && hiddenQuits.length === 0 ? (
            <p className={styles.hint}>No hidden habits or quits.</p>
          ) : (
            <>
              {hiddenHabits.map((habit) => (
                <div key={habit.id} className={styles.archivedRow}>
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
                    <p className={styles.hint}>Hidden habit</p>
                  </div>
                  <div className={styles.actions}>
                    <button
                      type="button"
                      className={styles.button}
                      disabled={pending}
                      aria-label={`Unhide ${habit.name}`}
                      onClick={() => onUnhideHabit(habit.id)}
                    >
                      Unhide
                    </button>
                  </div>
                </div>
              ))}
              {hiddenQuits.map((quit) => {
                const days = currentDays(quit, today);
                return (
                  <div key={quit.id} className={styles.archivedRow}>
                    <div>
                      <strong>
                        {quit.icon && (
                          <HabitIcon
                            value={quit.icon}
                            className={styles.habitIcon}
                          />
                        )}
                        {quit.name}
                      </strong>
                      <p className={styles.hint}>
                        Hidden quit · {days} {days === 1 ? "day" : "days"}
                      </p>
                    </div>
                    <div className={styles.actions}>
                      <button
                        type="button"
                        className={styles.button}
                        disabled={pending}
                        aria-label={`Unhide ${quit.name}`}
                        onClick={() => onUnhideQuit(quit.id)}
                      >
                        Unhide
                      </button>
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>
      )}

      <ConfirmDialog
        open={unlockOpen}
        title="Unlock Hidden Habits"
        onClose={close}
        actions={
          <>
            <button type="button" className={styles.button} onClick={close}>
              Cancel
            </button>
            <button
              type="submit"
              form="hidden-pin-form"
              className={styles.primary}
              disabled={pending || verifying}
            >
              Unlock
            </button>
          </>
        }
      >
        <form id="hidden-pin-form" className={styles.form} onSubmit={submit}>
          <div>
            <label htmlFor="hidden-pin-input">4-digit PIN</label>
            <input
              id="hidden-pin-input"
              type="password"
              inputMode="numeric"
              pattern={PIN_PATTERN.source}
              maxLength={4}
              autoComplete="off"
              value={pin}
              onChange={(event) =>
                setPin(event.target.value.replace(/\D/g, "").slice(0, 4))
              }
              required
              autoFocus
            />
          </div>
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
        </form>
      </ConfirmDialog>
    </section>
  );
}

type RemoteCommit = {
  sha: string;
  message: string;
  date: string;
  url: string;
};

function ChangelogSetting() {
  const [open, setOpen] = useState(false);
  const [commits, setCommits] = useState<RemoteCommit[] | null>(null);
  const [branch, setBranch] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function openChangelog() {
    setOpen(true);
    setLoading(commits === null);
    try {
      const response = await fetch("/api/changelog", { cache: "no-store" });
      if (response.ok) {
        const data = (await response.json()) as {
          branch?: string;
          commits?: RemoteCommit[];
        };
        if (data.branch) setBranch(data.branch);
        if (Array.isArray(data.commits) && data.commits.length > 0) {
          setCommits(data.commits);
        } else if (commits === null) {
          setCommits([]);
        }
      } else if (commits === null) {
        setCommits([]);
      }
    } catch {
      if (commits === null) setCommits([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className={styles.panel} aria-labelledby="changelog-title">
      <h2 id="changelog-title">Changelog</h2>
      <p className={styles.hint}>
        See recent updates and improvements synced from GitHub.
      </p>
      <div className={styles.actions}>
        <button
          type="button"
          className={styles.button}
          aria-haspopup="dialog"
          onClick={() => void openChangelog()}
        >
          View changelog
        </button>
      </div>
      <ConfirmDialog
        open={open}
        title={branch ? `Changelog (${branch})` : "Changelog"}
        onClose={() => setOpen(false)}
        actions={
          <button
            type="button"
            className={styles.button}
            onClick={() => setOpen(false)}
          >
            Close
          </button>
        }
      >
        <div className={styles.stack}>
          {loading && <p className={styles.hint}>Loading latest updates…</p>}
          {commits && commits.length > 0 ? (
            <ul style={{ margin: 0, paddingLeft: 18 }}>
              {commits.map((commit) => {
                const when = commit.date
                  ? new Intl.DateTimeFormat("en", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    }).format(new Date(commit.date))
                  : "";
                return (
                  <li key={commit.sha} style={{ marginBottom: 8 }}>
                    <span>{commit.message}</span>
                    <span className={styles.hint} style={{ display: "block" }}>
                      {when ? `${when} · ` : ""}
                      <a
                        href={commit.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {commit.sha}
                      </a>
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            CHANGELOG_ENTRIES.map((entry) => (
              <div key={entry.title}>
                <p className={styles.hint} style={{ marginBottom: 4 }}>
                  {entry.date}
                </p>
                <strong style={{ display: "block", marginBottom: 6 }}>
                  {entry.title}
                </strong>
                <ul style={{ margin: 0, paddingLeft: 18 }}>
                  {entry.items.map((item) => (
                    <li key={item} style={{ marginBottom: 4 }}>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </div>
      </ConfirmDialog>
    </section>
  );
}

function McpSettings() {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function copyUrl() {
    try {
      const url = `${window.location.origin}/api/mcp`;
      await navigator.clipboard.writeText(url);
      setStatus("MCP URL copied.");
    } catch {
      setStatus(
        "Clipboard unavailable. Use this website’s origin followed by /api/mcp.",
      );
    }
  }

  async function copyToken() {
    setBusy(true);
    setStatus("");
    try {
      const response = await fetch("/api/mobile/auth?format=json", {
        cache: "no-store",
        redirect: "error",
      });
      if (!response.ok) {
        setStatus("Could not generate token. Make sure you are signed in.");
        return;
      }
      const payload = (await response.json()) as { token?: string };
      if (!payload.token) {
        setStatus("Could not generate token.");
        return;
      }
      await navigator.clipboard.writeText(payload.token);
      setStatus("Bearer token copied (valid for 30 days).");
    } catch {
      setStatus("Could not copy token.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={styles.panel} aria-labelledby="mcp-settings-title">
      <h2 id="mcp-settings-title">AI &amp; MCP</h2>
      <p className={styles.hint}>
        Discuss cloud-synced progress and log habits with an MCP client that
        supports bearer tokens. ChatGPT needs a private tunnel or OAuth setup;
        copying this URL alone does not connect it.
      </p>
      <p className={styles.hint}>
        Your token grants full tracker access for 30 days, including through the
        mobile API. Keep it in your AI tool’s secret settings. Signing out here
        does not revoke it. Only connect tools you trust with your habits and
        quits.
      </p>
      <div className={styles.actions}>
        <button
          type="button"
          className={styles.button}
          onClick={() => void copyUrl()}
        >
          Copy MCP URL
        </button>
        <button
          type="button"
          className={styles.button}
          disabled={busy}
          onClick={() => void copyToken()}
        >
          {busy ? "Generating…" : "Copy MCP token"}
        </button>
      </div>
      {status && (
        <p className={styles.hint} role="status">
          {status}
        </p>
      )}
    </section>
  );
}

function AppearanceSetting() {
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
    <section className={styles.panel}>
      <fieldset className={styles.choiceList}>
        <legend>
          <h2>Appearance</h2>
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

const trackingOptions: { value: "boolean" | "counter"; label: string }[] = [
  { value: "boolean", label: "Checkbox" },
  { value: "counter", label: "Counter" },
];

function TrackingSelect({
  id,
  value,
  onChange,
}: {
  id: string;
  value: "boolean" | "counter";
  onChange: (next: "boolean" | "counter") => void;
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
  trackingType: "boolean" | "counter";
  target: number;
  unit: string;
}[] = [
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

function HabitForm({
  formId,
  initial,
  onSave,
  onCancel,
}: {
  formId: string;
  initial?: HabitInput;
  onSave: (input: HabitInput, startsToday: boolean) => Promise<boolean>;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [icon, setIcon] = useState(initial?.icon ?? "");
  const [picking, setPicking] = useState(false);
  const [startsToday, setStartsToday] = useState(true);
  const iconButton = useRef<HTMLButtonElement>(null);
  const [type, setType] = useState<"boolean" | "counter">(
    initial?.trackingType ?? "boolean",
  );
  const [target, setTarget] = useState(String(initial?.target ?? 1));
  const [unit, setUnit] = useState(initial?.unit ?? "");
  const [error, setError] = useState("");
  const selectedPreset =
    habitPresets.find(
      (preset) =>
        name === preset.name &&
        icon === preset.icon &&
        type === preset.trackingType &&
        (type === "boolean" ||
          (target === String(preset.target) && unit === preset.unit)),
    )?.name ?? "";
  const goalChanged =
    !!initial &&
    (initial.trackingType !== type ||
      (type === "counter" &&
        (String(initial.target) !== target || initial.unit !== unit)));
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const chosen = icon.trim();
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
        <div>
          <label htmlFor="habit-preset">Preset</label>
          <select
            id="habit-preset"
            value={selectedPreset}
            onChange={(event) => {
              const preset = habitPresets.find(
                (item) => item.name === event.target.value,
              );
              if (!preset) return;
              setName(preset.name);
              setIcon(preset.icon);
              setType(preset.trackingType);
              setTarget(String(preset.target));
              setUnit(preset.unit);
            }}
          >
            <option value="">Custom</option>
            {habitPresets.map((preset) => (
              <option key={preset.name} value={preset.name}>
                {preset.name}
              </option>
            ))}
          </select>
        </div>
      )}
      <label htmlFor="habit-name">Habit name</label>
      <input
        id="habit-name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={120}
        required
        autoFocus
      />
      <div className={styles.formColumns}>
        <div>
          <label htmlFor="habit-type">Tracking</label>
          <TrackingSelect id="habit-type" value={type} onChange={setType} />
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
      <h2 id="backup-title">Backup &amp; restore</h2>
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
  const [habitHistoryIds, setHabitHistoryIds] = useState<Set<string>>(
    () => new Set(),
  );
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const [saving, setPending] = useState(false);
  const [unlockedPinHash, setUnlockedPinHash] = useState<string | null>(null);
  const [unlockedHiddenHash, setUnlockedHiddenHash] = useState<string | null>(
    null,
  );
  const [habitFolderFilter, setHabitFolderFilter] =
    useState<FolderFilter>("all");
  const [manageFoldersOpen, setManageFoldersOpen] = useState(false);
  const [movingHabitId, setMovingHabitId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 5000);
    return () => window.clearTimeout(timer);
  }, [notice]);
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
  // Setup, loading and error screens keep Sign out in the header; in the
  // tracker itself it lives in Settings.
  const pinHash = data?.preferences?.pinHash;
  const isPinLocked = Boolean(pinHash) && unlockedPinHash !== pinHash;
  const isHiddenUnlocked = Boolean(pinHash) && unlockedHiddenHash === pinHash;
  const header = (signOut: boolean) => (
    <header className={styles.header}>
      <Link className="brand" href="/home">
        <BrandName />
      </Link>
      <div className={styles.actions}>
        {pinHash && !isPinLocked && (
          <button
            type="button"
            className={styles.lockButton}
            aria-label="Lock habits"
            title="Lock habits"
            onClick={() => setUnlockedPinHash(null)}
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
      <div className={styles.setup}>
        <main id="main" className={styles.loading}>
          <div role="status" aria-label="Opening your habits">
            <span className={styles.spinner} aria-hidden="true" />
            <span className="sr-only">Opening your habits…</span>
          </div>
        </main>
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
            email={email}
            onUnlock={() => setUnlockedPinHash(pinHash)}
            onResetPin={async (hash) => {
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
        </main>
      </div>
    );
  }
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
                onClick: () => selectSection("settings"),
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
              <BrandName />
            </Link>
            {pinHash && (
              <button
                type="button"
                className={styles.lockButton}
                aria-label="Lock habits"
                title="Lock habits"
                onClick={() => setUnlockedPinHash(null)}
              >
                <IconLock size={18} stroke={1.75} aria-hidden="true" />
              </button>
            )}
          </div>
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
                <Icon size={24} stroke={1.75} aria-hidden="true" />
                <span>{label}</span>
              </button>
            ))}
          </div>
          <div className={styles.sidebarFooter}>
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
                className={styles.stack}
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
                </div>
                <ConfirmDialog
                  open={Boolean(editor)}
                  wide
                  title={
                    editor && editor !== "new" ? "Edit habit" : "New habit"
                  }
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
                        {editor && editor !== "new"
                          ? "Save changes"
                          : "Save habit"}
                      </button>
                    </>
                  }
                >
                  {editor && (
                    <HabitForm
                      key={editor === "new" ? "new" : editor.id}
                      formId="habit-editor-form"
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
                      const visibleRows =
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
                      if (visibleRows.length === 0) {
                        return (
                          <p className={styles.hint}>
                            No habits in this folder.
                          </p>
                        );
                      }
                      return visibleRows.map(
                        (
                          { habit, settings, entry, count, fraction },
                          rowIndex,
                        ) => {
                          const tomorrow = settingsOn(
                            habit,
                            nextLocalDate(today),
                          )!;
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
                                    <HabitIcon
                                      value={habit.icon}
                                      className={styles.habitIcon}
                                    />
                                  )}
                                  {habit.name}
                                </h2>
                                {settings.trackingType === "counter" && (
                                  <>
                                    <p>
                                      {`${count} / ${settings.target}${settings.unit ? ` ${settings.unit}` : ""}`}
                                    </p>
                                    <progress
                                      max={settings.target}
                                      value={count}
                                      aria-label={`${habit.name} progress`}
                                    />
                                  </>
                                )}
                                {day === today && !tomorrow.active && (
                                  <span className={styles.hint}>
                                    Deletes tomorrow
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
                                    <span className={styles.count}>
                                      {count}
                                    </span>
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
                                <button
                                  type="button"
                                  className={`${styles.iconButton} ${styles.activityToggle}`}
                                  aria-label={`Activity for ${habit.name}`}
                                  aria-expanded={habitHistoryIds.has(habit.id)}
                                  aria-controls={
                                    habitHistoryIds.has(habit.id)
                                      ? `habit-history-${habit.id}`
                                      : undefined
                                  }
                                  title="Activity history"
                                  onClick={() =>
                                    setHabitHistoryIds((previous) => {
                                      const next = new Set(previous);
                                      if (next.has(habit.id))
                                        next.delete(habit.id);
                                      else next.add(habit.id);
                                      return next;
                                    })
                                  }
                                >
                                  <IconChartBar
                                    size={20}
                                    stroke={1.75}
                                    aria-hidden="true"
                                  />
                                </button>
                                <HabitMenu
                                  name={habit.name}
                                  disabled={pending}
                                  items={[
                                    ...(habitFolderFilter === "all" &&
                                    habitSort.by === "custom" &&
                                    sortedRows.length > 1
                                      ? [
                                          {
                                            label: "Move up",
                                            icon: (
                                              <IconArrowUp
                                                size={18}
                                                aria-hidden="true"
                                              />
                                            ),
                                            disabled: rowIndex === 0,
                                            onSelect: () =>
                                              void run(() =>
                                                perform({
                                                  type: "reorder",
                                                  target: "habits",
                                                  ids: moveId(
                                                    orderedIds,
                                                    habit.id,
                                                    "up",
                                                  ),
                                                  expectedToday: today,
                                                }),
                                              ),
                                          },
                                          {
                                            label: "Move down",
                                            icon: (
                                              <IconArrowDown
                                                size={18}
                                                aria-hidden="true"
                                              />
                                            ),
                                            disabled:
                                              rowIndex ===
                                              sortedRows.length - 1,
                                            onSelect: () =>
                                              void run(() =>
                                                perform({
                                                  type: "reorder",
                                                  target: "habits",
                                                  ids: moveId(
                                                    orderedIds,
                                                    habit.id,
                                                    "down",
                                                  ),
                                                  expectedToday: today,
                                                }),
                                              ),
                                          },
                                        ]
                                      : []),
                                    {
                                      label: "Edit",
                                      icon: (
                                        <IconPencil
                                          size={18}
                                          aria-hidden="true"
                                        />
                                      ),
                                      onSelect: () => openEditor(habit),
                                    },
                                    {
                                      label: "Move to folder…",
                                      icon: (
                                        <IconFolder
                                          size={18}
                                          aria-hidden="true"
                                        />
                                      ),
                                      onSelect: () =>
                                        setMovingHabitId(habit.id),
                                    },
                                    {
                                      label: "Hidden Habits",
                                      icon: (
                                        <IconEyeOff
                                          size={18}
                                          aria-hidden="true"
                                        />
                                      ),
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
                                    {
                                      label: tomorrow.active
                                        ? "Delete"
                                        : "Cancel delete",
                                      icon: tomorrow.active ? (
                                        <IconTrash
                                          size={18}
                                          aria-hidden="true"
                                        />
                                      ) : (
                                        <IconArrowBackUp
                                          size={18}
                                          aria-hidden="true"
                                        />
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
                                        else if (deleteTiming === "tomorrow")
                                          remove(habit.id, false);
                                        else setConfirmDelete(habit.id);
                                      },
                                    },
                                  ]}
                                />
                              </div>
                              {habitHistoryIds.has(habit.id) && (
                                <HabitActivityChart
                                  id={`habit-history-${habit.id}`}
                                  habit={habit}
                                  progress={data.progress}
                                  today={today}
                                  selectedDay={day}
                                  onOpenDay={(date) =>
                                    setDayChoice(
                                      date === today ? "today" : date,
                                    )
                                  }
                                />
                              )}
                            </article>
                          );
                        },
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
                className={styles.stack}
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
            {section === "settings" && (
              <section
                role="tabpanel"
                id="panel-settings"
                aria-labelledby="tab-settings"
                className={styles.stack}
              >
                <div>
                  <h1>Settings</h1>
                </div>
                <div className={styles.settingsList}>
                  <section className={styles.panel}>
                    <h2>Your account</h2>
                    <p>Signed in with Google as {email}.</p>
                    <p>
                      {cloud
                        ? "Your habits sync to any device signed in with this Google account."
                        : "Saved only in this browser. Keep a backup before switching devices."}
                    </p>
                    {since && (
                      <TrackingSince since={since} timeZone={data.timeZone} />
                    )}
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
                  <AppearanceSetting />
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
                  <section className={styles.panel}>
                    <div className={styles.choiceList}>
                      <h2>Habits</h2>
                      <label>
                        <input
                          type="checkbox"
                          checked={
                            data.preferences?.moveCompletedToBottom ?? false
                          }
                          disabled={pending}
                          onChange={(event) =>
                            void run(() =>
                              perform({
                                type: "preferences",
                                moveCompletedToBottom: event.target.checked,
                                expectedToday: today,
                              }),
                            )
                          }
                        />
                        <span>Move completed habits to the bottom</span>
                      </label>
                    </div>
                  </section>
                  <PinLockSetting
                    pinHash={pinHash}
                    email={email}
                    pending={pending}
                    onLock={() => setUnlockedPinHash(null)}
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
                  <HiddenHabitsSetting
                    data={data}
                    today={today}
                    pinHash={pinHash}
                    unlocked={isHiddenUnlocked}
                    pending={pending}
                    onUnlock={(hash) => setUnlockedHiddenHash(hash)}
                    onLock={() => setUnlockedHiddenHash(null)}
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
                  {cloud && <McpSettings />}
                  <ChangelogSetting />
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
                            setPurgeTarget(deleted.map((habit) => habit.id))
                          }
                        >
                          Delete all forever…
                        </button>
                      )}
                    </div>
                    {deleted.length ? (
                      deleted.map((habit) => {
                        const next = settingsOn(habit, nextLocalDate(today))!;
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
                          <div key={habit.id} className={styles.archivedRow}>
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
                                  : "Its history is kept."}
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
                                onClick={() => setPurgeTarget([habit.id])}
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
                  <DeletedQuits
                    data={data}
                    today={today}
                    pending={pending}
                    perform={act}
                    notify={notify}
                  />
                  <Backups
                    cloud={cloud}
                    data={data}
                    pending={pending}
                    onReplace={(value) => run(() => replaceWithBackup(value))}
                  />
                  <DangerZone
                    habitCount={data.habits.length}
                    pending={pending}
                    onDeleteAll={() =>
                      run(() =>
                        perform({ type: "clearAll", expectedToday: today }),
                      )
                    }
                  />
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
              Earlier days are kept, and you can restore it in Settings.
            </p>
          </ConfirmDialog>
        );
      })()}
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
    </>
  );
}
