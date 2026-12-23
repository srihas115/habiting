import { z } from "zod";

/** Google OAuth via Auth.js (next-auth v4). All four values are set together or not at all. */
const schema = z.object({
  NEXTAUTH_URL: z.url().refine((value) => {
    const url = new URL(value);
    return (
      !url.username &&
      !url.password &&
      url.pathname === "/" &&
      !url.search &&
      !url.hash &&
      (url.protocol === "https:" ||
        (url.protocol === "http:" &&
          ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)))
    );
  }),
  // Encrypts the session cookie. Generate with `openssl rand -base64 32`.
  NEXTAUTH_SECRET: z.string().min(32).max(512),
  GOOGLE_CLIENT_ID: z
    .string()
    .regex(/^[0-9]{5,30}-[a-z0-9]{10,64}\.apps\.googleusercontent\.com$/),
  GOOGLE_CLIENT_SECRET: z.string().min(10).max(256),
});

export const AUTH_VARIABLES = [
  "NEXTAUTH_URL",
  "NEXTAUTH_SECRET",
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
] as const;

export type AuthConfiguration = {
  origin: string;
  secret: string;
  googleClientId: string;
  googleClientSecret: string;
  secure: boolean;
};

export function readAuthConfiguration(
  env: Record<string, string | undefined>,
): AuthConfiguration | null {
  if (AUTH_VARIABLES.every((name) => !env[name])) return null;
  const parsed = schema.safeParse(env);
  if (!parsed.success) {
    const fields = [
      ...new Set(parsed.error.issues.map((issue) => issue.path.join("."))),
    ];
    // Field names only: never echo secrets or other values.
    throw new Error(
      `Invalid authentication configuration: ${fields.join(", ")}`,
    );
  }
  const origin = new URL(parsed.data.NEXTAUTH_URL).origin;
  if (env.APP_ENV && env.APP_ENV !== "local" && !origin.startsWith("https:")) {
    throw new Error("Invalid authentication configuration: NEXTAUTH_URL");
  }
  return {
    origin,
    secret: parsed.data.NEXTAUTH_SECRET,
    googleClientId: parsed.data.GOOGLE_CLIENT_ID,
    googleClientSecret: parsed.data.GOOGLE_CLIENT_SECRET,
    secure: origin.startsWith("https:"),
  };
}
