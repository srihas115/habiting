import { readPublicEnvironment } from "./env";
const env = readPublicEnvironment({
  NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
});
export const brand = {
  name: env.NEXT_PUBLIC_APP_NAME,
  byline: "by srihas",
  tagline: "Small steps. Lasting habits.",
  byline: "by srihas",
  description:
    "Make progress visible. Make progress rewarding. Make perfection optional.",
};
