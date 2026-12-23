import type { BrowserContext } from "@playwright/test";
import { encode } from "next-auth/jwt";
import { randomUUID } from "node:crypto";
import { testAuth } from "./auth";
import {
  applyCommand,
  emptyTracker,
  type TrackerData,
} from "../../src/features/local-tracker/model";
import type { CloudMutation } from "../../src/features/cloud-tracker/contracts";
export async function signedIn(
  context: BrowserContext,
  subject = "synthetic-owner-A",
) {
  const value = await encode({
    secret: testAuth.NEXTAUTH_SECRET,
    token: {
      sub: subject,
      provider: "google",
      name: "Synthetic user",
      email: "synthetic@example.test",
    },
  });
  await context.addCookies([
    { name: "next-auth.session-token", value, url: testAuth.NEXTAUTH_URL },
  ]);
}
/** Matches `/api/tracker` with or without the live-sync `?known=` query. */
export const TRACKER_ROUTE = /\/api\/tracker(\?.*)?$/;
/** Browser transport fixture only; SQL behavior is tested against real PostgreSQL separately. */
export function cloudFixture() {
  let data: TrackerData | null = null;
  let revision = 0;
  let loseNextResponse = false;
  let fullReads = 0;
  let unchangedReads = 0;
  const seen = new Set<string>();
  const accountId = randomUUID();
  return {
    loseResponse() {
      loseNextResponse = true;
    },
    state: () => data,
    /** Simulate an existing account (or another device's write) on the server. */
    seed(value: TrackerData) {
      data = value;
      revision++;
    },
    /** GET responses that carried the whole document vs. revision-only replies. */
    reads: () => ({ full: fullReads, unchanged: unchangedReads }),
    async attach(context: BrowserContext) {
      await signedIn(context);
      await context.route(TRACKER_ROUTE, async (route) => {
        const request = route.request();
        const hasSession = (await context.cookies()).some(
          (cookie) => cookie.name === "next-auth.session-token",
        );
        if (!hasSession)
          return route.fulfill({
            status: 401,
            json: { error: "Sign in to open your habits." },
          });
        const now = new Date(await request.frame().evaluate(() => Date.now()));
        if (request.method() === "POST") {
          const mutation = request.postDataJSON() as CloudMutation;
          if (!seen.has(mutation.requestId)) {
            if (mutation.type === "initialize")
              data = emptyTracker(mutation.timeZone);
            else if (mutation.type === "import") data = mutation.data;
            else
              data = applyCommand(data!, mutation.command, {
                now,
                id: randomUUID,
              });
            revision++;
            seen.add(mutation.requestId);
          }
          if (loseNextResponse) {
            loseNextResponse = false;
            return route.abort("connectionfailed");
          }
        }
        const known = new URL(request.url()).searchParams.get("known");
        if (request.method() === "GET" && known === String(revision)) {
          unchangedReads++;
          return route.fulfill({
            json: {
              accountId,
              revision,
              data: null,
              unchanged: true,
              serverTime: now.toISOString(),
            },
          });
        }
        if (request.method() === "GET") fullReads++;
        return route.fulfill({
          json: { accountId, revision, data, serverTime: now.toISOString() },
        });
      });
    },
  };
}
