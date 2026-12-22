import type { NextConfig } from "next";
import { readServerEnvironment } from "./src/config/env";
import { readAuthConfiguration } from "./src/config/auth";

readServerEnvironment(process.env);
readAuthConfiguration(process.env);

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};
export default nextConfig;
