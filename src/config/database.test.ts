import { describe, expect, it } from "vitest";
import { readDatabaseConfiguration } from "./database";
describe("cloud database configuration", () => {
  it("stays disabled until a restricted database login is configured", () => {
    expect(readDatabaseConfiguration({})).toBeNull();
    expect(
      readDatabaseConfiguration({
        HABITING_DATABASE_URL:
          "postgresql://habiting_runtime.project:synthetic@pool.example:6543/postgres?sslmode=require",
      })?.connectionString,
    ).not.toContain("sslmode");
  });
  it("rejects privileged users, insecure TLS settings and other URI overrides without echoing values", () => {
    for (const url of [
      "postgresql://postgres:synthetic-secret@db.example/db",
      "postgresql://service_role:synthetic-secret@db.example/db",
      "postgresql://habiting_runtime:synthetic-secret@db.example/db?sslmode=disable",
      "postgresql://habiting_runtime:synthetic-secret@db.example/db?sslcert=somewhere",
      "https://habiting_runtime:synthetic-secret@db.example/db",
    ]) {
      expect(() =>
        readDatabaseConfiguration({ HABITING_DATABASE_URL: url }),
      ).toThrow(/^Invalid environment configuration: HABITING_DATABASE_URL$/);
    }
  });
});
