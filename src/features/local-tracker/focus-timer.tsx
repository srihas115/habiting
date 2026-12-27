"use client";

import {
  IconCheck,
  IconLock,
  IconPlayerPause,
  IconPlayerPlay,
} from "@tabler/icons-react";
import { useEffect, useRef, useState } from "react";
import type { TimerConfig, TimerDisplay } from "./model";
import {
  elapsedFromSession,
  formatClockTime,
  formatDuration,
  readTimerSession,
  writeTimerSession,
  type PersistedTimerSession,
} from "./timer";
import styles from "./focus-timer.module.css";

type WakeLockSentinelLike = { release: () => Promise<void> };

export function FocusTimer({
  habitId,
  habitName,
  date,
  timeZone,
  targetSeconds,
  initialSeconds,
  config,
  onSaveAndClose,
}: {
  habitId: string;
  habitName: string;
  date: string;
  timeZone: string;
  targetSeconds: number;
  initialSeconds: number;
  config: TimerConfig;
  onSaveAndClose: (elapsedSeconds: number) => Promise<void>;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [display, setDisplay] = useState<TimerDisplay>(config.display);
  const [session, setSession] = useState<PersistedTimerSession>(() => {
    const existing = readTimerSession(habitId, date);
    if (existing) return existing;
    return {
      habitId,
      date,
      baseSeconds: Math.max(0, Math.floor(initialSeconds)),
      startedAtMs: Date.now(),
    };
  });
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [pausedByHidden, setPausedByHidden] = useState(false);
  const [saving, setSaving] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const holdStartRef = useRef<number | null>(null);
  const holdFrameRef = useRef<number | null>(null);
  const sessionRef = useRef(session);
  useEffect(() => {
    sessionRef.current = session;
    writeTimerSession(session);
  }, [session]);

  const elapsed = elapsedFromSession(session, nowMs);
  const remaining = Math.max(0, targetSeconds - elapsed);
  const extra = Math.max(0, elapsed - targetSeconds);
  const goalReached = elapsed >= targetSeconds;
  const isRunning = session.startedAtMs !== null;
  const locked = config.focusLock && (!goalReached || config.keepLockPastGoal);
  const fraction = targetSeconds > 0 ? Math.min(1, elapsed / targetSeconds) : 1;

  // Tick once per second while running (or for Clock display).
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  // Enter fullscreen (best-effort) and request Screen Wake Lock (best-effort).
  useEffect(() => {
    const el = rootRef.current;
    if (el?.requestFullscreen) {
      el.requestFullscreen().catch(() => {});
    }
    let sentinel: WakeLockSentinelLike | null = null;
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: "screen") => Promise<WakeLockSentinelLike> };
    };
    if (nav.wakeLock?.request) {
      nav.wakeLock
        .request("screen")
        .then((s) => {
          sentinel = s;
        })
        .catch(() => {});
    }
    return () => {
      if (sentinel) void sentinel.release().catch(() => {});
      if (document.fullscreenElement === el && document.exitFullscreen) {
        void document.exitFullscreen().catch(() => {});
      }
    };
  }, []);

  // Warn before closing/reloading an active focus session.
  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!saving && sessionRef.current.startedAtMs !== null) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [saving]);

  // Per-habit tab-hidden behavior: either pause automatically or keep counting via wall clock.
  useEffect(() => {
    if (!config.pauseOnHidden) return;
    const onVisibility = () => {
      const current = sessionRef.current;
      if (document.hidden && current.startedAtMs !== null) {
        const nextBase = elapsedFromSession(current, Date.now());
        setSession({ ...current, baseSeconds: nextBase, startedAtMs: null });
        setPausedByHidden(true);
      } else if (!document.hidden && pausedByHidden) {
        setPausedByHidden(false);
        setSession((prev) =>
          prev.startedAtMs === null
            ? { ...prev, startedAtMs: Date.now() }
            : prev,
        );
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [config.pauseOnHidden, pausedByHidden]);

  async function finish() {
    if (saving) return;
    setSaving(true);
    const total = elapsedFromSession(sessionRef.current, Date.now());
    writeTimerSession(null);
    await onSaveAndClose(total);
  }

  function togglePause() {
    setPausedByHidden(false);
    setSession((prev) => {
      if (prev.startedAtMs !== null) {
        return {
          ...prev,
          baseSeconds: elapsedFromSession(prev, Date.now()),
          startedAtMs: null,
        };
      }
      return { ...prev, startedAtMs: Date.now() };
    });
  }

  function cancelHold() {
    holdStartRef.current = null;
    if (holdFrameRef.current !== null) {
      window.cancelAnimationFrame(holdFrameRef.current);
      holdFrameRef.current = null;
    }
    setHoldProgress(0);
  }

  function startHold() {
    if (saving || holdStartRef.current !== null) return;
    const durationMs = Math.max(3, config.holdToExitSeconds) * 1000;
    holdStartRef.current = performance.now();
    const step = (ts: number) => {
      if (holdStartRef.current === null) return;
      const pct = Math.min(1, (ts - holdStartRef.current) / durationMs);
      setHoldProgress(pct);
      if (pct >= 1) {
        holdStartRef.current = null;
        holdFrameRef.current = null;
        void finish();
        return;
      }
      holdFrameRef.current = window.requestAnimationFrame(step);
    };
    holdFrameRef.current = window.requestAnimationFrame(step);
  }

  useEffect(() => cancelHold, []);

  const ringRadius = 140;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - fraction);
  const holdRadius = 13;
  const holdCircumference = 2 * Math.PI * holdRadius;
  const holdOffset = holdCircumference * (1 - holdProgress);

  const primaryReadout =
    display === "clock"
      ? formatClockTime(nowMs, timeZone)
      : display === "stopwatch"
        ? formatDuration(elapsed)
        : goalReached
          ? `+${formatDuration(extra)}`
          : formatDuration(remaining);

  const subReadout =
    display === "clock"
      ? goalReached
        ? `${formatDuration(elapsed)} logged (+${formatDuration(extra)} extra)`
        : `${formatDuration(remaining)} left of ${formatDuration(targetSeconds)}`
      : display === "stopwatch"
        ? goalReached
          ? `Goal ${formatDuration(targetSeconds)} reached`
          : `Goal ${formatDuration(targetSeconds)}`
        : goalReached
          ? `Total ${formatDuration(elapsed)} (goal ${formatDuration(targetSeconds)})`
          : `${formatDuration(elapsed)} of ${formatDuration(targetSeconds)}`;

  return (
    <div
      ref={rootRef}
      className={styles.overlay}
      data-theme="dark"
      role="dialog"
      aria-modal="true"
      aria-label={`Focus timer for ${habitName}`}
      data-testid="focus-timer"
    >
      <div className={styles.topBar}>
        <p className={styles.habitLabel}>{habitName}</p>
        <div
          className={styles.modeSwitch}
          role="group"
          aria-label="Timer display mode"
        >
          {(
            [
              ["countdown", "Timer"],
              ["stopwatch", "Stopwatch"],
              ["clock", "Clock"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`${styles.modeBtn}${display === id ? ` ${styles.modeBtnActive}` : ""}`}
              aria-pressed={display === id}
              onClick={() => setDisplay(id)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className={styles.centerStage}>
        <div className={styles.ringWrap}>
          <svg
            className={styles.ringSvg}
            viewBox="0 0 300 300"
            aria-hidden="true"
          >
            <circle
              className={styles.ringTrack}
              cx="150"
              cy="150"
              r={ringRadius}
            />
            <circle
              className={styles.ringValue}
              cx="150"
              cy="150"
              r={ringRadius}
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringOffset}
            />
          </svg>
          <div className={styles.ringContent}>
            {goalReached && (
              <p className={styles.goalBadge}>
                <IconCheck size={14} stroke={2.5} aria-hidden="true" />
                Goal reached
              </p>
            )}
            <p className={styles.readout} aria-live="off">
              {primaryReadout}
            </p>
            <p className={styles.subReadout}>{subReadout}</p>
          </div>
        </div>
        {pausedByHidden && (
          <p className={styles.statusNote}>Paused while you left this tab.</p>
        )}
        {!isRunning && !pausedByHidden && (
          <p className={styles.statusNote}>Paused</p>
        )}
        {config.focusLock && locked && (
          <p className={styles.statusNote}>
            <IconLock
              size={14}
              stroke={1.75}
              style={{ verticalAlign: "-2px", marginRight: 4 }}
              aria-hidden="true"
            />
            Focus lock active ·{" "}
            {config.pauseOnHidden
              ? "pauses if you leave"
              : "keeps counting in background"}
          </p>
        )}
      </div>

      <div className={styles.bottomActions}>
        {locked ? (
          <button
            type="button"
            className={styles.holdButton}
            disabled={saving}
            onPointerDown={startHold}
            onPointerUp={cancelHold}
            onPointerLeave={cancelHold}
            onPointerCancel={cancelHold}
            onKeyDown={(event) => {
              if (
                (event.key === " " || event.key === "Enter") &&
                !event.repeat
              ) {
                event.preventDefault();
                startHold();
              }
            }}
            onKeyUp={(event) => {
              if (event.key === " " || event.key === "Enter") cancelHold();
            }}
            onBlur={cancelHold}
          >
            <svg
              className={styles.holdRing}
              viewBox="0 0 34 34"
              aria-hidden="true"
            >
              <circle
                className={styles.holdTrack}
                cx="17"
                cy="17"
                r={holdRadius}
              />
              <circle
                className={styles.holdFill}
                cx="17"
                cy="17"
                r={holdRadius}
                strokeDasharray={holdCircumference}
                strokeDashoffset={holdOffset}
              />
            </svg>
            <span>
              {holdProgress > 0
                ? `Keep holding (${Math.ceil(config.holdToExitSeconds * (1 - holdProgress))}s)…`
                : `Hold ${config.holdToExitSeconds}s to exit`}
            </span>
          </button>
        ) : (
          <div className={styles.controlsRow}>
            {!goalReached && (
              <button
                type="button"
                className={styles.secondaryBtn}
                disabled={saving}
                onClick={togglePause}
              >
                {isRunning ? (
                  <>
                    <IconPlayerPause size={18} aria-hidden="true" />
                    Pause
                  </>
                ) : (
                  <>
                    <IconPlayerPlay size={18} aria-hidden="true" />
                    Resume
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              className={styles.primaryBtn}
              disabled={saving}
              onClick={() => void finish()}
            >
              <IconCheck size={18} aria-hidden="true" />
              {saving ? "Saving…" : "Done"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
