import { X509Certificate } from "node:crypto";
import { describe, expect, it } from "vitest";
import { databaseTls, SUPABASE_ROOT_2021_CA } from "./tls";

describe("database TLS", () => {
  it("pins the genuine Supabase Root 2021 CA", () => {
    const cert = new X509Certificate(SUPABASE_ROOT_2021_CA);
    expect(cert.fingerprint256).toBe(
      "80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA",
    );
    expect(cert.ca).toBe(true);
    expect(cert.subject).toContain("CN=Supabase Root 2021 CA");
    expect(new Date(cert.validTo).getTime()).toBeGreaterThan(Date.now());
  });

  it("trusts only the Supabase root for Supabase hosts, always verifying", () => {
    for (const host of [
      "aws-0-us-east-1.pooler.supabase.com",
      "aws-1-us-east-1.pooler.supabase.com",
      "db.bnyycjseuckmczeepyus.supabase.co",
    ])
      expect(databaseTls(host)).toEqual({
        rejectUnauthorized: true,
        ca: [SUPABASE_ROOT_2021_CA],
      });
  });

  it("uses default public CAs elsewhere and never disables verification", () => {
    for (const host of [
      "db.example.com",
      "supabase.com.evil.example",
      "notsupabase.com",
      "127.0.0.1",
    ])
      expect(databaseTls(host)).toEqual({ rejectUnauthorized: true });
  });
});
