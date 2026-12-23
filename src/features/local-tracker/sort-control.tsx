"use client";

import { IconArrowsSort, IconCheck } from "@tabler/icons-react";
import { useEffect, useId, useRef, useState } from "react";
import type { SortField, SortOrder, SortPreference } from "./model";
import styles from "./sort-control.module.css";

const fieldLabels: { value: SortField; label: string }[] = [
  { value: "custom", label: "Custom" },
  { value: "start", label: "Start time" },
  { value: "progress", label: "Goal progress" },
  { value: "name", label: "Name" },
];

const orderLabels: { value: SortOrder; label: string }[] = [
  { value: "asc", label: "Ascending" },
  { value: "desc", label: "Descending" },
];

export function SortControl({
  value,
  onChange,
  disabled,
  label = "Sort",
}: {
  value: SortPreference;
  onChange: (next: SortPreference) => void;
  disabled?: boolean;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const activeField =
    fieldLabels.find((item) => item.value === value.by)?.label ?? "Custom";

  return (
    <div ref={rootRef} className={styles.wrap}>
      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        disabled={disabled}
        aria-label={`${label}: ${activeField}, ${value.order === "asc" ? "ascending" : "descending"}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((was) => !was)}
      >
        <IconArrowsSort size={18} stroke={1.75} aria-hidden="true" />
        <span>Sort</span>
      </button>
      {open && (
        <div id={menuId} role="menu" aria-label={label} className={styles.menu}>
          <div className={styles.groupLabel}>Sort by</div>
          {fieldLabels.map((item) => {
            const selected = value.by === item.value;
            return (
              <button
                key={item.value}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                className={styles.item}
                onClick={() => {
                  onChange({ ...value, by: item.value });
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
              >
                <span className={styles.check}>
                  {selected && (
                    <IconCheck size={16} stroke={2} aria-hidden="true" />
                  )}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
          <div className={styles.divider} role="separator" />
          <div className={styles.groupLabel}>Order</div>
          {orderLabels.map((item) => {
            const selected = value.order === item.value;
            return (
              <button
                key={item.value}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                className={styles.item}
                onClick={() => {
                  onChange({ ...value, order: item.value });
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
              >
                <span className={styles.check}>
                  {selected && (
                    <IconCheck size={16} stroke={2} aria-hidden="true" />
                  )}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
