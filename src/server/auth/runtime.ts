import "server-only";
import { readAuthConfiguration } from "@/config/auth";
import { createProvider } from "./provider";
import { authHandlers } from "./handlers";

export function configuredAuth() {
  const config = readAuthConfiguration(process.env);
  return authHandlers({
    config,
    provider: () => createProvider(config!.projectId),
  });
}
