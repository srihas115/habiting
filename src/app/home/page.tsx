import type { Metadata } from "next";
import { LandingPage } from "@/components/landing-page";
import { currentSession } from "@/server/auth/session";

export const metadata: Metadata = {
  title: "Home · habiting",
  description: "Track daily habits, log quits, and view your monthly progress.",
};

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { session } = await currentSession();
  return <LandingPage signedIn={Boolean(session)} />;
}
