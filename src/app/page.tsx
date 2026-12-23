import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { LandingPage } from "@/components/landing-page";
import { CloudTracker } from "@/features/local-tracker/tracker";
import { currentSession } from "@/server/auth/session";

export const metadata: Metadata = {
  title: "habiting",
  description: "Track daily habits, log quits, and view your monthly progress.",
};

export const dynamic = "force-dynamic";

export default async function RootPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { config, session } = await currentSession();
  if (config && session) {
    if ((await headers()).get("host") !== new URL(config.origin).host) {
      redirect(`${config.origin}/`);
    }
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
  return <LandingPage />;
}
