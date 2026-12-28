"use client";

import { IconCheck } from "@tabler/icons-react";
import { useSyncExternalStore } from "react";
import {
  applyPalette,
  COLOR_PALETTES,
  DEFAULT_PALETTE,
  type ColorPalette,
  type PaletteGroup,
  type PaletteId,
  readStoredPalette,
  subscribePalette,
} from "@/config/palettes";
import styles from "./theme-palette-setting.module.css";

const GROUPS: readonly { id: PaletteGroup; label: string }[] = [
  { id: "classic", label: "Classic" },
  { id: "metallic", label: "Metallic" },
];

function PaletteCard({
  palette,
  active,
  onSelect,
}: {
  palette: ColorPalette;
  active: boolean;
  onSelect: () => void;
}) {
  return (
    <label className={styles.card} data-active={active}>
      <input
        type="radio"
        name="color-palette"
        value={palette.id}
        checked={active}
        onChange={onSelect}
        className={styles.radio}
      />
      <span className={styles.swatches} aria-hidden="true">
        {palette.swatches.map((hex) => (
          <span
            key={hex}
            className={styles.swatch}
            style={{ backgroundColor: hex }}
          />
        ))}
        {palette.gradient && (
          <span
            className={styles.gradientSwatch}
            style={{ background: palette.gradient }}
          />
        )}
      </span>
      <span className={styles.meta}>
        <span className={styles.name}>{palette.name}</span>
        <span className={styles.desc}>{palette.description}</span>
      </span>
      <span className={styles.check} aria-hidden="true">
        {active && <IconCheck size={16} stroke={2.25} />}
      </span>
    </label>
  );
}

export function ThemePaletteSetting({
  showHeading = true,
}: {
  showHeading?: boolean;
}) {
  const selected = useSyncExternalStore<PaletteId>(
    subscribePalette,
    readStoredPalette,
    () => DEFAULT_PALETTE,
  );

  return (
    <section className={styles.section}>
      <fieldset className={styles.fieldset}>
        <legend className={showHeading ? styles.legend : "sr-only"}>
          {showHeading ? <h2>Themes</h2> : "Themes"}
        </legend>
        <p className={styles.hint}>
          Changes accent, progress, and tint colors while keeping the neutral
          gray surfaces from Light and Dark mode. If your Android or iPhone Home
          Screen icon still shows the old theme, add the shortcut again from
          your browser.
        </p>
        {GROUPS.map((group) => {
          const items = COLOR_PALETTES.filter((p) => p.group === group.id);
          return (
            <div key={group.id} className={styles.group}>
              <h3 className={styles.groupLabel}>{group.label}</h3>
              <div className={styles.grid}>
                {items.map((palette) => (
                  <PaletteCard
                    key={palette.id}
                    palette={palette}
                    active={selected === palette.id}
                    onSelect={() => applyPalette(palette.id, true)}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </fieldset>
    </section>
  );
}
