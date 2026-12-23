import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { CloudTracker } from "@/features/local-tracker/tracker";
import { currentSession } from "@/server/auth/session";

export const metadata: Metadata = {
  title: "Your habits · habiting",
  description: "Your private habits and daily progress.",
};
export const dynamic = "force-dynamic";
export default async function HabitsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { config, session } = await currentSession();
  if (config && (await headers()).get("host") !== new URL(config.origin).host)
    redirect(`${config.origin}/habits`);
  if (!config || !session) redirect("/login");
  const { tab } = await searchParams;
  return (
    <CloudTracker
      email={session.user?.email ?? "your Google account"}
      initialSection={
        tab === "settings" || tab === "progress" || tab === "quit"
          ? tab
          : "habits"
      }
    />
  );
}
