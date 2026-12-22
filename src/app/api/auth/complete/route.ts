import { configuredAuth } from "@/server/auth/runtime";
import type { NextRequest } from "next/server";
export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  return configuredAuth().complete(request);
}
