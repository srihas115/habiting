import { z } from "zod";

const schema = z.object({
  DESCOPE_PROJECT_ID: z.string().regex(/^P[A-Za-z0-9]{10,80}$/),
  DESCOPE_FLOW_ID: z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,99}$/),
  AUTH_ORIGIN: z.url().refine((value) => {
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
});

export type AuthConfiguration = {
  projectId: string;
  flowId: string;
  origin: string;
  secure: boolean;
};

export function readAuthConfiguration(
  env: Record<string, string | undefined>,
): AuthConfiguration | null {
  if (!env.DESCOPE_PROJECT_ID && !env.DESCOPE_FLOW_ID && !env.AUTH_ORIGIN)
    return null;
  const parsed = schema.safeParse(env);
  if (!parsed.success) {
    const fields = [
      ...new Set(parsed.error.issues.map((issue) => issue.path.join("."))),
    ];
    throw new Error(
      `Invalid authentication configuration: ${fields.join(", ")}`,
    );
  }
  const origin = new URL(parsed.data.AUTH_ORIGIN).origin;
  if (env.APP_ENV && env.APP_ENV !== "local" && !origin.startsWith("https:")) {
    throw new Error("Invalid authentication configuration: AUTH_ORIGIN");
  }
  return {
    projectId: parsed.data.DESCOPE_PROJECT_ID,
    flowId: parsed.data.DESCOPE_FLOW_ID,
    origin,
    secure: origin.startsWith("https:"),
  };
}
