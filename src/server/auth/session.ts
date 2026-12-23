import "server-only";
import { getServerSession } from "next-auth";
import { readAuthConfiguration } from "@/config/auth";
import { authOptions } from "./options";

/** Server-side session read; null when unconfigured or signed out. */
export async function currentSession() {
  const config = readAuthConfiguration(process.env);
  if (!config) return { config: null, session: null };
  return { config, session: await getServerSession(authOptions(config)) };
}
