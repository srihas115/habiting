import {
  IconAlertTriangle,
  IconBell,
  IconCircleCheck,
  IconDatabaseExport,
  IconEyeOff,
  IconHistory,
  IconKeyboard,
  IconLock,
  IconPalette,
  IconShieldCheck,
  IconSun,
  IconTargetArrow,
  IconTrash,
  IconUser,
} from "@tabler/icons-react";
import type { ComponentType } from "react";
import type { Setting } from "./universal-search";

export type SettingsCategoryId =
  | "account"
  | "appearance"
  | "themes"
  | "habits"
  | "quit"
  | "yearly"
  | "notifications"
  | "shortcuts"
  | "security"
  | "hidden"
  | "deleted"
  | "backups"
  | "changelog"
  | "danger";

export type SettingsCategory = {
  id: SettingsCategoryId;
  label: string;
  description: string;
  Icon: ComponentType<{ size?: number; stroke?: number; className?: string }>;
  settings: readonly Setting[];
  danger?: boolean;
};

export type SettingsGroup = {
  id: string;
  label: string;
  items: readonly SettingsCategory[];
};

export const SETTINGS_GROUPS: readonly SettingsGroup[] = [
  {
    id: "account",
    label: "Account",
    items: [
      {
        id: "account",
        label: "Account",
        description: "Review your account details and timezone.",
        Icon: IconUser,
        settings: ["account", "timezone"],
      },
    ],
  },
  {
    id: "app",
    label: "App",
    items: [
      {
        id: "appearance",
        label: "Appearance",
        description: "Choose how habiting looks on this device.",
        Icon: IconSun,
        settings: ["appearance"],
      },
      {
        id: "themes",
        label: "Themes",
        description:
          "Pick a color palette for accents and progress while keeping neutral gray surfaces.",
        Icon: IconPalette,
        settings: ["themes"],
      },
      {
        id: "habits",
        label: "Habits",
        description: "Control how daily habits are ordered and deleted.",
        Icon: IconCircleCheck,
        settings: ["habits", "deletion"],
      },
      {
        id: "quit",
        label: "Quit",
        description: "Configure confirmation prompts for quit streaks.",
        Icon: IconShieldCheck,
        settings: ["quit"],
      },
      {
        id: "yearly",
        label: "Yearly",
        description: "Show or hide the Yearly goals tab in navigation.",
        Icon: IconTargetArrow,
        settings: ["yearly"],
      },
      {
        id: "notifications",
        label: "Notifications",
        description: "Opt in to habit and check-in reminder times.",
        Icon: IconBell,
        settings: ["notifications"],
      },
      {
        id: "shortcuts",
        label: "Keyboard shortcuts",
        description: "Navigate faster with keyboard commands.",
        Icon: IconKeyboard,
        settings: ["shortcuts"],
      },
    ],
  },
  {
    id: "privacy",
    label: "Privacy & Security",
    items: [
      {
        id: "security",
        label: "PIN & lock",
        description: "Protect your app and hidden items with 4-digit PINs.",
        Icon: IconLock,
        settings: ["appPin", "hiddenPin"],
      },
      {
        id: "hidden",
        label: "Hidden items",
        description:
          "View, log, or manage habits and quits kept out of your lists.",
        Icon: IconEyeOff,
        settings: ["hidden"],
      },
    ],
  },
  {
    id: "data",
    label: "Data & Updates",
    items: [
      {
        id: "deleted",
        label: "Deleted items",
        description: "Restore recently deleted habits and quits.",
        Icon: IconTrash,
        settings: ["deleted", "deletedQuits"],
      },
      {
        id: "backups",
        label: "Backup & restore",
        description: "Export or restore your tracking history as JSON.",
        Icon: IconDatabaseExport,
        settings: ["backups"],
      },
      {
        id: "changelog",
        label: "Changelog",
        description: "Recent updates synced from GitHub.",
        Icon: IconHistory,
        settings: ["changelog"],
      },
    ],
  },
  {
    id: "danger",
    label: "Danger zone",
    items: [
      {
        id: "danger",
        label: "Danger zone",
        description: "Sign out or permanently delete all habits.",
        Icon: IconAlertTriangle,
        settings: ["danger"],
        danger: true,
      },
    ],
  },
];

export const ALL_SETTINGS_CATEGORIES: readonly SettingsCategory[] =
  SETTINGS_GROUPS.flatMap((group) => group.items);

export function getSettingsCategory(id: SettingsCategoryId): SettingsCategory {
  return (
    ALL_SETTINGS_CATEGORIES.find((cat) => cat.id === id) ??
    ALL_SETTINGS_CATEGORIES[0]
  );
}

export function categoryForSetting(setting: Setting): SettingsCategoryId {
  for (const cat of ALL_SETTINGS_CATEGORIES) {
    if (cat.settings.includes(setting)) return cat.id;
  }
  return "account";
}
