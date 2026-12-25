import { brand } from "@/config/brand";

const isDevPreview =
  process.env.NEXT_PUBLIC_VERCEL_ENV === "preview" ||
  process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_REF === "dev";

/** The "habiting" wordmark with a small "by srihas" line beneath it. */
export function BrandName() {
  return (
    <span className="brand-text">
      <span className="brand-row">
        <span className="brand-name">{brand.name}</span>
        {isDevPreview && <span className="brand-preview">dev preview</span>}
      </span>
      <span className="brand-byline">{brand.byline}</span>
    </span>
  );
}
