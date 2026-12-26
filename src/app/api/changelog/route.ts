import { NextResponse } from "next/server";
import { isMergeCommit } from "@/features/local-tracker/changelog-data";

const REPO = "srihas115/habiting";

export const dynamic = "force-dynamic";

type GitHubCommit = {
  sha: string;
  html_url: string;
  parents?: { sha: string }[];
  author?: { login?: string } | null;
  commit: {
    message: string;
    author: { date?: string; name?: string; email?: string } | null;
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
      : process.env.VERCEL_GIT_COMMIT_REF === "main" ||
          process.env.VERCEL_ENV === "production"
        ? "main"
        : "dev";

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
      return NextResponse.json({
        branch,
        commits: [],
        contributorCount: 0,
        totalCommits: 0,
      });
    }
    const raw = (await response.json()) as GitHubCommit[];
    const filtered = raw.filter((item) => {
      const firstLine = item.commit.message.split("\n")[0]?.trim() ?? "";
      return (
        firstLine.length > 0 && !isMergeCommit(firstLine, item.parents?.length)
      );
    });
    const contributors = new Set<string>();
    for (const item of filtered) {
      const key =
        item.author?.login?.toLowerCase() ??
        item.commit.author?.email?.toLowerCase() ??
        item.commit.author?.name?.toLowerCase();
      if (key) contributors.add(key);
    }
    const commits: ChangelogCommit[] = filtered.map((item) => ({
      sha: item.sha.slice(0, 7),
      message: item.commit.message.split("\n")[0]?.trim() ?? "",
      date: item.commit.author?.date ?? "",
      url: item.html_url,
    }));
    return NextResponse.json({
      branch,
      commits,
      contributorCount: contributors.size,
      totalCommits: commits.length,
    });
  } catch {
    return NextResponse.json({
      branch,
      commits: [],
      contributorCount: 0,
      totalCommits: 0,
    });
  }
}
