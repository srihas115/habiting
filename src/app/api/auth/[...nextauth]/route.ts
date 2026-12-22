import NextAuth from "next-auth";
import { NextResponse, type NextRequest } from "next/server";
import { readAuthConfiguration } from "@/config/auth";
import { authOptions } from "@/server/auth/options";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ nextauth: string[] }> };

async function handler(request: NextRequest, context: Context) {
  const config = readAuthConfiguration(process.env);
  if (!config)
    return NextResponse.json(
      { error: "Google sign-in is not configured yet." },
      { status: 503, headers: { "Cache-Control": "private, no-store" } },
    );
  return NextAuth(request, context, authOptions(config));
}

export { handler as GET, handler as POST };
