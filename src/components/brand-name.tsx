"use client";

import { brand } from "@/config/brand";

const isDevPreview =
  process.env.NEXT_PUBLIC_VERCEL_ENV === "preview" ||
  process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_REF === "dev";

const DEV_BRANCH_URL = "https://github.com/srihas115/habiting/tree/dev";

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
