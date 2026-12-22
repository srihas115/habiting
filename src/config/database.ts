/** Only the dedicated, RLS-enforced application login may serve normal requests. */
export function readDatabaseConfiguration(
  env: Record<string, string | undefined>,
) {
  const raw = env.HABITING_DATABASE_URL;
  if (!raw) return null;
  try {
    const url = new URL(raw);
    const role = decodeURIComponent(url.username).split(".")[0];
    if (
      !["postgres:", "postgresql:"].includes(url.protocol) ||
      role !== "habiting_runtime" ||
      !url.password ||
      !url.hostname
    )
      throw new Error();
    // TLS must verify certificates. Never allow URI options to override pg's SSL settings.
    if ([...url.searchParams.keys()].some((key) => !["sslmode"].includes(key)))
      throw new Error();
    const mode = url.searchParams.get("sslmode");
    if (mode && !["require", "verify-full"].includes(mode)) throw new Error();
    url.search = "";
    return { connectionString: url.toString() };
  } catch {
    throw new Error("Invalid environment configuration: HABITING_DATABASE_URL");
  }
}
