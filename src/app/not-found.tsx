import Link from "next/link";
import { brand } from "@/config/brand";
export default function NotFound() {
  return (
    <main className="error-page">
      <p className="eyebrow">404</p>
      <h1>Page not found.</h1>
      <p>The page you’re looking for doesn’t exist.</p>
      <Link className="primary-link" href="/">
        Back to {brand.name}
      </Link>
    </main>
  );
}
