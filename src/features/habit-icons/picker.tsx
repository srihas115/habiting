"use client";

import {
  IconArrowsShuffle,
  IconBallFootball,
  IconBook,
  IconBuildingSkyscraper,
  IconToolsKitchen2,
  IconBulb,
  IconFlag,
  IconHeartbeat,
  IconHome,
  IconLeaf,
  IconMoodSmile,
  IconPaw,
  IconPhoto,
  IconPizza,
  IconPlane,
  IconCoin,
  IconClock,
  IconUser,
  IconHash,
  IconX,
  type Icon,
} from "@tabler/icons-react";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { emojiGroups } from "./emoji-data";
import { iconKeywords, keywords } from "./keywords";
import { HabitIcon } from "./icons";
import { restaurantIcons } from "./restaurants";
import { ICON_PREFIX, IMAGE_ICON_LIMIT, iconGroups } from "./values";
import styles from "./picker.module.css";

type Item = { value: string; name: string; keywords: string };
type Group = { name: string; Icon: Icon; items: Item[] };
type Tab = "emoji" | "icons" | "upload";

const emojiTabIcons: Record<string, Icon> = {
  "Smileys & Emotion": IconMoodSmile,
  "People & Body": IconUser,
  "Animals & Nature": IconLeaf,
  "Food & Drink": IconPizza,
  "Travel & Places": IconPlane,
  Activities: IconBallFootball,
  Objects: IconBulb,
  Symbols: IconHash,
  Flags: IconFlag,
};
const iconTabIcons: Record<string, Icon> = {
  People: IconMoodSmile,
  Health: IconHeartbeat,
  Food: IconPizza,
  Restaurants: IconToolsKitchen2,
  Activities: IconBallFootball,
  Nature: IconPaw,
  "Learning & work": IconBook,
  "Home & places": IconHome,
  Money: IconCoin,
  "Time & symbols": IconClock,
};
const emoji: Group[] = emojiGroups.map(([name, lines]) => ({
  name,
  Icon: emojiTabIcons[name] ?? IconMoodSmile,
  items: lines.split("\n").map((line) => {
    const space = line.indexOf(" ");
    const value = line.slice(0, space);
    return {
      value,
      name: line.slice(space + 1),
      keywords: keywords[value] ?? "",
    };
  }),
}));
const icons: Group[] = iconGroups.map(([name, names]) => ({
  name,
  Icon: iconTabIcons[name] ?? IconBuildingSkyscraper,
  items: names.split(" ").map((icon) => ({
    value: ICON_PREFIX + icon,
    name:
      restaurantIcons[icon]?.name ??
      (icon === "building-store" ? "Restaurant" : icon.replaceAll("-", " ")),
    keywords: `${restaurantIcons[icon]?.keywords ?? ""} ${restaurantIcons[icon]?.domain ?? ""} ${iconKeywords[icon] ?? ""}`,
  })),
}));

function filterGroups(groups: Group[], query: string) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return groups;
  return groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => {
        const text =
          `${item.name} ${item.keywords} ${group.name}`.toLowerCase();
        return (
          item.value === query.trim() ||
          words.every((word) => text.includes(word))
        );
      }),
    }))
    .filter((group) => group.items.length);
}

function random<T>(items: readonly T[]) {
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return items[values[0]! % items.length]!;
}

/** Resizes an image to a small square (cover crop) small enough to store with the habit. */
async function toIcon(file: Blob) {
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml")
    throw new Error("Choose a PNG, JPEG, WebP or GIF image.");
  if (file.size > 10_000_000) throw new Error("Choose an image under 10 MB.");
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("That image could not be read.");
  });
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser cannot resize images.");
  const side = Math.min(bitmap.width, bitmap.height);
  context.imageSmoothingQuality = "high";
  context.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    size,
    size,
  );
  bitmap.close();
  for (const [type, quality] of [
    ["image/webp", 0.85],
    ["image/png", undefined],
    ["image/jpeg", 0.8],
  ] as const) {
    const url = canvas.toDataURL(type, quality);
    if (url.startsWith(`data:${type};`) && url.length <= IMAGE_ICON_LIMIT)
      return url;
  }
  throw new Error("That image is too detailed to store. Try a simpler one.");
}

