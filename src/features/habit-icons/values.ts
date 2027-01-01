import { restaurantIcons } from "./restaurants";
import { gymIcons } from "./gyms";

/**
 * A habit icon is stored as one string, in one of three forms:
 * - an emoji ("📚"),
 * - a curated icon ("icon:book" or "icon:brand-kfc"),
 * - a small uploaded image as a data URL ("data:image/webp;base64,…").
 * These checks are pure so the server, backups and the browser share them.
 */

/** Curated icons offered in the shared habit/quit picker, by group. */
export const iconGroups = [
  [
    "People",
    "mood-smile mood-happy mood-heart mood-sad mouth zipper-mouth nose nose-side user users baby-carriage pray om peace",
  ],
  [
    "Health",
    "heartbeat heart brain pill vaccine dental toothbrush nail-biting back-of-hand eye ear lungs bed zzz bath droplet stretching yoga smoking-no",
  ],
  [
    "Food",
    "glass-full cup coffee apple carrot salad meat fish egg bread cookie candy candy-off cake ice-cream pizza bottle beer glass-off milkshake salt chef-hat tools-kitchen-2",
  ],
  ["Restaurants", `building-store ${Object.keys(restaurantIcons).join(" ")}`],
  ["Gyms", Object.keys(gymIcons).join(" ")],
  [
    "Activities",
    "run walk swimming bike barbell ball-basketball ball-football ball-tennis trophy medal target music guitar-pick microphone headphones palette brush camera photo movie device-gamepad-2 device-tv tent campfire",
  ],
  [
    "Nature",
    "leaf plant plant-2 seedling tree trees flower sun moon cloud cloud-rain snowflake flame mountain wave-sine paw dog cat feather planet",
  ],
  [
    "Learning & work",
    "book book-2 notebook pencil writing school certificate language duolingo duolingo-logo opal-logo bulb code terminal-2 device-laptop device-mobile device-mobile-off briefcase mail messages phone brand-instagram brand-linkedin brand-tiktok",
  ],
  [
    "Home & places",
    "home sofa wash tools hammer trash recycle building building-church building-mosque candle car bus plane world compass map-pin",
  ],
  ["Money", "coin cash pig-money wallet shopping-cart gift"],
  [
    "Time & symbols",
    "clock alarm calendar calendar-check hourglass repeat infinity check circle-check checklist flag star sparkles bolt rocket shield trending-up chart-line anchor ban",
  ],
] as const;

export const iconNames: ReadonlySet<string> = new Set(
  iconGroups.flatMap(([, names]) => names.split(" ")),
);

export const ICON_PREFIX = "icon:";
/** Uploaded icons are resized in the browser; this caps one at about 12 KB. */
export const IMAGE_ICON_LIMIT = 16_000;
const imageIcon = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
const pictograph = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20E3/u;

/** True for exactly one emoji as the user sees it (one grapheme), including skin tones, flags and ZWJ sequences. */
export function isSingleEmoji(value: string) {
  if (!value || value.length > 32 || !pictograph.test(value)) return false;
  const graphemes = [
    ...new Intl.Segmenter("en", { granularity: "grapheme" }).segment(value),
  ];
  return graphemes.length === 1;
}

export function isImageIcon(value: string) {
  return value.length <= IMAGE_ICON_LIMIT && imageIcon.test(value);
}

export function isHabitIcon(value: string) {
  if (value.startsWith(ICON_PREFIX))
    return iconNames.has(value.slice(ICON_PREFIX.length));
  if (value.startsWith("data:")) return isImageIcon(value);
  return isSingleEmoji(value);
}
