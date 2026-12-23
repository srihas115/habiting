import { redirect } from "next/navigation";

/** Account details live in the tracker's Settings tab; /habits enforces sign-in. */
export default function AccountPage() {
  redirect("/habits?tab=settings");
}
