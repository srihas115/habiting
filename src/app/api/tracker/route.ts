import type { NextRequest } from "next/server";
import { readAuthConfiguration } from "../../../config/auth";
import {
  requestIdentity,
  identityCacheKey,
} from "../../../server/auth/identity";
import { cloudRepository } from "../../../server/cloud/repository";
import {
  CloudError,
  mutationSchema,
} from "../../../features/cloud-tracker/contracts";
import { BACKUP_LIMIT } from "../../../features/local-tracker/model";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const headers = {
  "Cache-Control": "private, no-store, max-age=0",
  Vary: "Cookie",
  "X-Content-Type-Options": "nosniff",
};
function failure(error: unknown) {
  return Response.json(
    {
      error:
        error instanceof CloudError
          ? error.message
          : "Your habits could not be saved or refreshed. Please try again.",
    },
    { status: error instanceof CloudError ? error.status : 503, headers },
  );
}
async function body(request: NextRequest) {
  const reader = request.body?.getReader();
  if (!reader) throw new CloudError(400, "Choose a valid change.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > BACKUP_LIMIT + 4096) {
        await reader.cancel();
        throw new CloudError(
          413,
          "The request exceeds the 2 MB tracker limit.",
        );
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new CloudError(400, "Choose a valid change.");
  }
}
/** Optional `?known=<revision>` lets live-sync polls skip unchanged documents. */
function knownRevision(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get("known");
  if (raw === null || !/^(0|[1-9][0-9]{0,9})$/.test(raw)) return null;
  const value = Number(raw);
  return value <= 2147483647 ? value : null;
}
export async function GET(request: NextRequest) {
  try {
    const identity = await requestIdentity(request);
    if (!identity)
      throw new CloudError(401, "Sign in with Google to open your habits.");
    const localOwnerKey = identityCacheKey(identity);
    if (!process.env.HABITING_DATABASE_URL)
      return Response.json(
        {
          mode: "local",
          accountId: `local:${localOwnerKey}`,
          localOwnerKey,
          data: null,
          revision: 0,
          serverTime: new Date().toISOString(),
        },
        { headers },
      );
    const known = knownRevision(request);
    const repository = cloudRepository();
    return Response.json(
      {
        ...(known === null
          ? await repository.read(identity)
          : await repository.readIfChanged(identity, known)),
        mode: "cloud",
        localOwnerKey,
      },
      { headers },
    );
  } catch (error) {
    return failure(error);
  }
}
export async function POST(request: NextRequest) {
  try {
    const identity = await requestIdentity(request);
    if (!identity)
      throw new CloudError(401, "Sign in with Google to change your habits.");
    const config = readAuthConfiguration(process.env)!;
    if (
      request.headers.get("origin") !== config.origin ||
      request.headers.get("sec-fetch-site") === "cross-site"
    )
      throw new CloudError(
        403,
        "Open your habits on their signed-in website before making changes.",
      );
    if (
      request.headers.get("content-type")?.split(";")[0].trim() !==
      "application/json"
    )
      throw new CloudError(415, "Send changes as JSON.");
    const parsed = mutationSchema.safeParse(await body(request));
    if (!parsed.success)
      throw new CloudError(
        400,
        "The change is invalid. Refresh your habits and try again.",
      );
    if (!process.env.HABITING_DATABASE_URL)
      throw new CloudError(
        503,
        "Cloud storage is not connected. Browser-local changes stay on this device.",
      );
    return Response.json(
      await cloudRepository().mutate(identity, parsed.data),
      { headers },
    );
  } catch (error) {
    return failure(error);
  }
}
