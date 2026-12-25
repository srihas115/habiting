import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { currentSession } from "@/server/auth/session";

const COOKIE_NAME = "habiting_pin_reset";
const TTL_MS = 10 * 60 * 1000;

const requestSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("send") }),
  z.object({
    action: z.literal("verify"),
    code: z.string().regex(/^\d{6}$/, "Enter the 6-digit verification code."),
  }),
]);

type ResetTokenPayload = {
  email: string;
  codeHash: string;
  exp: number;
};

function hashCode(email: string, code: string, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(`${email.toLowerCase()}:${code}`)
    .digest("hex");
}

function signPayload(payload: ResetTokenPayload, secret: string): string {
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const sig = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

function verifyToken(token: string, secret: string): ResetTokenPayload | null {
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const encoded = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("base64url");
  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }
  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as ResetTokenPayload;
    if (
      typeof parsed.email !== "string" ||
      typeof parsed.codeHash !== "string" ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const { config, session } = await currentSession();
  const email = session?.user?.email;
  if (!config || !email) {
    return NextResponse.json(
      { ok: false, error: "Sign in with Google to reset your PIN." },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request." },
      { status: 400 },
    );
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid request.",
      },
      { status: 400 },
    );
  }

  if (parsed.data.action === "send") {
    const resendKey = process.env.RESEND_API_KEY?.trim();
    if (!resendKey) {
      return NextResponse.json(
        {
          ok: false,
          configured: false,
          error:
            "Email delivery is not configured yet. Add RESEND_API_KEY in your environment variables to send verification codes.",
        },
        { status: 503 },
      );
    }

    const code = crypto.randomInt(100000, 1000000).toString();
    const payload: ResetTokenPayload = {
      email: email.toLowerCase(),
      codeHash: hashCode(email, code, config.secret),
      exp: Date.now() + TTL_MS,
    };
    const token = signPayload(payload, config.secret);
    const fromAddress =
      process.env.EMAIL_FROM?.trim() || "habiting <onboarding@resend.dev>";

    const emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddress,
        to: [email],
        subject: "Your habiting PIN reset code",
        text: `Your habiting PIN reset verification code is: ${code}\n\nThis code expires in 10 minutes. If you didn't request this, you can safely ignore this email.`,
      }),
    });

    if (!emailResponse.ok) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Could not send verification email. Check your Resend configuration.",
        },
        { status: 502 },
      );
    }

    const cookieStore = await cookies();
    cookieStore.set(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: TTL_MS / 1000,
    });

    return NextResponse.json({ ok: true, email });
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.json(
      { ok: false, error: "Request a new verification code first." },
      { status: 400 },
    );
  }

  const payload = verifyToken(token, config.secret);
  if (!payload || payload.email !== email.toLowerCase()) {
    return NextResponse.json(
      { ok: false, error: "Verification code expired. Request a new one." },
      { status: 400 },
    );
  }

  const submittedHash = hashCode(email, parsed.data.code, config.secret);
  const a = Buffer.from(submittedHash, "hex");
  const b = Buffer.from(payload.codeHash, "hex");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return NextResponse.json(
      { ok: false, error: "Incorrect verification code." },
      { status: 400 },
    );
  }

  cookieStore.delete(COOKIE_NAME);
  return NextResponse.json({ ok: true, verified: true });
}
