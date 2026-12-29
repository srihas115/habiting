"use client";

import { brand } from "@/config/brand";

const isDevPreview =
  process.env.NEXT_PUBLIC_VERCEL_ENV === "preview" ||
  process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_REF === "dev";

const DEV_BRANCH_URL = "https://github.com/srihas115/habiting/tree/dev";

export function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg width="32" height="32" viewBox="0 0 64 64" fill="none">
        <path
          d="m16 41 12-12 9 8 11-15m-12 0h12v12"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

/** The "habiting" wordmark with a small "by srihas" line beneath it. */
export function BrandName() {
  function openDevBranch(event: React.MouseEvent | React.KeyboardEvent) {
    event.preventDefault();
    event.stopPropagation();
    window.open(DEV_BRANCH_URL, "_blank", "noopener,noreferrer");
  }

  return (
    <span className="brand-text">
      <span className="brand-row">
        <span className="brand-name">{brand.name}</span>
        {isDevPreview && (
          <span
            role="link"
            tabIndex={0}
            className="brand-preview"
            title="View dev branch on GitHub"
            onClick={openDevBranch}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                openDevBranch(event);
              }
            }}
          >
            dev preview
          </span>
        )}
      </span>
      <span className="brand-byline">{brand.byline}</span>
    </span>
  );
}
