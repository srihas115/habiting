"use client";

import {
  IconChevronLeft,
  IconChevronRight,
  IconMinus,
  IconMoodPlus,
  IconPencil,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";
import { useRef, useState, type FormEvent } from "react";
import { HabitIcon } from "../habit-icons/icons";
import dynamic from "next/dynamic";
import { ConfirmDialog } from "../local-tracker/confirm-dialog";
import { HabitMenu } from "../local-tracker/habit-menu";
import { ListSearch } from "../local-tracker/list-search";
import type { TrackerCommand, TrackerData } from "../local-tracker/model";
import trackerStyles from "../local-tracker/tracker.module.css";
import {
  YEARLY_MAX_TARGET,
  YEARLY_MAX_YEAR,
  YEARLY_MIN_YEAR,
  daysInYear,
  dayOfYear,
  formatYearlyGoalProgress,
  yearlyFraction,
  yearlyGoalInputSchema,
  yearlyPace,
  yearlySummary,
  type YearlyGoal,
  type YearlyGoalInput,
} from "./model";
import styles from "./yearly.module.css";
const IconPicker = dynamic(() => import("../habit-icons/picker"), {
  ssr: false,
});

function YearlyGoalForm({
  formId,
  defaultYear,
  initial,
  onSave,
}: {
  formId: string;
  defaultYear: number;
  initial?: YearlyGoal;
  onSave: (input: YearlyGoalInput) => Promise<boolean>;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [icon, setIcon] = useState(initial?.icon ?? "");
  const [picking, setPicking] = useState(false);
  const [year, setYear] = useState(String(initial?.year ?? defaultYear));
  const [target, setTarget] = useState(String(initial?.target ?? 20));
  const [unit, setUnit] = useState(initial?.unit ?? "");
  const [count, setCount] = useState(String(initial?.count ?? 0));
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [error, setError] = useState<string | null>(null);
  const iconButton = useRef<HTMLButtonElement>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const parsedYear = Number(year);
    const parsedTarget = Number(target);
    const parsedCount = Number(count);
    const result = yearlyGoalInputSchema.safeParse({
      name: name.trim(),
      ...(icon ? { icon } : {}),
      year: parsedYear,
      target: parsedTarget,
      unit: unit.trim(),
      count: parsedCount,
      ...(notes.trim() ? { notes: notes.trim() } : {}),
    });
    if (!result.success) {
      setError(
        !name.trim()
          ? "Enter a goal name."
          : !Number.isInteger(parsedTarget) ||
              parsedTarget < 1 ||
              parsedTarget > YEARLY_MAX_TARGET
            ? `Target must be a whole number from 1 to ${YEARLY_MAX_TARGET.toLocaleString()}.`
            : !Number.isInteger(parsedCount) ||
                parsedCount < 0 ||
                parsedCount > YEARLY_MAX_TARGET
              ? `Current progress must be a whole number from 0 to ${YEARLY_MAX_TARGET.toLocaleString()}.`
              : `Year must be between ${YEARLY_MIN_YEAR} and ${YEARLY_MAX_YEAR}.`,
      );
      return;
    }
    setError(null);
    await onSave(result.data);
  }

  return (
    <form id={formId} className={trackerStyles.form} onSubmit={handleSubmit}>
      <div className={trackerStyles.iconField}>
        <button
          ref={iconButton}
          type="button"
          className={trackerStyles.iconTrigger}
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

      <label>
        <span>Goal name</span>
        <input
          type="text"
          maxLength={80}
          placeholder="Read books"
          value={name}
          autoFocus
          onChange={(event) => setName(event.target.value)}
        />
      </label>

      <div className={styles.rowTwo}>
        <label>
          <span>Yearly target</span>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={YEARLY_MAX_TARGET}
            step={1}
            value={target}
            onChange={(event) => setTarget(event.target.value)}
          />
        </label>
        <label>
          <span>Unit (optional)</span>
          <input
            type="text"
            maxLength={40}
            placeholder="books"
            value={unit}
            onChange={(event) => setUnit(event.target.value)}
          />
        </label>
      </div>

      <div className={styles.rowTwo}>
        <label>
          <span>Year</span>
          <input
            type="number"
            inputMode="numeric"
            min={YEARLY_MIN_YEAR}
            max={YEARLY_MAX_YEAR}
            step={1}
            value={year}
            onChange={(event) => setYear(event.target.value)}
          />
        </label>
        <label>
          <span>{initial ? "Completed so far" : "Starting count"}</span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            max={YEARLY_MAX_TARGET}
            step={1}
            value={count}
            onChange={(event) => setCount(event.target.value)}
          />
        </label>
      </div>

      <label>
        <span>Notes (optional)</span>
        <textarea
          rows={3}
          maxLength={2000}
          placeholder="Book titles, milestones, or reminders…"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
      </label>

      {error && (
        <p role="alert" className={trackerStyles.error}>
          {error}
        </p>
      )}
    </form>
  );
}

export function YearlyTab({
  data,
  today,
  initialYear,
  initialSearch = "",
  pending,
  perform,
  notify,
}: {
  data: TrackerData;
  today: string;
  initialYear?: number;
  initialSearch?: string;
  pending: boolean;
  perform: (command: TrackerCommand) => Promise<boolean>;
  notify: (message: string) => void;
}) {
  const currentYear = Number(today.slice(0, 4));
  const [selectedYear, setSelectedYear] = useState(initialYear ?? currentYear);
  const [search, setSearch] = useState(initialSearch);
  const [editor, setEditor] = useState<"new" | YearlyGoal | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<YearlyGoal | null>(null);
  const [countEditor, setCountEditor] = useState<{
    goal: YearlyGoal;
    value: string;
  } | null>(null);

  const allGoals = data.yearlyGoals ?? [];
  const yearGoals = allGoals.filter((goal) => goal.year === selectedYear);
  const query = search.trim().toLowerCase();
  const visibleGoals = query
    ? yearGoals.filter(
        (goal) =>
          goal.name.toLowerCase().includes(query) ||
          goal.unit.toLowerCase().includes(query) ||
          (goal.notes ?? "").toLowerCase().includes(query),
      )
    : yearGoals;
  const summary = yearlySummary(yearGoals);
  const daysLeft =
    selectedYear === currentYear
      ? Math.max(0, daysInYear(selectedYear) - dayOfYear(today))
      : null;

  async function saveGoal(input: YearlyGoalInput) {
    const ok = await perform(
      editor && editor !== "new"
        ? { type: "yearlyEdit", goalId: editor.id, input, expectedToday: today }
        : { type: "yearlyAdd", input, expectedToday: today },
    );
    if (ok) {
      setSelectedYear(input.year);
      setSearch("");
      setEditor(null);
      notify(
        editor && editor !== "new"
          ? `Updated “${input.name}”.`
          : `Added “${input.name}”.`,
      );
    }
    return ok;
  }

  async function saveDirectCount(event: FormEvent) {
    event.preventDefault();
    if (!countEditor) return;
    const parsed = Number(countEditor.value);
    if (!Number.isInteger(parsed) || parsed < 0 || parsed > YEARLY_MAX_TARGET) {
      notify(
        `Enter a whole number from 0 to ${YEARLY_MAX_TARGET.toLocaleString()}.`,
      );
      return;
    }
    const ok = await perform({
      type: "yearlySetCount",
      goalId: countEditor.goal.id,
      count: parsed,
      expectedToday: today,
    });
    if (ok) setCountEditor(null);
  }

  return (
    <section
      role="tabpanel"
      id="panel-yearly"
      aria-labelledby="tab-yearly"
      className={`${trackerStyles.stack} page-fade`}
    >
      <div className={trackerStyles.titleRow}>
        <h1>Yearly</h1>
        <div className={trackerStyles.titleActions}>
          <div className={styles.yearBar} aria-label="Select year">
            <button
              type="button"
              className={trackerStyles.iconButton}
              aria-label="Previous year"
              disabled={selectedYear <= YEARLY_MIN_YEAR}
              onClick={() =>
                setSelectedYear((y) => Math.max(YEARLY_MIN_YEAR, y - 1))
              }
            >
              <IconChevronLeft size={20} aria-hidden="true" />
            </button>
            <span className={styles.yearLabel} aria-live="polite">
              {selectedYear}
            </span>
            <button
              type="button"
              className={trackerStyles.iconButton}
              aria-label="Next year"
              disabled={selectedYear >= YEARLY_MAX_YEAR}
              onClick={() =>
                setSelectedYear((y) => Math.min(YEARLY_MAX_YEAR, y + 1))
              }
            >
              <IconChevronRight size={20} aria-hidden="true" />
            </button>
          </div>
          <button
            type="button"
            className={trackerStyles.primary}
            disabled={pending}
            onClick={() => setEditor("new")}
          >
            <IconPlus size={19} aria-hidden="true" />
            New goal
          </button>
        </div>
      </div>

      <section
        className={trackerStyles.summary}
        aria-label={`${selectedYear} yearly summary`}
      >
        <div>
          <p className={trackerStyles.eyebrow}>{selectedYear} YEAR</p>
          <p className={trackerStyles.score}>
            {summary.average === null ? "—" : `${summary.average.toFixed(2)}%`}
          </p>
          <p className={styles.summaryMeta}>
            {summary.total === 0
              ? `No goals set for ${selectedYear} yet.`
              : `${summary.completed} of ${summary.total} ${summary.total === 1 ? "goal" : "goals"} reached${
                  daysLeft !== null
                    ? ` · ${daysLeft} ${daysLeft === 1 ? "day" : "days"} left in ${selectedYear}`
                    : ""
                }`}
          </p>
        </div>
        <svg
          className={trackerStyles.ring}
          viewBox="0 0 100 100"
          aria-hidden="true"
        >
          <circle className={trackerStyles.ringTrack} cx="50" cy="50" r="43" />
          <circle
            className={trackerStyles.ringValue}
            cx="50"
            cy="50"
            r="43"
            pathLength="100"
            strokeDasharray={`${summary.average ?? 0} 100`}
          />
        </svg>
      </section>

      {yearGoals.length > 0 && (
        <ListSearch items="yearly goals" value={search} onChange={setSearch} />
      )}

      {yearGoals.length === 0 ? (
        <div className={styles.empty}>
          <h2>Set your {selectedYear} goals</h2>
          <p>
            Track big annual targets separately from your daily habits — like
            reading 20 books, running 500 miles, or shipping 4 projects.
          </p>
          <button
            type="button"
            className={trackerStyles.primary}
            disabled={pending}
            onClick={() => setEditor("new")}
          >
            <IconPlus size={18} aria-hidden="true" />
            New yearly goal
          </button>
        </div>
      ) : visibleGoals.length === 0 ? (
        <p role="status" className={trackerStyles.muted}>
          No yearly goals match “{search}”.
        </p>
      ) : (
        <div className={styles.grid}>
          {visibleGoals.map((goal) => {
            const pct = yearlyFraction(goal) * 100;
            const pace = yearlyPace(goal, today);
            const complete = goal.count >= goal.target;
            const paceClass =
              pace.state === "complete"
                ? styles.paceComplete
                : pace.state === "ahead"
                  ? styles.paceAhead
                  : pace.state === "behind"
                    ? styles.paceBehind
                    : "";
            return (
              <article
                key={goal.id}
                className={`${styles.card} ${complete ? styles.cardComplete : ""}`}
                aria-label={goal.name}
              >
                <div className={styles.cardHead}>
                  <div className={styles.cardTitleWrap}>
                    <h2 className={styles.cardTitle}>
                      {goal.icon && (
                        <span className={styles.cardIcon}>
                          <HabitIcon value={goal.icon} size={20} />
                        </span>
                      )}
                      <span>{goal.name}</span>
                    </h2>
                    <div className={styles.cardSub}>
                      <span>{formatYearlyGoalProgress(goal)}</span>
                      <span className={`${styles.paceBadge} ${paceClass}`}>
                        {pace.label}
                      </span>
                    </div>
                  </div>
                  <HabitMenu
                    name={goal.name}
                    disabled={pending}
                    items={[
                      {
                        label: "Edit",
                        icon: <IconPencil size={17} aria-hidden="true" />,
                        onSelect: () => setEditor(goal),
                      },
                      {
                        label: "Delete",
                        icon: <IconTrash size={17} aria-hidden="true" />,
                        danger: true,
                        onSelect: () => setDeleteTarget(goal),
                      },
                    ]}
                  />
                </div>

                <div className={styles.cardBody}>
                  <div className={styles.progressWrap}>
                    <div className={styles.progressMeta}>
                      <strong>{pct.toFixed(2)}%</strong>
                      {pace.expectedByNow !== null && !complete && (
                        <span>
                          Pace: ~
                          {Math.round(pace.expectedByNow).toLocaleString()} by
                          today
                        </span>
                      )}
                    </div>
                    <div
                      className={styles.track}
                      role="progressbar"
                      aria-label={`${goal.name} progress`}
                      aria-valuemin={0}
                      aria-valuemax={goal.target}
                      aria-valuenow={Math.min(goal.count, goal.target)}
                    >
                      <div
                        className={styles.fill}
                        style={{ width: `${pct}%` }}
                      />
                      {pace.yearElapsedPercent !== null && (
                        <span
                          className={styles.paceTick}
                          style={{ left: `${pace.yearElapsedPercent}%` }}
                          title={`Year elapsed: ${Math.round(pace.yearElapsedPercent)}%`}
                          aria-hidden="true"
                        />
                      )}
                    </div>
                  </div>

                  <div className={styles.controls}>
                    <button
                      type="button"
                      className={trackerStyles.iconButton}
                      aria-label={`Decrease ${goal.name}`}
                      disabled={pending || goal.count <= 0}
                      onClick={() =>
                        void perform({
                          type: "yearlyDelta",
                          goalId: goal.id,
                          delta: -1,
                          expectedToday: today,
                        })
                      }
                    >
                      <IconMinus size={18} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className={styles.countButton}
                      aria-label={`${goal.count.toLocaleString()} — Set count for ${goal.name}`}
                      title="Click to edit count"
                      disabled={pending}
                      onClick={() =>
                        setCountEditor({ goal, value: String(goal.count) })
                      }
                    >
                      {goal.count.toLocaleString()}
                    </button>
                    <button
                      type="button"
                      className={trackerStyles.iconButton}
                      aria-label={`Increase ${goal.name}`}
                      disabled={pending || goal.count >= YEARLY_MAX_TARGET}
                      onClick={() =>
                        void perform({
                          type: "yearlyDelta",
                          goalId: goal.id,
                          delta: 1,
                          expectedToday: today,
                        })
                      }
                    >
                      <IconPlus size={18} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {goal.notes && <p className={styles.notes}>{goal.notes}</p>}
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(editor)}
        wide
        title={
          editor && editor !== "new" ? "Edit yearly goal" : "New yearly goal"
        }
        onClose={() => setEditor(null)}
        actions={
          <>
            <button
              type="button"
              className={trackerStyles.button}
              onClick={() => setEditor(null)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="yearly-goal-form"
              className={trackerStyles.primary}
              disabled={pending}
            >
              {editor && editor !== "new" ? "Save changes" : "Save goal"}
            </button>
          </>
        }
      >
        {editor && (
          <YearlyGoalForm
            key={editor === "new" ? `new-${selectedYear}` : editor.id}
            formId="yearly-goal-form"
            defaultYear={selectedYear}
            initial={editor === "new" ? undefined : editor}
            onSave={saveGoal}
          />
        )}
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(countEditor)}
        title={
          countEditor ? `Update “${countEditor.goal.name}”` : "Update count"
        }
        onClose={() => setCountEditor(null)}
        actions={
          <>
            <button
              type="button"
              className={trackerStyles.button}
              onClick={() => setCountEditor(null)}
            >
              Cancel
            </button>
            <button
              type="submit"
              form="yearly-count-form"
              className={trackerStyles.primary}
              disabled={pending}
            >
              Save
            </button>
          </>
        }
      >
        {countEditor && (
          <form
            id="yearly-count-form"
            className={trackerStyles.form}
            onSubmit={saveDirectCount}
          >
            <label>
              <span>
                Completed
                {countEditor.goal.unit ? ` (${countEditor.goal.unit})` : ""}
              </span>
              <input
                type="number"
                inputMode="numeric"
                autoFocus
                min={0}
                max={YEARLY_MAX_TARGET}
                step={1}
                value={countEditor.value}
                onChange={(event) =>
                  setCountEditor({ ...countEditor, value: event.target.value })
                }
              />
            </label>
            <p className={styles.formHint}>
              Target: {countEditor.goal.target.toLocaleString()}
              {countEditor.goal.unit ? ` ${countEditor.goal.unit}` : ""} in{" "}
              {countEditor.goal.year}.
            </p>
          </form>
        )}
      </ConfirmDialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={
          deleteTarget
            ? `Delete “${deleteTarget.name}”?`
            : "Delete yearly goal?"
        }
        destructive
        onClose={() => setDeleteTarget(null)}
        actions={
          deleteTarget && (
            <>
              <button
                type="button"
                className={trackerStyles.button}
                onClick={() => setDeleteTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className={trackerStyles.danger}
                disabled={pending}
                onClick={async () => {
                  const target = deleteTarget;
                  const ok = await perform({
                    type: "yearlyDelete",
                    goalId: target.id,
                    expectedToday: today,
                  });
                  if (ok) {
                    setDeleteTarget(null);
                    notify(`Deleted “${target.name}”.`);
                  }
                }}
              >
                Delete goal
              </button>
            </>
          )
        }
      >
        <p>
          This permanently removes this yearly goal and its current progress.
        </p>
      </ConfirmDialog>
    </section>
  );
}
