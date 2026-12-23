import { describe, expect, it } from "vitest";
import { emojiGroups } from "./emoji-data";
import { tablerIcons } from "./icons";
import { iconKeywords, keywords } from "./keywords";
import {
  IMAGE_ICON_LIMIT,
  iconNames,
  isHabitIcon,
  isImageIcon,
  isSingleEmoji,
} from "./values";

describe("habit icon values", () => {
  it("accepts every emoji the picker offers", () => {
    const all = emojiGroups.flatMap(([, lines]) =>
      lines.split("\n").map((line) => line.slice(0, line.indexOf(" "))),
    );
    expect(all.length).toBeGreaterThan(1500);
    expect(all.filter((value) => !isHabitIcon(value))).toEqual([]);
  });

  it("has a Tabler component for every curated icon name, and no extras", () => {
    expect(new Set(Object.keys(tablerIcons))).toEqual(iconNames);
    for (const name of iconNames)
      expect(isHabitIcon(`icon:${name}`), name).toBe(true);
  });

  it("rejects unknown icons, non-emoji text and unsafe or oversized images", () => {
    for (const bad of [
      "",
      "a",
      "📚📚",
      "icon:",
      "icon:not-a-real-icon",
      "icon:../../x",
      "data:image/svg+xml;base64,PHN2Zz4=",
      "data:text/html;base64,PGI+",
      "data:image/png;base64,abc def",
      "javascript:alert(1)",
      "https://example.com/icon.png",
      `data:image/png;base64,${"A".repeat(IMAGE_ICON_LIMIT)}`,
    ])
      expect(isHabitIcon(bad), bad.slice(0, 40)).toBe(false);
  });

  it("accepts small PNG, JPEG and WebP data URLs", () => {
    for (const type of ["png", "jpeg", "webp"])
      expect(isImageIcon(`data:image/${type};base64,iVBORw0KGgo=`)).toBe(true);
    expect(isSingleEmoji("🧘🏽")).toBe(true);
  });

  it("only adds search words to emoji and icons the picker really offers", () => {
    const offered = new Set(
      emojiGroups.flatMap(([, lines]) =>
        lines.split("\n").map((line) => line.slice(0, line.indexOf(" "))),
      ),
    );
    expect(
      Object.keys(keywords).filter((value) => !offered.has(value)),
    ).toEqual([]);
    expect(
      Object.keys(iconKeywords).filter((name) => !iconNames.has(name)),
    ).toEqual([]);
  });
});
