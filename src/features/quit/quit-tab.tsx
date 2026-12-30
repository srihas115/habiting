"use client";
import { ListSearch } from "../local-tracker/list-search";

import {
  IconAlertTriangle,
  IconArrowDown,
  IconArrowUp,
  IconCalendarEvent,
  IconChartBar,
  IconCheck,
  IconChevronDown,
  IconEye,
  IconEyeOff,
  IconFolder,
  IconHeart,
  IconHistory,
  IconLayoutGrid,
  IconLayoutList,
  IconMoodPlus,
  IconPencil,
  IconPlus,
  IconRefresh,
  IconShieldCheck,
  IconTrash,
} from "@tabler/icons-react";
import dynamic from "next/dynamic";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
} from "react";
import { instantAt } from "../../domain/dates";
import { HabitIcon } from "../habit-icons/icons";
import { ConfirmDialog } from "../local-tracker/confirm-dialog";
import {
  filterByFolder,
  FolderBar,
  ManageFoldersDialog,
  MoveToFolderDialog,
  type FolderFilter,
} from "../local-tracker/folders";
import { HabitMenu } from "../local-tracker/habit-menu";
import { SortControl } from "../local-tracker/sort-control";
import {
  defaultSortPreference,
  moveId,
  sortQuits,
} from "../local-tracker/sort";
import { elapsedBetween, formatElapsed } from "../local-tracker/elapsed";
import {
  shiftDate,
  deletionExpiry,
  type QuitIndicator,
  type QuitView,
  type TrackerCommand,
  type TrackerData,
} from "../local-tracker/model";
import base from "../local-tracker/tracker.module.css";

const QuitActivityChart = dynamic(() =>
  import("../progress/quit-activity-chart").then(
    (mod) => mod.QuitActivityChart,
  ),
);
import {
  bestDays,
  currentDays,
  DEFAULT_MILESTONE_HOURS,
  earnedMilestones,
  formatMilestoneLong,
  formatMilestoneShort,
  formatStreakDuration,
  isQuitDeleted,
  milestoneHoursFor,
  nextMilestoneHours,
  quitDayState,
  quitInputSchema,
  quitStreakStats,
  quitTotals,
  runStart,
  relapseError,
  type Quit,
  type QuitInput,
  type QuitMode,
} from "./model";
import styles from "./quit.module.css";

const IconPicker = dynamic(() => import("../habit-icons/picker"), {
  ssr: false,
});
type Perform = (command: TrackerCommand) => Promise<boolean>;
type Notify = (notice: {
  text: string;
  icon?: "trash" | "restart";
  action?: { label: string; onClick: () => void };
}) => void;
const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

const motionQuery = "(prefers-reduced-motion: reduce)";
function subscribeMotion(listener: () => void) {
  const query = window.matchMedia(motionQuery);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}
const useReducedMotion = () =>
  useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia(motionQuery).matches,
    () => false,
  );

/** Time since the current run began. Reduced motion drops the ticking seconds. */
function LiveTimer({
  since,
  offset,
  primary,
}: {
  since: string;
  offset: number;
  primary?: boolean;
}) {
  const reduced = useReducedMotion();
  const [now, setNow] = useState(() => new Date(Date.now() + offset));
  useEffect(() => {
    const tick = () => setNow(new Date(Date.now() + offset));
    const timer = window.setInterval(tick, reduced ? 60_000 : 1000);
    return () => window.clearInterval(timer);
  }, [offset, reduced]);
  const elapsed = elapsedBetween(new Date(since), now);
  const text = formatElapsed(reduced ? { ...elapsed, seconds: 0 } : elapsed);
  return (
    <p
      className={primary ? styles.stopwatchPrimary : styles.timer}
      role="timer"
      aria-label="Time since start"
    >
      {reduced ? text.replace(/ 0s$/, "") : text}
    </p>
  );
}

function useMilestoneProgress({
  days,
  since,
  offset = 0,
  milestones,
}: {
  days: number;
  since?: string;
  offset?: number;
  milestones: readonly number[];
}) {
  const reduced = useReducedMotion();
  const [nowMs, setNowMs] = useState(() => Date.now() + offset);
  useEffect(() => {
    if (!since) return;
    const tick = () => setNowMs(Date.now() + offset);
    const timer = window.setInterval(tick, reduced ? 60_000 : 1000);
    return () => window.clearInterval(timer);
  }, [since, offset, reduced]);

  const elapsedHours = since
    ? Math.max(0, (nowMs - Date.parse(since)) / 3_600_000)
    : days * 24;
  const nextHours = nextMilestoneHours(elapsedHours, milestones);
  const fraction = nextHours ? Math.min(1, elapsedHours / nextHours) : 1;
  const percent = Math.floor(fraction * 100);
  return { nextHours, fraction, percent };
}

function MilestoneRing({
  days,
  since,
  offset = 0,
  milestones,
}: {
  days: number;
  since?: string;
  offset?: number;
  milestones: readonly number[];
}) {
  const { nextHours, fraction, percent } = useMilestoneProgress({
    days,
    since,
    offset,
    milestones,
  });
  return (
    <div className={styles.ringWrap}>
      <svg className={styles.ring} viewBox="0 0 64 64" aria-hidden="true">
        <circle className={styles.ringTrack} cx="32" cy="32" r="27" />
        {fraction > 0 && (
          <circle
            className={styles.ringValue}
            cx="32"
            cy="32"
            r="27"
            pathLength="100"
            strokeDasharray={`${fraction * 100} 100`}
            transform="rotate(-90 32 32)"
          />
        )}
      </svg>
      <div className={styles.ringText} aria-hidden="true">
        <span className={styles.ringLabel}>{percent}%</span>
        <span className={styles.ringSub}>
          {nextHours ? `of ${formatMilestoneShort(nextHours)}` : "complete"}
        </span>
      </div>
      <span className="sr-only">
        {nextHours
          ? `${percent}% completed out of ${formatMilestoneLong(nextHours)}`
          : "Every milestone reached"}
      </span>
    </div>
  );
}

function MilestoneReadout({
  nextHours,
  percent,
  gallery = false,
}: {
  nextHours: number | null;
  percent: number;
  gallery?: boolean;
}) {
  return (
    <div className={gallery ? styles.readoutGallery : styles.readout}>
      <span className={styles.readoutLabel} aria-hidden="true">
        {percent}%
      </span>
      <span className={styles.readoutSub} aria-hidden="true">
        {nextHours ? `of ${formatMilestoneShort(nextHours)}` : "complete"}
      </span>
      <span className="sr-only">
        {nextHours
          ? `${percent}% completed out of ${formatMilestoneLong(nextHours)}`
          : "Every milestone reached"}
      </span>
    </div>
  );
}

function CardBorderProgress({
  targetRef,
  fraction,
}: {
  targetRef: React.RefObject<HTMLElement | null>;
  fraction: number;
}) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = targetRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize({ w: rect.width, h: rect.height });
      }
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [targetRef]);

  if (!size || fraction <= 0) return null;
  const w = size.w + 2;
  const h = size.h + 2;
  const inset = 1.5;
  const x0 = inset;
  const y0 = inset;
  const x1 = w - inset;
  const y1 = h - inset;
  const rx = Math.max(0, Math.min(11.5, (x1 - x0) / 2, (y1 - y0) / 2));
  const d = `M ${w / 2} ${y0} H ${x1 - rx} A ${rx} ${rx} 0 0 1 ${x1} ${y0 + rx} V ${y1 - rx} A ${rx} ${rx} 0 0 1 ${x1 - rx} ${y1} H ${x0 + rx} A ${rx} ${rx} 0 0 1 ${x0} ${y1 - rx} V ${y0 + rx} A ${rx} ${rx} 0 0 1 ${x0 + rx} ${y0} Z`;
  return (
    <svg
      className={styles.borderBar}
      viewBox={`0 0 ${w} ${h}`}
      aria-hidden="true"
      data-indicator="border"
    >
      <path
        className={styles.borderBarValue}
        d={d}
        pathLength="100"
        strokeDasharray={`${fraction * 100} 100`}
      />
    </svg>
  );
}

function CardTankFill({ fraction }: { fraction: number }) {
  return (
    <div className={styles.tankWrap} aria-hidden="true" data-indicator="tank">
      {fraction > 0 && (
        <div
          className={styles.tankFill}
          style={{ height: `${Math.min(100, fraction * 100)}%` }}
        />
      )}
    </div>
  );
}

