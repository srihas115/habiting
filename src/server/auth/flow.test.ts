import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

type Task = {
  action?: string;
  type: string;
  arguments?: Record<string, unknown>;
  next?: { rules?: { taskId: string }[] };
};
const flow = JSON.parse(
  readFileSync(
    new URL(
      "../../../config/descope/habiting-password-email.flow.json",
      import.meta.url,
    ),
    "utf8",
  ),
) as {
  flowId: string;
  contents: { startTask: string; tasks: Record<string, Task> };
};

describe("version-controlled managed two-step flow", () => {
  it("has no Google, passwordless or already-verified bypass", () => {
    expect(flow.flowId).toBe("habiting-password-email");
    const actions = Object.values(flow.contents.tasks).map(
      (task) => task.action ?? "",
    );
    expect(
      actions.some((action) =>
        /oauth|magic-link|webauthn|trusted-device/.test(action),
      ),
    ).toBe(false);
    expect(flow.contents.tasks["24"]).toBeUndefined();
  });
  it("requires password, a later email-code verification and the trusted claim on every success path", () => {
    const seen = new Set<string>();
    let successes = 0;
    function visit(
      id: string,
      password: boolean,
      email: boolean,
      policy: boolean,
    ) {
      const key = `${id}:${password}:${email}:${policy}`;
      if (seen.has(key)) return;
      seen.add(key);
      const task = flow.contents.tasks[id];
      expect(task, `missing task ${id}`).toBeDefined();
      if (
        [
          "password-sign-in-v2",
          "password-sign-up",
          "password-replace-v3",
        ].includes(task.action ?? "")
      ) {
        password = true;
        email = false;
        policy = false;
      }
      if (task.action === "verify-code-otp-email" && password) email = true;
      if (task.action === "custom-claims") {
        expect(password && email).toBe(true);
        expect(task.arguments?.customClaims).toEqual({
          type: "inline",
          value: [
            {
              key: "habiting_auth_policy",
              type: "string",
              value: "password-email-code-v1",
            },
          ],
        });
        policy = true;
      }
      if (task.action === "logged-in") {
        successes++;
        expect(password && email && policy).toBe(true);
      }
      for (const rule of task.next?.rules ?? [])
        visit(rule.taskId, password, email, policy);
    }
    visit(flow.contents.startTask, false, false, false);
    expect(successes).toBeGreaterThan(0);
  });
  it("requires a fresh login after recovery and does not merge accounts by an email string", () => {
    expect(flow.contents.tasks["15"].next?.rules?.[0].taskId).toBe("1");
    expect(flow.contents.tasks["8"].arguments?.onMergeUseExisting).toEqual({
      type: "inline",
      value: "false",
    });
  });
});
