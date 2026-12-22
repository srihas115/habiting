import type { Metadata } from "next";
import { LocalTracker } from "@/features/local-tracker/tracker";

export const metadata: Metadata = {
  title: "Your habits · habiting",
  description:
    "Track today's habits in this browser, with proportional progress and a portable backup.",
};

export default function HabitsPage() {
  return <LocalTracker />;
}