/** Settings controls for Quit tab layout and progress indicator. */
export function QuitAppearanceSettings({
  quitView,
  quitIndicator,
  disabled,
  onChangeView,
  onChangeIndicator,
}: {
  quitView: QuitView;
  quitIndicator: QuitIndicator;
  disabled: boolean;
  onChangeView: (view: QuitView) => void;
  onChangeIndicator: (indicator: QuitIndicator) => void;
}) {
  return (
    <>
      <fieldset
        className={styles.settingsBlock}
        role="radiogroup"
        aria-label="Quit view"
      >
        <legend>Quit view</legend>
        <div className={styles.optionRow}>
          <button
            type="button"
            role="radio"
            aria-checked={quitView === "list"}
            className={styles.optionCard}
            disabled={disabled}
            onClick={() => onChangeView("list")}
          >
            <IconLayoutList size={18} aria-hidden="true" />
            <span>List</span>
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={quitView === "gallery"}
            className={styles.optionCard}
            disabled={disabled}
            onClick={() => onChangeView("gallery")}
          >
            <IconLayoutGrid size={18} aria-hidden="true" />
            <span>Gallery</span>
          </button>
        </div>
      </fieldset>
      <fieldset
        className={styles.settingsBlock}
        role="radiogroup"
        aria-label="Progress indicator"
      >
        <legend>Progress indicator</legend>
        <div className={styles.optionRow}>
          <button
            type="button"
            role="radio"
            aria-checked={quitIndicator === "ring"}
            className={styles.optionCard}
            disabled={disabled}
            onClick={() => onChangeIndicator("ring")}
          >
            <span className={styles.optionPreview} aria-hidden="true">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <circle
                  cx="12"
                  cy="12"
                  r="9"
                  stroke="currentColor"
                  strokeOpacity="0.22"
                  strokeWidth="2.5"
                />
                <circle
                  cx="12"
                  cy="12"
                  r="9"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  pathLength="100"
                  strokeDasharray="65 100"
                  transform="rotate(-90 12 12)"
                />
              </svg>
            </span>
            <span>Ring</span>
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={quitIndicator === "border"}
            className={styles.optionCard}
            disabled={disabled}
            onClick={() => onChangeIndicator("border")}
          >
            <span className={styles.optionPreview} aria-hidden="true">
              <svg width="28" height="22" viewBox="0 0 28 22" fill="none">
                <rect
                  x="1.5"
                  y="1.5"
                  width="25"
                  height="19"
                  rx="5"
                  stroke="currentColor"
                  strokeOpacity="0.22"
                  strokeWidth="2"
                />
                <path
                  d="M 14 1.5 H 21.5 A 5 5 0 0 1 26.5 6.5 V 15.5 A 5 5 0 0 1 21.5 20.5 H 6.5 A 5 5 0 0 1 1.5 15.5 V 6.5 A 5 5 0 0 1 6.5 1.5 Z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  pathLength="100"
                  strokeDasharray="62 100"
                />
              </svg>
            </span>
            <span>Border bar</span>
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={quitIndicator === "tank"}
            className={styles.optionCard}
            disabled={disabled}
            onClick={() => onChangeIndicator("tank")}
          >
            <span className={styles.optionPreview} aria-hidden="true">
              <span className={styles.miniTank}>
                <span className={styles.miniTankFill} />
              </span>
            </span>
            <span>Tank fill</span>
          </button>
        </div>
      </fieldset>
    </>
  );
}

function NextMilestoneCountdown({
  days,
  since,
  offset,
  milestones,
}: {
  days: number;
  since?: string;
  offset: number;
  milestones: readonly number[];
}) {
  const reduced = useReducedMotion();
  const [nowMs, setNowMs] = useState(() => Date.now() + offset);
  useEffect(() => {
    if (!since) return;
    const tick = () => setNowMs(Date.now() + offset);
    const timer = window.setInterval(tick, reduced ? 60_000 : 1000);
    return () => window.clearInterval(timer);
  }, [since, offset, reduced]);

  const elapsedHours = since
    ? Math.max(0, (nowMs - Date.parse(since)) / 3_600_000)
    : days * 24;
  const nextHours = nextMilestoneHours(elapsedHours, milestones);
  if (!nextHours) return <>Every milestone reached</>;
  if (!since) {
    const remainingDays = Math.max(0, Math.ceil(nextHours / 24 - days));
    return (
      <>
        Next milestone {formatMilestoneLong(nextHours)} ({remainingDays}{" "}
        {remainingDays === 1 ? "day" : "days"} left)
      </>
    );
  }
  const target = new Date(Date.parse(since) + nextHours * 3_600_000);
  const remaining = elapsedBetween(new Date(nowMs), target);
  const text = formatElapsed(
    reduced ? { ...remaining, seconds: 0 } : remaining,
  );
  return (
    <>
      Next milestone {formatMilestoneLong(nextHours)} (
      {reduced ? text.replace(/ 0s$/, "") : text} left)
    </>
  );
}

const quitPresets: { name: string; icon: string }[] = [
  { name: "Smoking", icon: "icon:smoking-no" },
  { name: "Alcohol", icon: "icon:bottle" },
  { name: "Drugs", icon: "icon:pill" },
  { name: "Weed", icon: "icon:leaf" },
  { name: "Porn", icon: "icon:ban" },
  { name: "Video Games", icon: "icon:device-gamepad-2" },
  { name: "Watching TV", icon: "icon:device-tv" },
  { name: "Impulsive Shopping", icon: "icon:shopping-cart" },
  { name: "Social Media", icon: "icon:device-mobile" },
  { name: "Over Eating", icon: "icon:tools-kitchen-2" },
  { name: "Junk", icon: "icon:pizza" },
  { name: "Sugar", icon: "icon:candy" },
  { name: "Coffee", icon: "icon:coffee" },
  { name: "Procrastination", icon: "icon:hourglass" },
  { name: "Lie", icon: "icon:messages" },
  { name: "Gambling", icon: "icon:coin" },
];

