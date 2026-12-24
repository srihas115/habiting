import type { NextRequest } from "next/server";
import {
  identityCacheKey,
  type CloudIdentity,
} from "../../../../server/auth/identity";
import {
  extractBearerToken,
  verifyMobileToken,
} from "../../../../server/auth/mobile-token";
import { cloudRepository } from "../../../../server/cloud/repository";
import {
  CloudError,
  mutationSchema,
} from "../../../../features/cloud-tracker/contracts";
import { BACKUP_LIMIT } from "../../../../features/local-tracker/model";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const headers = {
  "Cache-Control": "private, no-store, max-age=0",
  Vary: "Authorization",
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

function authenticateBearer(
  request: NextRequest,
  unauthorizedMessage: string,
): CloudIdentity {
  const bearer = extractBearerToken(request.headers.get("authorization"));
  if (!bearer) {
    throw new CloudError(401, unauthorizedMessage);
  }
  const payload = verifyMobileToken(bearer);
  if (!payload) {
    throw new CloudError(401, unauthorizedMessage);
  }
  return { issuer: payload.iss, subject: payload.sub };
}

async function readJsonBody(request: NextRequest) {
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

export async function GET(request: NextRequest) {
  try {
    const identity = authenticateBearer(
      request,
      "Sign in with Google to open your habits.",
    );
    const localOwnerKey = identityCacheKey(identity);
    return Response.json(
      {
        ...(await cloudRepository().read(identity)),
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
    const identity = authenticateBearer(
      request,
      "Sign in with Google to change your habits.",
    );
    if (
      request.headers.get("content-type")?.split(";")[0].trim() !==
      "application/json"
    ) {
      throw new CloudError(415, "Send changes as JSON.");
    }
    const parsed = mutationSchema.safeParse(await readJsonBody(request));
    if (!parsed.success) {
      throw new CloudError(
        400,
        "The change is invalid. Refresh your habits and try again.",
      );
    }
    if (!process.env.HABITING_DATABASE_URL) {
      throw new CloudError(
        503,
        "Cloud storage is not connected. Local changes stay on this device.",
      );
    }
    return Response.json(
      await cloudRepository().mutate(identity, parsed.data),
      { headers },
    );
  } catch (error) {
    return failure(error);
  }
}
