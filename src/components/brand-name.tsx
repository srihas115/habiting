import { brand } from "@/config/brand";

/** The "habiting" wordmark with a small "by srihas" line beneath it. */
export function BrandName() {
  return (
    <span className="brand-text">
      <span className="brand-name">{brand.name}</span>
      <span className="brand-byline">{brand.byline}</span>
    </span>
  );
}