function QuitForm({
  formId,
  initial,
  timeZone,
  today,
  onSave,
  onCancel,
}: {
  formId: string;
  initial?: Quit;
  timeZone: string;
  today: string;
  onSave: (
    input: QuitInput,
    mode: QuitMode,
    startedAt?: string,
  ) => Promise<boolean>;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [icon, setIcon] = useState(initial?.icon ?? "");
  const [picking, setPicking] = useState(false);
  const [mode, setMode] = useState<QuitMode>(initial?.mode ?? "automatic");
  const [earlier, setEarlier] = useState(false);
  const [startDate, setStartDate] = useState(today);
  const [startTime, setStartTime] = useState(() =>
    new Intl.DateTimeFormat("en-GB", {
      timeZone,
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(new Date()),
  );
  const [error, setError] = useState("");
  const [milestones, setMilestones] = useState<number[]>(
    () => initial?.milestones ?? [...DEFAULT_MILESTONE_HOURS],
  );
  const [customAmount, setCustomAmount] = useState("1");
  const [customUnit, setCustomUnit] = useState<
    "hours" | "days" | "weeks" | "months" | "years"
  >("days");
  const reducedMotion = useReducedMotion();
  const [milestonesOpen, setMilestonesOpen] = useState(false);
  const [milestonesRendered, setMilestonesRendered] = useState(false);
  const [milestonesExpanded, setMilestonesExpanded] = useState(false);
  const milestonesTimer = useRef<number | null>(null);
  const milestonesFrame = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (milestonesTimer.current !== null)
        window.clearTimeout(milestonesTimer.current);
      if (milestonesFrame.current !== null)
        window.cancelAnimationFrame(milestonesFrame.current);
    },
    [],
  );
  function toggleMilestones() {
    if (milestonesTimer.current !== null) {
      window.clearTimeout(milestonesTimer.current);
      milestonesTimer.current = null;
    }
    if (milestonesFrame.current !== null) {
      window.cancelAnimationFrame(milestonesFrame.current);
      milestonesFrame.current = null;
    }
    const next = !milestonesOpen;
    setMilestonesOpen(next);
    if (next) {
      setMilestonesRendered(true);
      if (reducedMotion) {
        setMilestonesExpanded(true);
      } else {
        milestonesFrame.current = window.requestAnimationFrame(() => {
          milestonesFrame.current = null;
          setMilestonesExpanded(true);
        });
      }
    } else {
      setMilestonesExpanded(false);
      if (reducedMotion) {
        setMilestonesRendered(false);
      } else {
        milestonesTimer.current = window.setTimeout(() => {
          milestonesTimer.current = null;
          setMilestonesRendered(false);
        }, 200);
      }
    }
  }
  const [presetsOpen, setPresetsOpen] = useState(false);
  const selectedPreset =
    quitPresets.find((preset) => name === preset.name && icon === preset.icon)
      ?.name ?? "";
  const iconButton = useRef<HTMLButtonElement>(null);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const chosen = icon.trim();
    const isDefaultMilestones =
      milestones.length === DEFAULT_MILESTONE_HOURS.length &&
      milestones.every((value, idx) => value === DEFAULT_MILESTONE_HOURS[idx]);
    const result = quitInputSchema.safeParse({
      name,
      ...(chosen ? { icon: chosen } : {}),
      ...(isDefaultMilestones ? { milestones: [] } : { milestones }),
    });
    if (!result.success) {
      setError("Give it a name, up to 120 characters.");
      return;
    }
    let startedAt: string | undefined;
    if (!initial && mode === "automatic" && earlier) {
      try {
        const instant = instantAt(startDate, startTime, timeZone);
        if (instant > new Date()) throw new Error();
        startedAt = instant.toISOString();
      } catch {
        setError("Choose a start date and time that isn't in the future.");
        return;
      }
    }
    setError("");
    if (await onSave(result.data, mode, startedAt)) onCancel();
  }
  return (
    <form id={formId} className={base.form} onSubmit={submit}>
      <div className={base.iconField}>
        <button
          ref={iconButton}
          type="button"
          className={base.iconTrigger}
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
                  }}
                >
                  <IconMoodPlus size={18} stroke={1.75} aria-hidden="true" />
                  <span>Custom</span>
                </button>
                {quitPresets.map((preset) => {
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
        <label htmlFor="quit-name">What are you quitting?</label>
        <input
          id="quit-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={120}
          placeholder="e.g. Mindless scrolling"
          required
          autoFocus
        />
      </div>
      {initial ? (
        <p className={base.hint}>
          {initial.mode === "automatic"
            ? "Counts up automatically."
            : "Daily check-in."}{" "}
          The tracking style can’t change after you start.
        </p>
      ) : (
        <>
          <fieldset className={base.startChoice}>
            <legend>How should it count?</legend>
            <label>
              <input
                type="radio"
                name="quit-mode"
                checked={mode === "automatic"}
                onChange={() => setMode("automatic")}
              />
              Automatically
            </label>
            <label>
              <input
                type="radio"
                name="quit-mode"
                checked={mode === "checkin"}
                onChange={() => setMode("checkin")}
              />
              Daily check-in
            </label>
            <p className={base.hint}>
              {mode === "automatic"
                ? "Your streak grows on its own until you log a slip."
                : "Confirm each day you stayed on track. A missed day isn’t counted as a slip."}
            </p>
          </fieldset>
          {mode === "automatic" && (
            <fieldset className={base.startChoice}>
              <legend>When did you start?</legend>
              <label>
                <input
                  type="radio"
                  name="quit-start"
                  checked={!earlier}
                  onChange={() => setEarlier(false)}
                />
                Just now
              </label>
              <label>
                <input
                  type="radio"
                  name="quit-start"
                  checked={earlier}
                  onChange={() => setEarlier(true)}
                />
                Earlier
              </label>
            </fieldset>
          )}
          {mode === "automatic" && earlier && (
            <div className={styles.startFields}>
              <div>
                <label htmlFor="quit-start-date">Start date</label>
                <input
                  id="quit-start-date"
                  type="date"
                  value={startDate}
                  max={today}
                  onChange={(event) => setStartDate(event.target.value)}
                  required
                />
              </div>
              <div>
                <label htmlFor="quit-start-time">Time</label>
                <input
                  id="quit-start-time"
                  type="time"
                  value={startTime}
                  onChange={(event) => setStartTime(event.target.value)}
                  required
                />
              </div>
            </div>
          )}
        </>
      )}
      <div className={styles.presetAccordion}>
        <button
          type="button"
          className={styles.presetToggle}
          aria-expanded={milestonesOpen}
          aria-controls={`${formId}-milestones`}
          onClick={toggleMilestones}
        >
          <span className={styles.presetTitle}>
            <span>Milestones</span>
            <span className={styles.presetMeta}>
              {milestones.length} selected
            </span>
          </span>
          <span className={styles.presetChevron} aria-hidden="true">
            <IconChevronDown size={16} stroke={1.75} />
          </span>
        </button>
        {milestonesRendered && (
          <div
            id={`${formId}-milestones`}
            className={`${styles.accordionPanel}${milestonesExpanded ? ` ${styles.accordionPanelOpen}` : ""}`}
            aria-hidden={!milestonesOpen}
          >
            <div className={styles.accordionInner}>
              <div className={styles.presetBody}>
                <div className={styles.milestoneList}>
                  {milestones.map((hours) => (
                    <span key={hours} className={styles.milestoneChip}>
                      {formatMilestoneShort(hours)}
                      <button
                        type="button"
                        aria-label={`Remove ${formatMilestoneLong(hours)} milestone`}
                        onClick={() =>
                          setMilestones((prev) =>
                            prev.filter((item) => item !== hours),
                          )
                        }
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
                <div className={styles.milestoneControls}>
                  <input
                    aria-label="Milestone amount"
                    type="number"
                    min={1}
                    max={1000}
                    value={customAmount}
                    onChange={(event) => setCustomAmount(event.target.value)}
                  />
                  <select
                    aria-label="Milestone unit"
                    value={customUnit}
                    onChange={(event) =>
                      setCustomUnit(
                        event.target.value as
                          "hours" | "days" | "weeks" | "months" | "years",
                      )
                    }
                  >
                    <option value="hours">hours</option>
                    <option value="days">days</option>
                    <option value="weeks">weeks</option>
                    <option value="months">months</option>
                    <option value="years">years</option>
                  </select>
                  <div className={styles.milestoneActions}>
                    <button
                      type="button"
                      className={base.button}
                      onClick={() => {
                        const amount = Number(customAmount);
                        if (!Number.isFinite(amount) || amount <= 0) return;
                        const multiplier =
                          customUnit === "hours"
                            ? 1
                            : customUnit === "days"
                              ? 24
                              : customUnit === "weeks"
                                ? 24 * 7
                                : customUnit === "months"
                                  ? 24 * 30
                                  : 24 * 365;
                        const hours = Math.min(876_000, amount * multiplier);
                        setMilestones((prev) =>
                          [...new Set([...prev, hours])].sort((a, b) => a - b),
                        );
                      }}
                    >
                      Add
                    </button>
                    <button
                      type="button"
                      className={base.button}
                      onClick={() =>
                        setMilestones([...DEFAULT_MILESTONE_HOURS])
                      }
                    >
                      Reset default
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}

type CardProps = {
  quit: Quit;
  today: string;
  clockOffset: number;
  pending: boolean;
  indicator?: QuitIndicator;
};
type QuitActions = {
  onEdit: (trigger: HTMLElement | null) => void;
  onHistory: (trigger: HTMLElement | null) => void;
  onMoveToFolder: () => void;
  onDelete: () => void;
  onHide?: () => void;
  onUnhide?: () => void;
  onStartAgain: () => void;
  onEarlier: () => void;
  confirmRestart: boolean;
  onMove?: (direction: "up" | "down") => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  perform: Perform;
};
function QuitGalleryCard(props: CardProps & QuitActions) {
  const { quit, today, clockOffset, pending, indicator = "ring" } = props;
  const actions = props;
  const cardRef = useRef<HTMLElement>(null);
  const [showStats, setShowStats] = useState(false);
  const days = currentDays(quit, today);
  const best = bestDays(quit, today);
  const milestones = milestoneHoursFor(quit);
  const since = quit.mode === "automatic" ? runStart(quit).at : undefined;
  const { nextHours, fraction, percent } = useMilestoneProgress({
    days,
    since,
    offset: clockOffset,
    milestones,
  });
  const earned = earnedMilestones(best).length;
  const totals = quitTotals(quit, today);
  return (
    <article
      ref={cardRef}
      className={styles.galleryCard}
      aria-label={quit.name}
    >
      {indicator === "tank" && <CardTankFill fraction={fraction} />}
      {indicator === "border" && (
        <CardBorderProgress targetRef={cardRef} fraction={fraction} />
      )}
      <div className={styles.galleryHead}>
        <h2 className={styles.galleryTitle}>
          {quit.icon && <HabitIcon value={quit.icon} size={18} />}
          <span>{quit.name}</span>
        </h2>
        <div className={styles.galleryMenuWrap}>
          <HabitMenu
            name={quit.name}
            disabled={pending}
            items={[
              {
                label: "Stats",
                icon: <IconChartBar size={18} aria-hidden="true" />,
                onSelect: () => setShowStats(true),
              },
              ...(actions.onMove
                ? [
                    {
                      label: "Move up",
                      icon: <IconArrowUp size={18} aria-hidden="true" />,
                      disabled: !actions.canMoveUp,
                      onSelect: () => actions.onMove?.("up"),
                    },
                    {
                      label: "Move down",
                      icon: <IconArrowDown size={18} aria-hidden="true" />,
                      disabled: !actions.canMoveDown,
                      onSelect: () => actions.onMove?.("down"),
                    },
                  ]
                : []),
              {
                label: "Edit",
                icon: <IconPencil size={18} aria-hidden="true" />,
                onSelect: () =>
                  actions.onEdit(
                    cardRef.current?.querySelector<HTMLButtonElement>(
                      'button[aria-haspopup="menu"]',
                    ) ?? null,
                  ),
              },
              {
                label: "Edit history…",
                icon: <IconHistory size={18} aria-hidden="true" />,
                onSelect: () =>
                  actions.onHistory(
                    cardRef.current?.querySelector<HTMLButtonElement>(
                      'button[aria-haspopup="menu"]',
                    ) ?? null,
                  ),
              },
              {
                label: "Move to folder…",
                icon: <IconFolder size={18} aria-hidden="true" />,
                onSelect: actions.onMoveToFolder,
              },
              ...(actions.onHide
                ? [
                    {
                      label: "Hidden Habits",
                      icon: <IconEyeOff size={18} aria-hidden="true" />,
                      onSelect: actions.onHide,
                    },
                  ]
                : []),
              {
                label: "Delete",
                icon: <IconTrash size={18} aria-hidden="true" />,
                danger: true,
                onSelect: actions.onDelete,
              },
            ]}
          />
        </div>
      </div>
      {indicator === "ring" ? (
        <MilestoneRing
          days={days}
          since={since}
          offset={clockOffset}
          milestones={milestones}
        />
      ) : (
        <MilestoneReadout nextHours={nextHours} percent={percent} gallery />
      )}
      <div className={styles.galleryFooter}>
        {quit.mode === "automatic" ? (
          <LiveTimer since={runStart(quit).at} offset={clockOffset} />
        ) : (
          <p className={styles.galleryElapsed}>
            {days} {days === 1 ? "day" : "days"}
          </p>
        )}
        <button
          type="button"
          className={`${base.button} ${styles.galleryAction}`}
          aria-haspopup={actions.confirmRestart ? "dialog" : undefined}
          disabled={pending}
          onClick={actions.onStartAgain}
        >
          <IconRefresh size={18} aria-hidden="true" />
          {actions.confirmRestart ? "Start again…" : "Start again now"}
        </button>
      </div>
      <ConfirmDialog
        open={showStats}
        size="xl"
        title={`Stats for ${quit.name}`}
        onClose={() => setShowStats(false)}
        actions={
          <>
            <button
              type="button"
              className={base.button}
              disabled={pending}
              onClick={() => {
                setShowStats(false);
                actions.onHistory(
                  cardRef.current?.querySelector<HTMLButtonElement>(
                    'button[aria-haspopup="menu"]',
                  ) ?? null,
                );
              }}
            >
              <IconHistory size={16} aria-hidden="true" /> Edit history…
            </button>
            <button className={base.button} onClick={() => setShowStats(false)}>
              Close
            </button>
          </>
        }
      >
        <div className={styles.stats}>
          <QuitStatsCards quit={quit} today={today} clockOffset={clockOffset} />
          <p>
            <NextMilestoneCountdown
              days={days}
              since={quit.mode === "automatic" ? runStart(quit).at : undefined}
              offset={clockOffset}
              milestones={milestones}
            />{" "}
            · {plural(earned, "milestone")} earned ·{" "}
            {plural(totals.successful, "successful day")} ·{" "}
            {plural(totals.slips, "slip day")}
          </p>
          <QuitActivityChart quit={quit} today={today} />
        </div>
      </ConfirmDialog>
    </article>
  );
}

function formatStartedDate(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

function QuitStatsCards({
  quit,
  today,
  clockOffset,
}: {
  quit: Quit;
  today: string;
  clockOffset: number;
}) {
  const reduced = useReducedMotion();
  const [nowMs, setNowMs] = useState(() => Date.now() + clockOffset);
  useEffect(() => {
    if (quit.mode !== "automatic") return;
    const tick = () => setNowMs(Date.now() + clockOffset);
    const timer = window.setInterval(tick, reduced ? 60_000 : 1000);
    return () => window.clearInterval(timer);
  }, [quit.mode, clockOffset, reduced]);

  const stats = quitStreakStats(quit, today, nowMs);
  const largestText =
    stats.mode === "automatic"
      ? formatStreakDuration(stats.largestMs)
      : plural(stats.largestDays, "day");
  const smallestText =
    stats.mode === "automatic"
      ? formatStreakDuration(stats.smallestMs)
      : stats.smallestDays !== null
        ? plural(stats.smallestDays, "day")
        : "—";

  return (
    <dl className={styles.statCards} aria-label="Streak statistics">
      <div className={styles.statCard}>
        <IconCalendarEvent
          size={20}
          stroke={1.75}
          className={styles.statIcon}
          aria-hidden="true"
        />
        <div className={styles.statBody}>
          <dt>Day you started</dt>
          <dd>{formatStartedDate(stats.startedDate)}</dd>
        </div>
      </div>
      <div className={styles.statCard}>
        <IconHeart
          size={20}
          stroke={1.75}
          className={styles.statIcon}
          aria-hidden="true"
        />
        <div className={styles.statBody}>
          <dt>Largest streak</dt>
          <dd>{largestText}</dd>
        </div>
      </div>
      <div className={styles.statCard}>
        <IconAlertTriangle
          size={20}
          stroke={1.75}
          className={styles.statIcon}
          aria-hidden="true"
        />
        <div className={styles.statBody}>
          <dt>Smallest streak</dt>
          <dd>{smallestText}</dd>
        </div>
      </div>
      <div className={styles.statCard}>
        <IconRefresh
          size={20}
          stroke={1.75}
          className={styles.statIcon}
          aria-hidden="true"
        />
        <div className={styles.statBody}>
          <dt>Total relapses</dt>
          <dd>{stats.totalRelapses}</dd>
        </div>
      </div>
    </dl>
  );
}

function QuitCard(props: CardProps & QuitActions) {
  const { quit, today, clockOffset, pending, indicator = "ring" } = props;
  const actions = props;
  const statsRef = useRef<HTMLButtonElement>(null);
  const cardRef = useRef<HTMLElement>(null);
  const [showStats, setShowStats] = useState(false);
  const [pop, setPop] = useState(false);
  const popTimer = useRef<number | null>(null);
  const popFrame = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (popTimer.current !== null) window.clearTimeout(popTimer.current);
      if (popFrame.current !== null)
        window.cancelAnimationFrame(popFrame.current);
    };
  }, []);
  const triggerPop = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (popTimer.current !== null) window.clearTimeout(popTimer.current);
    if (popFrame.current !== null)
      window.cancelAnimationFrame(popFrame.current);
    setPop(false);
    popFrame.current = window.requestAnimationFrame(() => {
      popFrame.current = null;
      setPop(true);
      popTimer.current = window.setTimeout(() => {
        popTimer.current = null;
        setPop(false);
      }, 300);
    });
  };
  const days = currentDays(quit, today);
  const best = bestDays(quit, today);
  const milestones = milestoneHoursFor(quit);
  const since = quit.mode === "automatic" ? runStart(quit).at : undefined;
  const { nextHours, fraction, percent } = useMilestoneProgress({
    days,
    since,
    offset: clockOffset,
    milestones,
  });
  const earned = earnedMilestones(best).length;
  const totals = quitTotals(quit, today);
  const todayState = quitDayState(quit, today, today);
  const yesterday = shiftDate(today, -1);
  const yesterdayMissed = quitDayState(quit, yesterday, today) === "missed";
  const checkin = (date: string, checked: boolean) =>
    actions?.perform({
      type: "quitCheckin",
      quitId: quit.id,
      date,
      checked,
      expectedToday: today,
    });
  return (
    <article
      ref={cardRef}
      className={`${styles.card}${quit.mode === "checkin" && todayState === "confirmed" ? ` ${styles.cardCheckedIn}` : ""}`}
      aria-label={quit.name}
    >
      {indicator === "tank" && <CardTankFill fraction={fraction} />}
      {indicator === "border" && (
        <CardBorderProgress targetRef={cardRef} fraction={fraction} />
      )}
      <div className={styles.cardHead}>
        <h2>
          {quit.icon && (
            <HabitIcon value={quit.icon} className={base.habitIcon} />
          )}
          {quit.name}
        </h2>
        <span className={styles.mode}>
          {quit.mode === "automatic" ? "Automatic" : "Daily check-in"}
        </span>
        <button
          type="button"
          className={styles.statsButton}
          aria-label={`Stats for ${quit.name}`}
          aria-expanded={showStats}
          ref={statsRef}
          aria-haspopup="dialog"
          onClick={() => setShowStats((open) => !open)}
        >
          <IconChartBar size={18} stroke={1.75} aria-hidden="true" />
        </button>
        {actions && (
          <HabitMenu
            name={quit.name}
            disabled={pending}
            items={[
              ...(actions.onMove
                ? [
                    {
                      label: "Move up",
                      icon: <IconArrowUp size={18} aria-hidden="true" />,
                      disabled: !actions.canMoveUp,
                      onSelect: () => actions.onMove?.("up"),
                    },
                    {
                      label: "Move down",
                      icon: <IconArrowDown size={18} aria-hidden="true" />,
                      disabled: !actions.canMoveDown,
                      onSelect: () => actions.onMove?.("down"),
                    },
                  ]
                : []),
              {
                label: "Edit",
                icon: <IconPencil size={18} aria-hidden="true" />,
                onSelect: () =>
                  actions.onEdit(
                    cardRef.current?.querySelector<HTMLButtonElement>(
                      'button[aria-haspopup="menu"]',
                    ) ?? null,
                  ),
              },
              {
                label: "Edit history…",
                icon: <IconHistory size={18} aria-hidden="true" />,
                onSelect: () =>
                  actions.onHistory(
                    cardRef.current?.querySelector<HTMLButtonElement>(
                      'button[aria-haspopup="menu"]',
                    ) ?? null,
                  ),
              },
              {
                label: "Move to folder…",
                icon: <IconFolder size={18} aria-hidden="true" />,
                onSelect: actions.onMoveToFolder,
              },
              ...(actions.onUnhide
                ? [
                    {
                      label: "Unhide",
                      icon: <IconEye size={18} aria-hidden="true" />,
                      onSelect: actions.onUnhide,
                    },
                  ]
                : actions.onHide
                  ? [
                      {
                        label: "Hidden Habits",
                        icon: <IconEyeOff size={18} aria-hidden="true" />,
                        onSelect: actions.onHide,
                      },
                    ]
                  : []),
              {
                label: "Delete",
                icon: <IconTrash size={18} aria-hidden="true" />,
                danger: true,
                onSelect: actions.onDelete,
              },
            ]}
          />
        )}
      </div>
      <div className={styles.cardBody}>
        <div>
          {quit.mode === "automatic" ? (
            <>
              <LiveTimer
                since={runStart(quit).at}
                offset={clockOffset}
                primary
              />
              <p className={styles.timer}>
                {days} {days === 1 ? "day" : "days"}
              </p>
            </>
          ) : (
            <>
              <p className={`${styles.days}${pop ? " pop" : ""}`}>
                {days} <span>{days === 1 ? "day" : "days"}</span>
              </p>
              <p className={styles.timer}>
                {todayState === "confirmed"
                  ? "On track today"
                  : todayState === "reset"
                    ? "Slip logged today"
                    : "Not checked in yet today"}
              </p>
            </>
          )}
        </div>
        {indicator === "ring" ? (
          <MilestoneRing
            days={days}
            since={since}
            offset={clockOffset}
            milestones={milestones}
          />
        ) : (
          <MilestoneReadout nextHours={nextHours} percent={percent} />
        )}
      </div>
      <ConfirmDialog
        open={showStats}
        size="xl"
        title={`Stats for ${quit.name}`}
        onClose={() => setShowStats(false)}
        actions={
          <>
            {actions && (
              <button
                type="button"
                className={base.button}
                disabled={pending}
                onClick={() => {
                  setShowStats(false);
                  actions.onHistory(statsRef.current);
                }}
              >
                <IconHistory size={16} aria-hidden="true" /> Edit history…
              </button>
            )}
            <button className={base.button} onClick={() => setShowStats(false)}>
              Close
            </button>
          </>
        }
      >
        <div className={styles.stats}>
          <QuitStatsCards quit={quit} today={today} clockOffset={clockOffset} />
          <p>
            <NextMilestoneCountdown
              days={days}
              since={quit.mode === "automatic" ? runStart(quit).at : undefined}
              offset={clockOffset}
              milestones={milestones}
            />{" "}
            · {plural(earned, "milestone")} earned ·{" "}
            {plural(totals.successful, "successful day")} ·{" "}
            {plural(totals.slips, "slip day")}
          </p>
          <QuitActivityChart quit={quit} today={today} />
        </div>
      </ConfirmDialog>
      <div className={base.actions}>
        {quit.mode === "checkin" &&
          (todayState === "confirmed" ? (
            <button
              className={base.button}
              disabled={pending}
              onClick={() => void checkin(today, false)}
            >
              <IconCheck size={18} aria-hidden="true" />
              Undo today’s check-in
            </button>
          ) : (
            todayState === "pending" && (
              <button
                className={styles.checkin}
                disabled={pending}
                onClick={() => {
                  void checkin(today, true)?.then((ok) => {
                    if (ok) triggerPop();
                  });
                }}
              >
                <IconCheck size={18} aria-hidden="true" />I stayed on track
                today
              </button>
            )
          ))}
        {quit.mode === "checkin" && yesterdayMissed && (
          <button
            className={base.button}
            disabled={pending}
            onClick={() => {
              void checkin(yesterday, true)?.then((ok) => {
                if (ok) triggerPop();
              });
            }}
          >
            Confirm yesterday too
          </button>
        )}
        <button
          className={base.button}
          aria-haspopup={actions.confirmRestart ? "dialog" : undefined}
          disabled={pending}
          onClick={actions.onStartAgain}
        >
          <IconRefresh size={18} aria-hidden="true" />
          {actions.confirmRestart ? "Start again…" : "Start again now"}
        </button>
        {!actions.confirmRestart && (
          <button
            className={base.button}
            aria-haspopup="dialog"
            disabled={pending}
            onClick={actions.onEarlier}
          >
            Earlier…
          </button>
        )}
        {actions.onUnhide && (
          <button
            className={base.primary}
            aria-label={`Unhide ${quit.name}`}
            disabled={pending}
            onClick={actions.onUnhide}
          >
            <IconEye size={18} aria-hidden="true" />
            Unhide
          </button>
        )}
      </div>
    </article>
  );
}

function RestartDialog({
  quit,
  today,
  timeZone,
  clockOffset,
  pending,
  onClose,
  onSave,
  initialEarlier,
}: {
  quit: Quit;
  today: string;
  timeZone: string;
  clockOffset: number;
  pending: boolean;
  onClose: () => void;
  onSave: (at?: string) => void;
  initialEarlier: boolean;
}) {
  const [earlier, setEarlier] = useState(initialEarlier);
  const [date, setDate] = useState(today);
  const format = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const [time, setTime] = useState(() =>
    format.format(new Date(Date.now() + clockOffset)),
  );
  const [error, setError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!earlier) {
      onSave();
      return;
    }
    const at = instantAt(date, time, timeZone);
    if (format.format(at) !== time) {
      setError("That time doesn’t exist on this date. Choose another time.");
      return;
    }
    const problem = relapseError(
      quit,
      at,
      date,
      new Date(Date.now() + clockOffset),
    );
    if (problem) {
      setError(problem);
      return;
    }
    onSave(at.toISOString());
  }
  return (
    <ConfirmDialog
      open
      title="Start again?"
      onClose={onClose}
      actions={
        <>
          <button className={base.button} onClick={onClose}>
            Cancel
          </button>
          <button
            className={base.primary}
            disabled={pending}
            form="relapse-form"
            type="submit"
          >
            i relapsed... lets try again!
          </button>
        </>
      }
    >
      <p>
        Your previous progress still matters. You keep your best (
        {plural(bestDays(quit, today), "day")}), earned milestones and history.
      </p>
      <form
        id="relapse-form"
        className={base.form}
        onSubmit={submit}
        onChange={() => setError("")}
      >
        <fieldset className={base.startChoice}>
          <legend>When did you relapse?</legend>
          <label>
            <input
              type="radio"
              name="relapse-time"
              checked={!earlier}
              onChange={() => setEarlier(false)}
            />
            Now
          </label>
          <label>
            <input
              type="radio"
              name="relapse-time"
              checked={earlier}
              onChange={() => setEarlier(true)}
            />
            Earlier
          </label>
        </fieldset>
        {earlier && (
          <>
            <div className={styles.startFields}>
              <div>
                <label htmlFor="relapse-date">Relapse date</label>
                <input
                  id="relapse-date"
                  type="date"
                  min={runStart(quit).date}
                  max={today}
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="relapse-clock">Relapse time</label>
                <input
                  id="relapse-clock"
                  type="time"
                  required
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                />
              </div>
            </div>
            <span className={base.hint}>
              Your new streak starts at this time ({timeZone}).
            </span>
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </form>
    </ConfirmDialog>
  );
}

/** The Quit tab: behaviors being quit, each with its own streak. */
export function QuitTab({
  initialSearch,
  data,
  today,
  clockOffset,
  pending,
  perform,
  notify,
}: {
  data: TrackerData;
  today: string;
  clockOffset: number;
  pending: boolean;
  perform: Perform;
  notify: Notify;
  initialSearch: string;
}) {
  const [editor, setEditor] = useState<"new" | Quit | null>(null);
  const [historyQuitId, setHistoryQuitId] = useState<string | null>(null);
  const [search, setSearch] = useState(initialSearch);
  const query = search.trim().toLowerCase();
  const [folderFilter, setFolderFilter] = useState<FolderFilter>("all");
  const [manageFoldersOpen, setManageFoldersOpen] = useState(false);
  const [movingQuitId, setMovingQuitId] = useState<string | null>(null);
  const [restart, setRestart] = useState<{
    id: string;
    earlier: boolean;
  } | null>(null);
  const restarting = data.quits?.find(
    (q) => q.id === restart?.id && !isQuitDeleted(q) && !q.hidden,
  );
  function logRelapse(quit: Quit, at?: string) {
    void perform({
      type: "quitReset",
      quitId: quit.id,
      expectedToday: today,
      ...(at ? { at } : {}),
    }).then((done) => {
      if (!done) return;
      setRestart(null);
      notify({ text: "A new streak has started.", icon: "restart" });
    });
  }
  const [remove, setRemove] = useState<Quit | null>(null);
  const newQuitRef = useRef<HTMLButtonElement>(null);
  const emptyNewRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const wasEditing = useRef(false);

  useEffect(() => {
    if (editor) {
      wasEditing.current = true;
      return;
    }
    if (!wasEditing.current) return;
    wasEditing.current = false;
    const target = returnFocusRef.current;
    returnFocusRef.current = null;
    if (target && target.isConnected) {
      target.focus();
    } else {
      newQuitRef.current?.focus();
    }
  }, [editor]);

  const historyQuit = historyQuitId
    ? ((data.quits ?? []).find((quit) => quit.id === historyQuitId) ?? null)
    : null;
  const folders = data.folders ?? [];
  const quitSort = data.preferences?.quitSort ?? defaultSortPreference;
  const quitView = data.preferences?.quitView ?? "list";
  const quitIndicator = data.preferences?.quitIndicator ?? "ring";
  const confirmRestart = data.preferences?.confirmQuitReset ?? true;
  const allQuits = sortQuits(
    (data.quits ?? []).filter((quit) => !isQuitDeleted(quit) && !quit.hidden),
    quitSort,
    today,
    clockOffset,
  );
  const quits = filterByFolder(allQuits, folderFilter, folders).filter((quit) =>
    quit.name.toLowerCase().includes(query),
  );
  const orderedIds = allQuits.map((quit) => quit.id);
  return (
    <section
      role="tabpanel"
      id="panel-quit"
      aria-labelledby="tab-quit"
      className={`${base.stack} page-fade`}
    >
      <div className={base.titleRow}>
        <h1>Quits</h1>
        <div className={base.titleActions}>
          <button
            type="button"
            className={base.button}
            onClick={() => setManageFoldersOpen(true)}
            disabled={pending}
          >
            <IconFolder size={17} aria-hidden="true" />
            Folders
          </button>
          <SortControl
            value={quitSort}
            onChange={(sort) =>
              void perform({
                type: "sort",
                target: "quits",
                sort,
                expectedToday: today,
              })
            }
            disabled={pending}
            label="Sort quits"
          />
          <button
            ref={newQuitRef}
            className={base.primary}
            onClick={() => {
              returnFocusRef.current = newQuitRef.current;
              setEditor("new");
            }}
            disabled={pending}
          >
            <IconPlus size={19} aria-hidden="true" />
            New quit
          </button>
        </div>
      </div>
      <FolderBar
        folders={folders}
        selected={folderFilter}
        showUnfiled={allQuits.some((quit) => !quit.folderId)}
        onSelect={setFolderFilter}
        onManage={() => setManageFoldersOpen(true)}
      />
      <div className={base.dateBar}>
        <div className={base.dateSearch}>
          <ListSearch
            items="quits"
            value={search}
            onChange={setSearch}
            autoSize
          />
        </div>
        <div className={styles.viewToggle} role="group" aria-label="Quits view">
          <button
            type="button"
            className={styles.viewButton}
            aria-pressed={quitView === "list"}
            disabled={pending}
            onClick={() =>
              void perform({
                type: "preferences",
                quitView: "list",
                expectedToday: today,
              })
            }
          >
            <IconLayoutList size={17} aria-hidden="true" />
            <span>List</span>
          </button>
          <button
            type="button"
            className={styles.viewButton}
            aria-pressed={quitView === "gallery"}
            disabled={pending}
            onClick={() =>
              void perform({
                type: "preferences",
                quitView: "gallery",
                expectedToday: today,
              })
            }
          >
            <IconLayoutGrid size={17} aria-hidden="true" />
            <span>Gallery</span>
          </button>
        </div>
      </div>
      {quitView === "gallery" && quits.length > 0 ? (
        <div className={styles.galleryGrid}>
          {quits.map((quit, index) => (
            <QuitGalleryCard
              key={quit.id}
              quit={quit}
              today={today}
              clockOffset={clockOffset}
              pending={pending}
              indicator={quitIndicator}
              perform={perform}
              onMove={
                !query &&
                folderFilter === "all" &&
                quitSort.by === "custom" &&
                allQuits.length > 1
                  ? (direction) =>
                      void perform({
                        type: "reorder",
                        target: "quits",
                        ids: moveId(orderedIds, quit.id, direction),
                        expectedToday: today,
                      })
                  : undefined
              }
              canMoveUp={index > 0}
              canMoveDown={index < quits.length - 1}
              onEdit={(trigger) => {
                returnFocusRef.current = trigger;
                setEditor(quit);
              }}
              onHistory={(trigger) => {
                returnFocusRef.current = trigger;
                setHistoryQuitId(quit.id);
              }}
              onMoveToFolder={() => setMovingQuitId(quit.id)}
              onDelete={() => setRemove(quit)}
              onHide={() =>
                void perform({
                  type: "quitHidden",
                  quitId: quit.id,
                  hidden: true,
                  expectedToday: today,
                })
              }
              onEarlier={() => setRestart({ id: quit.id, earlier: true })}
              onStartAgain={() => {
                if (confirmRestart) setRestart({ id: quit.id, earlier: false });
                else logRelapse(quit);
              }}
              confirmRestart={confirmRestart}
            />
          ))}
        </div>
      ) : (
        quits.map((quit, index) => (
          <QuitCard
            key={quit.id}
            quit={quit}
            today={today}
            clockOffset={clockOffset}
            pending={pending}
            indicator={quitIndicator}
            perform={perform}
            onMove={
              !query &&
              folderFilter === "all" &&
              quitSort.by === "custom" &&
              allQuits.length > 1
                ? (direction) =>
                    void perform({
                      type: "reorder",
                      target: "quits",
                      ids: moveId(orderedIds, quit.id, direction),
                      expectedToday: today,
                    })
                : undefined
            }
            canMoveUp={index > 0}
            canMoveDown={index < quits.length - 1}
            onEdit={(trigger) => {
              returnFocusRef.current = trigger;
              setEditor(quit);
            }}
            onHistory={(trigger) => {
              returnFocusRef.current = trigger;
              setHistoryQuitId(quit.id);
            }}
            onMoveToFolder={() => setMovingQuitId(quit.id)}
            onDelete={() => setRemove(quit)}
            onHide={() =>
              void perform({
                type: "quitHidden",
                quitId: quit.id,
                hidden: true,
                expectedToday: today,
              })
            }
            onEarlier={() => setRestart({ id: quit.id, earlier: true })}
            onStartAgain={() => {
              if (confirmRestart) setRestart({ id: quit.id, earlier: false });
              else logRelapse(quit);
            }}
            confirmRestart={confirmRestart}
          />
        ))
      )}
      {!quits.length && !editor && allQuits.length > 0 && (
        <p className={base.hint}>
          {query ? "No matching quits." : "No quits in this folder."}
        </p>
      )}
      {!allQuits.length && !editor && (
        <div className={base.empty}>
          <IconShieldCheck size={32} stroke={1.5} aria-hidden="true" />
          <h2>Something you’d like to stop?</h2>
          <p>
            Track a behavior you want to quit. Your streak, best and milestones
            stay private, and a slip never erases them.
          </p>
          <button
            ref={emptyNewRef}
            className={base.primary}
            onClick={() => {
              returnFocusRef.current = emptyNewRef.current;
              setEditor("new");
            }}
            disabled={pending}
          >
            <IconPlus size={19} aria-hidden="true" />
            Add your first quit
          </button>
        </div>
      )}
      <ManageFoldersDialog
        open={manageFoldersOpen}
        folders={folders}
        today={today}
        pending={pending}
        perform={perform}
        onClose={() => setManageFoldersOpen(false)}
      />
      <QuitDialogs
        data={data}
        today={today}
        clockOffset={clockOffset}
        pending={pending}
        perform={perform}
        notify={notify}
        folders={folders}
        editor={editor}
        setEditor={setEditor}
        historyQuit={historyQuit}
        setHistoryQuitId={setHistoryQuitId}
        movingQuitId={movingQuitId}
        setMovingQuitId={setMovingQuitId}
        restart={restart}
        restarting={restarting}
        setRestart={setRestart}
        logRelapse={logRelapse}
        remove={remove}
        setRemove={setRemove}
        returnFocusRef={returnFocusRef}
      />
    </section>
  );
}

function QuitDialogs({
  data,
  today,
  clockOffset,
  pending,
  perform,
  notify,
  folders,
  editor,
  setEditor,
  historyQuit,
  setHistoryQuitId,
  movingQuitId,
  setMovingQuitId,
  restart,
  restarting,
  setRestart,
  logRelapse,
  remove,
  setRemove,
  returnFocusRef,
}: {
  data: TrackerData;
  today: string;
  clockOffset: number;
  pending: boolean;
  perform: Perform;
  notify: Notify;
  folders: NonNullable<TrackerData["folders"]>;
  editor: "new" | Quit | null;
  setEditor: (value: "new" | Quit | null) => void;
  historyQuit: Quit | null;
  setHistoryQuitId: (value: string | null) => void;
  movingQuitId: string | null;
  setMovingQuitId: (value: string | null) => void;
  restart: { id: string; earlier: boolean } | null;
  restarting: Quit | undefined;
  setRestart: (value: { id: string; earlier: boolean } | null) => void;
  logRelapse: (quit: Quit, at?: string) => void;
  remove: Quit | null;
  setRemove: (value: Quit | null) => void;
  returnFocusRef: React.RefObject<HTMLElement | null>;
}) {
  return (
    <>
      <ConfirmDialog
        open={Boolean(editor)}
        wide
        title={editor && editor !== "new" ? "Edit quit" : "New quit"}
        onClose={() => setEditor(null)}
        actions={
          <>
            <button
              type="button"
              className={base.button}
              onClick={() => setEditor(null)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="quit-editor-form"
              className={base.primary}
              disabled={pending}
            >
              {editor && editor !== "new" ? "Save changes" : "Start quitting"}
            </button>
          </>
        }
      >
        {editor && (
          <QuitForm
            key={editor === "new" ? "new" : editor.id}
            formId="quit-editor-form"
            initial={editor === "new" ? undefined : editor}
            timeZone={data.timeZone}
            today={today}
            onCancel={() => setEditor(null)}
            onSave={(input, mode, startedAt) =>
              editor === "new"
                ? perform({
                    type: "quitAdd",
                    input,
                    mode,
                    ...(startedAt ? { startedAt } : {}),
                    expectedToday: today,
                  })
                : perform({
                    type: "quitEdit",
                    quitId: editor.id,
                    input,
                    expectedToday: today,
                  })
            }
          />
        )}
      </ConfirmDialog>
      {(() => {
        const movingQuit = movingQuitId
          ? ((data.quits ?? []).find((q) => q.id === movingQuitId) ?? null)
          : null;
        return (
          <MoveToFolderDialog
            open={!!movingQuit}
            itemName={movingQuit?.name ?? ""}
            currentFolderId={movingQuit?.folderId}
            folders={folders}
            today={today}
            pending={pending}
            perform={perform}
            onSelectFolder={(folderId) =>
              movingQuit
                ? perform({
                    type: "quitFolder",
                    quitId: movingQuit.id,
                    folderId,
                    expectedToday: today,
                  })
                : Promise.resolve(false)
            }
            onClose={() => setMovingQuitId(null)}
          />
        );
      })()}
      <ConfirmDialog
        open={!!historyQuit}
        title={historyQuit ? `History — ${historyQuit.name}` : "History"}
        onClose={() => {
          setHistoryQuitId(null);
          returnFocusRef.current?.focus();
          returnFocusRef.current = null;
        }}
        actions={
          <button
            type="button"
            className={base.button}
            onClick={() => {
              setHistoryQuitId(null);
              returnFocusRef.current?.focus();
              returnFocusRef.current = null;
            }}
          >
            Done
          </button>
        }
      >
        {historyQuit && (
          <div className={base.stack}>
            <p className={base.hint}>
              Started{" "}
              {new Intl.DateTimeFormat("en", {
                dateStyle: "medium",
                timeZone: data.timeZone,
              }).format(new Date(historyQuit.start.at))}
            </p>
            {historyQuit.resets.length === 0 ? (
              <p className={base.hint}>No relapses logged.</p>
            ) : (
              [...historyQuit.resets].reverse().map((reset) => {
                const label = new Intl.DateTimeFormat("en", {
                  dateStyle: "medium",
                  timeStyle: "short",
                  timeZone: data.timeZone,
                }).format(new Date(reset.at));
                return (
                  <div
                    key={`${reset.at}:${reset.date}`}
                    className={base.archivedRow}
                  >
                    <div>
                      <strong>Relapse</strong>
                      <p className={base.hint}>{label}</p>
                    </div>
                    <div className={base.actions}>
                      <button
                        type="button"
                        className={base.dangerOutline}
                        disabled={pending}
                        aria-label={`Delete relapse on ${reset.date}`}
                        onClick={() =>
                          void perform({
                            type: "quitDeleteReset",
                            quitId: historyQuit.id,
                            at: reset.at,
                            date: reset.date,
                            expectedToday: today,
                          }).then((done) => {
                            if (done)
                              notify({
                                text: "Relapse deleted.",
                                icon: "trash",
                              });
                          })
                        }
                      >
                        <IconTrash size={16} aria-hidden="true" />
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </ConfirmDialog>
      {restart && restarting && (
        <RestartDialog
          quit={restarting}
          today={today}
          timeZone={data.timeZone}
          clockOffset={clockOffset}
          pending={pending}
          initialEarlier={restart.earlier}
          onClose={() => setRestart(null)}
          onSave={(at) => logRelapse(restarting, at)}
        />
      )}
      <ConfirmDialog
        open={!!remove}
        title={remove ? `Delete “${remove.name}”?` : "Delete quit?"}
        onClose={() => setRemove(null)}
        actions={
          remove && (
            <>
              <button className={base.button} onClick={() => setRemove(null)}>
                Cancel
              </button>
              <button
                className={base.danger}
                disabled={pending}
                onClick={() => {
                  const quit = remove;
                  void perform({
                    type: "quitDelete",
                    quitId: quit.id,
                    expectedToday: today,
                  }).then((done) => {
                    if (!done) return;
                    setRemove(null);
                    notify({
                      text: `Deleted “${quit.name}”.`,
                      action: {
                        label: "Undo",
                        onClick: () =>
                          void perform({
                            type: "quitRestore",
                            quitId: quit.id,
                            expectedToday: today,
                          }),
                      },
                    });
                  });
                }}
              >
                Delete
              </button>
            </>
          )
        }
      >
        <p>
          Restore it in Settings within 30 days before its history is
          permanently deleted.
        </p>
      </ConfirmDialog>
    </>
  );
}

/** Settings (unlocked): hidden quits with full check-in, relapse, stats, edit, and unhide controls. */
export function HiddenQuitsList({
  data,
  today,
  clockOffset,
  pending,
  perform,
  notify,
  onUnhide,
}: {
  data: TrackerData;
  today: string;
  clockOffset: number;
  pending: boolean;
  perform: Perform;
  notify: Notify;
  onUnhide: (quitId: string) => void;
}) {
  const [editor, setEditor] = useState<"new" | Quit | null>(null);
  const [historyQuitId, setHistoryQuitId] = useState<string | null>(null);
  const [movingQuitId, setMovingQuitId] = useState<string | null>(null);
  const [restart, setRestart] = useState<{
    id: string;
    earlier: boolean;
  } | null>(null);
  const [remove, setRemove] = useState<Quit | null>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  const hiddenQuits = (data.quits ?? []).filter(
    (quit) => quit.hidden && !isQuitDeleted(quit),
  );
  const deletedHiddenQuits = (data.quits ?? []).filter(
    (quit) => quit.hidden && isQuitDeleted(quit),
  );
  const restarting = data.quits?.find(
    (q) => q.id === restart?.id && !isQuitDeleted(q) && q.hidden,
  );
  const historyQuit = historyQuitId
    ? ((data.quits ?? []).find((quit) => quit.id === historyQuitId) ?? null)
    : null;
  const folders = data.folders ?? [];
  const confirmRestart = data.preferences?.confirmQuitReset ?? true;

  function logRelapse(quit: Quit, at?: string) {
    void perform({
      type: "quitReset",
      quitId: quit.id,
      expectedToday: today,
      ...(at ? { at } : {}),
    }).then((done) => {
      if (!done) return;
      setRestart(null);
      notify({ text: "A new streak has started.", icon: "restart" });
    });
  }

  return (
    <>
      {hiddenQuits.map((quit) => (
        <QuitCard
          key={quit.id}
          quit={quit}
          today={today}
          clockOffset={clockOffset}
          pending={pending}
          indicator={data.preferences?.quitIndicator ?? "ring"}
          perform={perform}
          confirmRestart={confirmRestart}
          onEdit={(trigger) => {
            returnFocusRef.current = trigger;
            setEditor(quit);
          }}
          onHistory={(trigger) => {
            returnFocusRef.current = trigger;
            setHistoryQuitId(quit.id);
          }}
          onMoveToFolder={() => setMovingQuitId(quit.id)}
          onDelete={() => setRemove(quit)}
          onUnhide={() => onUnhide(quit.id)}
          onEarlier={() => setRestart({ id: quit.id, earlier: true })}
          onStartAgain={() => {
            if (confirmRestart) setRestart({ id: quit.id, earlier: false });
            else logRelapse(quit);
          }}
        />
      ))}
      {deletedHiddenQuits.map((quit) => (
        <button
          key={quit.id}
          className={base.button}
          disabled={pending}
          onClick={() => onUnhide(quit.id)}
        >
          Unhide {quit.name}
        </button>
      ))}
      <QuitDialogs
        data={data}
        today={today}
        clockOffset={clockOffset}
        pending={pending}
        perform={perform}
        notify={notify}
        folders={folders}
        editor={editor}
        setEditor={setEditor}
        historyQuit={historyQuit}
        setHistoryQuitId={setHistoryQuitId}
        movingQuitId={movingQuitId}
        setMovingQuitId={setMovingQuitId}
        restart={restart}
        restarting={restarting}
        setRestart={setRestart}
        logRelapse={logRelapse}
        remove={remove}
        setRemove={setRemove}
        returnFocusRef={returnFocusRef}
      />
    </>
  );
}

/** Settings: deleted quits, with Restore and Delete forever. */
export function DeletedQuits({
  data,
  today,
  pending,
  perform,
  notify,
}: {
  data: TrackerData;
  today: string;
  pending: boolean;
  perform: Perform;
  notify: Notify;
}) {
  const [purge, setPurge] = useState<Quit[] | null>(null);
  const deleted = (data.quits ?? []).filter(
    (quit) => isQuitDeleted(quit) && !quit.hidden,
  );
  if (!deleted.length) return null;
  const one = purge?.length === 1 ? purge[0] : null;
  return (
    <section className={base.panel} aria-labelledby="deleted-quits-title">
      <div className={base.panelHead}>
        <h2 id="deleted-quits-title">Deleted quits</h2>
        <button
          className={base.dangerOutline}
          aria-haspopup="dialog"
          disabled={pending}
          onClick={() => setPurge(deleted)}
        >
          Delete all forever…
        </button>
      </div>
      {deleted.map((quit) => (
        <div key={quit.id} className={base.archivedRow}>
          <div>
            <strong>
              {quit.icon && (
                <HabitIcon value={quit.icon} className={base.habitIcon} />
              )}
              {quit.name}
            </strong>
            <p className={base.hint}>
              Deleted{" "}
              {new Intl.DateTimeFormat("en", {
                month: "short",
                day: "numeric",
                timeZone: "UTC",
              }).format(new Date(`${quit.deleted.at(-1)!.from}T12:00:00Z`))}
              . Permanently deletes on{" "}
              {deletionExpiry(quit.deleted.at(-1)!.from)}.
            </p>
          </div>
          <div className={base.actions}>
            <button
              className={base.button}
              disabled={pending}
              aria-label={`Restore ${quit.name}`}
              onClick={() =>
                void perform({
                  type: "quitRestore",
                  quitId: quit.id,
                  expectedToday: today,
                })
              }
            >
              Restore
            </button>
            <button
              className={base.dangerOutline}
              aria-haspopup="dialog"
              disabled={pending}
              aria-label={`Delete ${quit.name} forever`}
              onClick={() => setPurge([quit])}
            >
              Delete forever…
            </button>
          </div>
        </div>
      ))}
      <ConfirmDialog
        open={!!purge}
        title={
          one
            ? `Delete “${one.name}” forever?`
            : `Delete ${purge?.length ?? 0} quits forever?`
        }
        onClose={() => setPurge(null)}
        actions={
          <>
            <button className={base.button} onClick={() => setPurge(null)}>
              Cancel
            </button>
            <button
              className={base.danger}
              disabled={pending}
              onClick={() => {
                const quitIds = (purge ?? []).map((quit) => quit.id);
                void perform({
                  type: "quitPurge",
                  quitIds,
                  expectedToday: today,
                }).then((done) => {
                  if (!done) return;
                  setPurge(null);
                  notify({
                    text: one
                      ? `“${one.name}” was deleted forever.`
                      : `${quitIds.length} quits were deleted forever.`,
                  });
                });
              }}
            >
              {one ? "Delete forever" : "Delete all forever"}
            </button>
          </>
        }
      >
        <p>
          {one ? "This quit, its streaks" : "These quits, their streaks"}, slips
          and milestones will be removed from every device. This cannot be
          undone.
        </p>
      </ConfirmDialog>
    </section>
  );
}
