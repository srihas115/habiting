import { NextResponse } from "next/server";

const REPO = "srihas115/habiting";

export const dynamic = "force-dynamic";

type GitHubCommit = {
  sha: string;
  html_url: string;
  commit: {
    message: string;
    author: { date?: string } | null;
  };
};

export type ChangelogCommit = {
  sha: string;
  message: string;
  date: string;
  url: string;
};

export async function GET() {
  const branch =
    process.env.VERCEL_GIT_COMMIT_REF === "dev" ||
    process.env.VERCEL_ENV === "preview"
      ? "dev"
      : "main";

  try {
    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "User-Agent": "habiting-changelog",
    };
    if (process.env.GITHUB_TOKEN) {
      headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
    }

    const response = await fetch(
      `https://api.github.com/repos/${REPO}/commits?sha=${branch}&per_page=100`,
      {
        headers,
        next: { revalidate: 60 },
      },
    );
    if (!response.ok) {
      return NextResponse.json({ branch, commits: [] });
    }
    const raw = (await response.json()) as GitHubCommit[];
    const commits: ChangelogCommit[] = raw
      .map((item) => ({
        sha: item.sha.slice(0, 7),
        message: item.commit.message.split("\n")[0]?.trim() ?? "",
        date: item.commit.author?.date ?? "",
        url: item.html_url,
      }))
      .filter(
        (item) =>
          item.message.length > 0 && !item.message.startsWith("Merge branch "),
      );
    return NextResponse.json({ branch, commits });
  } catch {
    return NextResponse.json({ branch, commits: [] });
  }
}
