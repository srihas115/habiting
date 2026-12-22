import { configuredAuth } from "@/server/auth/runtime";
import type { NextRequest } from "next/server";
export const runtime = "nodejs";
export async function GET(request: NextRequest) {
  return configuredAuth().session(request);
}
