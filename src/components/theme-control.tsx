"use client";

import {
  IconCheck,
  IconDeviceDesktop,
  IconMoon,
  IconSun,
} from "@tabler/icons-react";
import { useTheme } from "next-themes";
import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

const subscribe = () => () => {};
const choices = [
  { value: "light", label: "Light", Icon: IconSun },
  { value: "dark", label: "Dark", Icon: IconMoon },
  { value: "system", label: "System", Icon: IconDeviceDesktop },
] as const;

export function ThemeControl() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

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

  const current =
    (mounted && choices.find((choice) => choice.value === theme)) || choices[2];
  const ActiveIcon = mounted && resolvedTheme === "dark" ? IconMoon : IconSun;

  return (
    <div ref={rootRef} className="theme-control">
      <button
        ref={triggerRef}
        type="button"
        className="theme-trigger"
        aria-label={`Appearance (${current.label} theme)`}
        title={`Appearance: ${current.label}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((was) => !was)}
      >
        <ActiveIcon size={18} stroke={1.75} aria-hidden="true" />
      </button>
      {open && (
        <div
          id={menuId}
          className="theme-menu"
          role="menu"
          aria-label="Appearance"
        >
          {choices.map(({ value, label, Icon }) => {
            const selected = mounted && theme === value;
            return (
              <button
                key={value}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                className="theme-option"
                onClick={() => {
                  setTheme(value);
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
              >
                <Icon size={18} stroke={1.75} aria-hidden="true" />
                <span>{label}</span>
                {selected && (
                  <IconCheck
                    size={16}
                    stroke={2}
                    className="theme-check"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
