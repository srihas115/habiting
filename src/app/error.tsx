"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="error-page">
      <p className="eyebrow">Error</p>
      <h1>Something didn’t load.</h1>
      <p>Please try again in a moment.</p>
      <button type="button" className="primary-link" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
