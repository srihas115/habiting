import Link from "next/link";
import { brand } from "@/config/brand";
export default function NotFound() {
  return (
    <main className="error-page">
      <p className="eyebrow">A little detour</p>
      <h1>This page isn’t here.</h1>
      <p>Let’s head back to a familiar place.</p>
      <Link className="primary-link" href="/">
        Back to {brand.name}
      </Link>
    </main>
  );
}
