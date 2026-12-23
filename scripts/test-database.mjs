// Uses installed PostgreSQL only. Never accepts a URL, password or remote target.
import { spawn, spawnSync } from "node:child_process";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const env = { ...process.env };
// Ignore ambient database connection settings and client startup configuration.
for (const key of Object.keys(env)) {
  if (key.startsWith("PG")) delete env[key];
}
env.PSQLRC = "/dev/null";

const config = spawnSync("pg_config", ["--bindir"], { env, encoding: "utf8" });
if (config.status !== 0) {
  console.error(
    "Missing installed PostgreSQL tools (pg_config, initdb, pg_ctl, psql). Nothing downloaded.",
  );
  process.exit(1);
}
const bin = config.stdout.trim();
const directory = await mkdtemp(join(tmpdir(), "habiting-db-"));
const data = join(directory, "data");
const psqlArgs = [
  "-X",
  "-q",
  "-v",
  "ON_ERROR_STOP=1",
  "-h",
  directory,
  "-p",
  "55439",
  "-U",
  "postgres",
  "-d",
  "postgres",
];

function run(program, args) {
  return new Promise((accept, reject) => {
    const child = spawn(join(bin, program), args, { env, cwd: root });
    let output = "";
    child.stdout.on("data", (chunk) => (output += chunk));
    child.stderr.on("data", (chunk) => (output += chunk));
    child.on("error", reject);
    child.on("close", (code) =>
      code === 0
        ? accept(output)
        : reject(new Error(`${program} failed (${code}):\n${output}`)),
    );
  });
}

let startAttempted = false;
try {
  await run("initdb", [
    "-D",
    data,
    "-U",
    "postgres",
    "-A",
    "trust",
    "--no-locale",
    "--encoding=UTF8",
  ]);
  // Unix socket only, in an OS-private temp directory; never listens on TCP.
  startAttempted = true;
  await run("pg_ctl", [
    "-D",
    data,
    "-l",
    join(directory, "postgres.log"),
    "-o",
    `-k ${directory} -h '' -p 55439`,
    "-w",
    "start",
  ]);
  await run("psql", [...psqlArgs, "-1", "-f", "supabase/tests/bootstrap.sql"]);
  const migrations = (await readdir(join(root, "supabase/migrations")))
    .filter((file) => file.endsWith(".sql"))
    .sort();
  for (const migration of migrations) {
    await run("psql", [
      ...psqlArgs,
      "-1",
      "-f",
      `supabase/migrations/${migration}`,
    ]);
    console.log(`Applied locally: ${migration}`);
  }
  const output = await run("psql", [
    ...psqlArgs,
    "-f",
    "supabase/tests/schema.test.sql",
  ]);
  const assertions = (output.match(/NOTICE:\s+ok:/g) ?? []).length;
  if (assertions === 0) {
    throw new Error("Database suite produced no assertions.");
  }
  console.log(
    `Database tests passed: ${assertions} assertions (disposable local PostgreSQL).`,
  );
  await new Promise((accept, reject) => {
    const child = spawn(
      process.execPath,
      [
        "node_modules/vitest/vitest.mjs",
        "run",
        "--config",
        "tests/vitest.db.config.ts",
      ],
      {
        cwd: root,
        env: { ...env, HABITING_TEST_DATABASE_SOCKET: directory },
        stdio: "inherit",
      },
    );
    child.on("error", reject);
    child.on("close", (code) =>
      code === 0
        ? accept()
        : reject(new Error(`Cloud PostgreSQL tests failed (${code})`)),
    );
  });
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  let stopped = !startAttempted;
  if (startAttempted) {
    try {
      await run("pg_ctl", ["-D", data, "-m", "immediate", "-w", "stop"]);
      stopped = true;
    } catch {
      console.error(
        `Could not confirm database shutdown; retained ${directory}`,
      );
      process.exitCode = 1;
    }
  }
  if (stopped) await rm(directory, { recursive: true, force: true });
}
