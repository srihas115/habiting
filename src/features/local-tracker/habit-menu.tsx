"use client";

import { IconDotsVertical } from "@tabler/icons-react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import styles from "./habit-menu.module.css";

export type MenuItem = {
  label: string;
  icon: ReactNode;
  onSelect: () => void;
  disabled?: boolean;
  danger?: boolean;
};

/** A ⋮ button that opens a small action menu (WAI-ARIA menu button pattern). */
export function HabitMenu({
  name,
  items,
  disabled,
}: {
  name: string;
  items: MenuItem[];
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [openUp, setOpenUp] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const enabled = items
    .map((item, index) => (item.disabled ? -1 : index))
    .filter((index) => index >= 0);
  const menuItems = () => [
    ...(root.current?.querySelectorAll<HTMLButtonElement>(
      '[role="menuitem"]',
    ) ?? []),
  ];
  const focusItem = (index: number) => menuItems()[index]?.focus();
  useEffect(() => {
    if (!open) return;
    focusItem(enabled[0] ?? 0);
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
    // Focus the first item only when the menu opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  function close() {
    setOpen(false);
    trigger.current?.focus();
  }
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!open) return;
    const current = menuItems().indexOf(
      document.activeElement as HTMLButtonElement,
    );
    const position = enabled.indexOf(current);
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      focusItem(
        enabled[(position + step + enabled.length) % enabled.length] ?? 0,
      );
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      focusItem(event.key === "Home" ? enabled[0] : enabled.at(-1)!);
    } else if (event.key === "Tab") setOpen(false);
  }
  function toggle() {
    if (open) {
      setOpen(false);
      return;
    }
    const rect = trigger.current?.getBoundingClientRect();
    const estimatedHeight = items.length * 44 + 12;
    const spaceBelow = rect
      ? window.innerHeight - rect.bottom
      : estimatedHeight;
    const spaceAbove = rect ? rect.top : 0;
    setOpenUp(spaceBelow < estimatedHeight && spaceAbove > spaceBelow);
    setOpen(true);
  }
  return (
    <div ref={root} className={styles.root} onKeyDown={onKeyDown}>
      <button
        ref={trigger}
        className={styles.trigger}
        aria-label={`More actions for ${name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        disabled={disabled}
        onClick={toggle}
      >
        <IconDotsVertical size={18} aria-hidden="true" />
      </button>
      {open && (
        <div
          id={menuId}
          className={styles.menu}
          data-placement={openUp ? "top" : "bottom"}
          role="menu"
          aria-label={`Actions for ${name}`}
        >
          {items.map((item) => (
            <button
              key={item.label}
              role="menuitem"
              tabIndex={-1}
              className={item.danger ? styles.danger : undefined}
              aria-disabled={item.disabled || undefined}
              onClick={() => {
                if (item.disabled) return;
                // Return focus to the trigger first so a dialog opened by the
                // action restores focus there when it closes.
                close();
                item.onSelect();
              }}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
