import { z } from "zod";

const serverSchema = z
  .object({
    APP_ENV: z.enum(["local", "staging", "production"]).default("local"),
    APP_ORIGIN: z
      .url()
      .refine((value) => {
        if (!URL.canParse(value)) return false;
        const url = new URL(value);
        return (
          ["http:", "https:"].includes(url.protocol) &&
          !url.username &&
          !url.password &&
          url.pathname === "/" &&
          !url.search &&
          !url.hash
        );
      }, "Use an HTTP(S) origin without credentials, paths or query strings")
      .default("http://localhost:3000"),
  })
  .superRefine((env, ctx) => {
    if (env.APP_ENV !== "local" && !env.APP_ORIGIN.startsWith("https://")) {
      ctx.addIssue({
        code: "custom",
        path: ["APP_ORIGIN"],
        message: "Hosted environments require HTTPS",
      });
    }
  });
const publicSchema = z.object({
  NEXT_PUBLIC_APP_NAME: z.string().trim().min(1).max(40).default("habiting"),
});

function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    const fields = [
      ...new Set(result.error.issues.map((issue) => issue.path.join("."))),
    ];
    // Deliberately report field names only; never echo environment values.
    throw new Error(`Invalid environment configuration: ${fields.join(", ")}`);
  }
  return result.data;
}
export function readServerEnvironment(
  input: Record<string, string | undefined>,
) {
  // Preview deployments have an immutable HTTPS hostname supplied by Vercel.
  // Explicit origins still take precedence; production never uses this fallback.
  const previewHost = input.VERCEL_URL;
  const usePreviewOrigin =
    input.APP_ORIGIN === undefined &&
    input.APP_ENV === "staging" &&
    input.VERCEL === "1" &&
    input.VERCEL_ENV === "preview" &&
    previewHost !== undefined &&
    /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.vercel\.app$/i.test(previewHost);

  return parse(serverSchema, {
    APP_ENV: input.APP_ENV,
    APP_ORIGIN: usePreviewOrigin ? `https://${previewHost}` : input.APP_ORIGIN,
  });
}
export function readPublicEnvironment(input: {
  NEXT_PUBLIC_APP_NAME?: string;
}) {
  return parse(publicSchema, input);
}
