import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { encode } from "next-auth/jwt";
import { requestIdentity } from "./identity";
const secret = "synthetic-session-test-secret-long-enough-00000000";
function configure() {
  vi.stubEnv("NEXTAUTH_URL", "http://127.0.0.1:3000");
  vi.stubEnv("NEXTAUTH_SECRET", secret);
  vi.stubEnv(
    "GOOGLE_CLIENT_ID",
    "1234567890-syntheticclientid01.apps.googleusercontent.com",
  );
  vi.stubEnv("GOOGLE_CLIENT_SECRET", "synthetic-client-secret");
}
afterEach(() => vi.unstubAllEnvs());
describe("verified cloud identity", () => {
  it("uses Auth.js cookie validation and opaque Google subject, never email", async () => {
    configure();
    const token = await encode({
      secret,
      token: {
        sub: "google|opaque-123",
        provider: "google",
        email: "synthetic@example.test",
      },
    });
    const request = new NextRequest("http://127.0.0.1:3000/api/tracker", {
      headers: { cookie: `next-auth.session-token=${token}` },
    });
    expect(await requestIdentity(request)).toEqual({
      issuer: "https://accounts.google.com",
      subject: "google|opaque-123",
    });
  });
  it("denies absent, forged, expired and non-Google sessions", async () => {
    configure();
    const expired = await encode({
      secret,
      maxAge: -100,
      token: { sub: "synthetic", provider: "google" },
    });
    const other = await encode({
      secret,
      token: { sub: "synthetic", provider: "other" },
    });
    const incomplete = await encode({
      secret,
      token: { email: "synthetic@example.test", provider: "google" },
    });
    for (const value of ["", "forged", expired, other, incomplete]) {
      expect(
        await requestIdentity(
          new NextRequest("http://127.0.0.1:3000/api/tracker", {
            headers: { cookie: `next-auth.session-token=${value}` },
          }),
        ),
      ).toBeNull();
    }
  });
});
