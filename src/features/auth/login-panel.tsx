"use client";
import dynamic from "next/dynamic";
const ManagedLogin = dynamic(() => import("./managed-login"), {
  ssr: false,
  loading: () => <p role="status">Opening secure sign-in…</p>,
});
export function LoginPanel(props: { projectId: string; flowId: string }) {
  return <ManagedLogin {...props} />;
}