export default function IconPicker({
  value,
  onChange,
  onClose,
}: {
  value: string;
  onChange: (value: string) => void;
  onClose: () => void;
}) {
  const id = useId();
  const [tab, setTab] = useState<Tab>(
    value.startsWith(ICON_PREFIX)
      ? "icons"
      : value.startsWith("data:")
        ? "upload"
        : "emoji",
  );
  const [query, setQuery] = useState("");
  const [upload, setUpload] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number } | null>(
    null,
  );
  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const filter = useRef<HTMLInputElement>(null);

  const updatePosition = useCallback(() => {
    const anchor = root.current?.parentElement;
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const pickerWidth = Math.min(380, window.innerWidth - 32);
    const pickerHeight = root.current?.offsetHeight || 380;
    const margin = 16;
    const left = Math.max(
      margin,
      Math.min(rect.left, window.innerWidth - pickerWidth - margin),
    );
    const spaceBelow = window.innerHeight - rect.bottom - margin;
    const spaceAbove = rect.top - margin;
    const top =
      spaceBelow >= pickerHeight || spaceBelow >= spaceAbove
        ? Math.min(rect.bottom + 8, window.innerHeight - pickerHeight - margin)
        : Math.max(margin, rect.top - pickerHeight - 8);
    setCoords({ top: Math.max(margin, top), left });
  }, []);

  useLayoutEffect(() => {
    updatePosition();
  }, [updatePosition, tab]);

  useEffect(() => {
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, {
      capture: true,
      passive: true,
    });
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, { capture: true });
    };
  }, [updatePosition]);
  const groups = tab === "icons" ? icons : emoji;
  const shown = useMemo(() => filterGroups(groups, query), [groups, query]);
  const matchCount = useMemo(
    () => shown.reduce((total, group) => total + group.items.length, 0),
    [shown],
  );
  const kind = tab === "icons" ? "icon" : "emoji";

  useEffect(() => {
    filter.current?.focus();
  }, [tab]);
  useEffect(() => {
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) onClose();
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key === "Tab" && root.current) {
        const focusable = [
          ...root.current.querySelectorAll<HTMLElement>(
            'button:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])',
          ),
        ].filter((el) => el.offsetParent !== null);
        if (!focusable.length) return;
        const first = focusable[0]!;
        const last = focusable[focusable.length - 1]!;
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  function choose(next: string) {
    onChange(next);
    onClose();
  }
  async function read(file: Blob | null | undefined) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      setUpload(await toIcon(file));
    } catch (problem) {
      setError(
        problem instanceof Error ? problem.message : "That image failed.",
      );
    } finally {
      setBusy(false);
    }
  }
  function paste(event: ClipboardEvent) {
    const file = [...event.clipboardData.files].find((item) =>
      item.type.startsWith("image/"),
    );
    if (file) {
      event.preventDefault();
      void read(file);
    }
  }
  function switchTab(next: Tab) {
    setTab(next);
    setQuery("");
    setError("");
    scroller.current?.scrollTo({ top: 0 });
  }

  const tabs: [Tab, string][] = [
    ["emoji", "Emoji"],
    ["icons", "Icons"],
    ["upload", "Upload"],
  ];
  function onTabKeyDown(
    event: ReactKeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const nextIndex =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? tabs.length - 1
          : (index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) %
            tabs.length;
    const nextTab = tabs[nextIndex]![0];
    switchTab(nextTab);
    window.requestAnimationFrame(() => {
      document.getElementById(`${id}-${nextTab}`)?.focus();
    });
  }
  return (
    <div
      ref={root}
      className={styles.picker}
      style={coords ? { top: coords.top, left: coords.left } : { opacity: 0 }}
      role="dialog"
      aria-modal="true"
      aria-label="Choose an icon"
      onPaste={tab === "upload" ? paste : undefined}
    >
      <div className={styles.header}>
        <div role="tablist" aria-label="Icon type" className={styles.tabs}>
          {tabs.map(([key, label], index) => (
            <button
              key={key}
              type="button"
              role="tab"
              id={`${id}-${key}`}
              aria-selected={tab === key}
              aria-controls={`${id}-panel`}
              tabIndex={tab === key ? 0 : -1}
              className={styles.tab}
              onKeyDown={(event) => onTabKeyDown(event, index)}
              onClick={() => switchTab(key)}
            >
              {label}
            </button>
          ))}
        </div>
        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.remove}
            onClick={() => choose("")}
            disabled={!value}
          >
            Remove
          </button>
          <button
            type="button"
            className={styles.close}
            aria-label="Close icon picker"
            onClick={onClose}
          >
            <IconX size={18} stroke={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div
        id={`${id}-panel`}
        role="tabpanel"
        aria-labelledby={`${id}-${tab}`}
        className={styles.panel}
      >
        {tab === "upload" ? (
          <div className={styles.upload}>
            <label className={styles.uploadButton}>
              <IconPhoto size={18} stroke={1.75} aria-hidden="true" />
              {busy ? "Reading image…" : "Upload an image"}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className={styles.fileInput}
                onChange={(event) => {
                  void read(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </label>
            <p className={styles.note}>
              or paste an image here (⌘V / Ctrl+V). It is shrunk to a small
              square and saved with this habit.
            </p>
            {upload && (
              <div className={styles.preview}>
                <HabitIcon value={upload} size={48} />
                <span>Preview</span>
              </div>
            )}
            {error && (
              <p role="alert" className={styles.error}>
                {error}
              </p>
            )}
            <div className={styles.uploadActions}>
              <button type="button" className={styles.text} onClick={onClose}>
                Cancel
              </button>
              <button
                type="button"
                className={styles.save}
                disabled={!upload || busy}
                onClick={() => choose(upload)}
              >
                Save
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className={styles.search}>
              <input
                ref={filter}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Filter…"
                aria-label={`Filter ${kind === "icon" ? "icons" : "emoji"}`}
                autoComplete="off"
              />
              <button
                type="button"
                className={styles.square}
                aria-label={`Random ${kind}`}
                title={`Random ${kind}`}
                onClick={() =>
                  onChange(random(groups.flatMap((group) => group.items)).value)
                }
              >
                <IconArrowsShuffle size={18} stroke={1.75} aria-hidden="true" />
              </button>
            </div>
            <div ref={scroller} className={styles.scroller}>
              <p className="sr-only" aria-live="polite">
                {query.trim()
                  ? matchCount === 0
                    ? `No ${kind === "icon" ? "icons" : "emoji"} match ${query.trim()}.`
                    : `${matchCount} ${kind === "icon" ? "icons" : "emoji"} shown.`
                  : ""}
              </p>
              {shown.length ? (
                shown.map((group) => (
                  <section
                    key={group.name}
                    id={`${id}-${tab}-${group.name}`}
                    aria-label={group.name}
                  >
                    <h3 className={styles.groupName}>{group.name}</h3>
                    <div
                      className={
                        group.name === "Restaurants"
                          ? styles.restaurantGrid
                          : styles.grid
                      }
                    >
                      {group.items.map((item) => (
                        <button
                          key={item.value}
                          type="button"
                          className={
                            group.name === "Restaurants"
                              ? `${styles.item} ${styles.restaurantItem}`
                              : styles.item
                          }
                          aria-label={item.name}
                          aria-pressed={item.value === value}
                          title={item.name}
                          onClick={() => choose(item.value)}
                        >
                          <HabitIcon value={item.value} size={22} />
                          {group.name === "Restaurants" && (
                            <span>{item.name}</span>
                          )}
                        </button>
                      ))}
                    </div>
                  </section>
                ))
              ) : (
                <p className={styles.note}>No matches.</p>
              )}
            </div>
            {!query && (
              <nav className={styles.categories} aria-label="Categories">
                {groups.map((group) => (
                  <button
                    key={group.name}
                    type="button"
                    className={styles.category}
                    aria-label={group.name}
                    title={group.name}
                    onClick={() =>
                      document
                        .getElementById(`${id}-${tab}-${group.name}`)
                        ?.scrollIntoView({ block: "start" })
                    }
                  >
                    <group.Icon size={18} stroke={1.75} aria-hidden="true" />
                  </button>
                ))}
              </nav>
            )}
          </>
        )}
      </div>
    </div>
  );
}
