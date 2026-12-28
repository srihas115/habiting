"use client";

import { IconCheck } from "@tabler/icons-react";
import { useSyncExternalStore } from "react";
import {
  applyPalette,
  COLOR_PALETTES,
  DEFAULT_PALETTE,
  type PaletteId,
  readStoredPalette,
  subscribePalette,
} from "@/config/palettes";
import styles from "./theme-palette-setting.module.css";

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
          gray surfaces from Light and Dark mode.
        </p>
        <div className={styles.grid}>
          {COLOR_PALETTES.map((palette) => {
            const active = selected === palette.id;
            return (
              <label
                key={palette.id}
                className={styles.card}
                data-active={active}
              >
                <input
                  type="radio"
                  name="color-palette"
                  value={palette.id}
                  checked={active}
                  onChange={() => applyPalette(palette.id, true)}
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
          })}
        </div>
      </fieldset>
    </section>
  );
}
