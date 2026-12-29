import { SkillTrackProfile } from "@/types/skill";

export interface GitHubUserSummary {
  login: string;
  name?: string;
  bio?: string;
  location?: string;
  blog?: string;
  followers: number;
  publicRepos: number;
}

export interface GitHubRepoSummary {
  name: string;
  description?: string;
  language?: string;
  fork: boolean;
  hasHomepage: boolean;
  stars: number;
  updatedAt: string;
}

export interface ProfileAuditReport {
  visibilityScore: number;
  signals: Array<{ label: string; score: number; detail: string; status: "strong" | "moderate" | "weak" }>;
  copiedRepoPct: number;
  copiedRepoFlag: boolean;
  originalRepoCount: number;
  totalRepoCount: number;
  detectedLanguages: string[];
  topRepos: GitHubRepoSummary[];
}

export interface GitHubFetchOutcome {
  ok: boolean;
  rateLimited?: boolean;
  notFound?: boolean;
  user?: GitHubUserSummary;
  repos?: GitHubRepoSummary[];
}

export const SAMPLE_STUDENT_PROFILE = {
  githubUsername: "sample-student-dev",
  user: {
    login: "rohan-analytics-dev",
    name: "Rohan Kulkarni",
    bio: "B.Com -> Data Analytics learner",
    location: "Thane, Mumbai",
    blog: "",
    followers: 4,
    publicRepos: 7,
  } as GitHubUserSummary,
  repos: [
    {
      name: "Netflix-Clone-Tutorial",
      description: "",
      language: "HTML",
      fork: true,
      hasHomepage: false,
      stars: 0,
      updatedAt: new Date(Date.now() - 120 * 86400000).toISOString(),
    },
    {
      name: "python-basics-practice",
      description: "",
      language: "Python",
      fork: true,
      hasHomepage: false,
      stars: 0,
      updatedAt: new Date(Date.now() - 95 * 86400000).toISOString(),
    },
    {
      name: "amazon-clone-css",
      description: "",
      language: "CSS",
      fork: true,
      hasHomepage: false,
      stars: 0,
      updatedAt: new Date(Date.now() - 80 * 86400000).toISOString(),
    },
    {
      name: "sql-window-functions-notes",
      description: "Practice SQL queries",
      language: "SQL",
      fork: true,
      hasHomepage: false,
      stars: 1,
      updatedAt: new Date(Date.now() - 40 * 86400000).toISOString(),
    },
    {
      name: "retail-margin-dashboard",
      description: "Power BI & Excel margin dashboard for Mumbai D2C store",
      language: "Python",
      fork: false,
      hasHomepage: true,
      stars: 3,
      updatedAt: new Date(Date.now() - 14 * 86400000).toISOString(),
    },
    {
      name: "react-todo-app",
      description: "",
      language: "JavaScript",
      fork: true,
      hasHomepage: false,
      stars: 0,
      updatedAt: new Date(Date.now() - 180 * 86400000).toISOString(),
    },
  ] as GitHubRepoSummary[],
  linkedInHeadline: "B.Com Student | Seeking Opportunities | Hardworking | Quick Learner",
  linkedInAbout: "I am looking for an entry level job in analytics or IT. I know Excel and basics of SQL and Python.",
};

export async function fetchGitHubProfileData(rawUsername: string): Promise<GitHubFetchOutcome> {
  const clean = rawUsername.trim().replace(/^@/, "").replace(/^https?:\/\/github\.com\//i, "").split("/")[0];
  if (!clean) return { ok: false, notFound: true };

  try {
    const [uRes, rRes] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(clean)}`),
      fetch(`https://api.github.com/users/${encodeURIComponent(clean)}/repos?sort=updated&per_page=30`),
    ]);

    if (uRes.status === 403 || uRes.status === 429 || rRes.status === 403 || rRes.status === 429) {
      return { ok: false, rateLimited: true };
    }
    if (uRes.status === 404) {
      return { ok: false, notFound: true };
    }
    if (!uRes.ok) {
      return { ok: false };
    }

    const u = (await uRes.json()) as Record<string, unknown>;
    const reposRaw = rRes.ok ? ((await rRes.json()) as Array<Record<string, unknown>>) : [];

    return {
      ok: true,
      user: {
        login: String(u.login || clean),
        name: u.name ? String(u.name) : undefined,
        bio: u.bio ? String(u.bio) : undefined,
        location: u.location ? String(u.location) : undefined,
        blog: u.blog ? String(u.blog) : undefined,
        followers: Number(u.followers || 0),
        publicRepos: Number(u.public_repos || reposRaw.length),
      },
      repos: reposRaw.map((r) => ({
        name: String(r.name || "repo"),
        description: r.description ? String(r.description) : undefined,
        language: r.language ? String(r.language) : undefined,
        fork: Boolean(r.fork),
        hasHomepage: Boolean(r.homepage && String(r.homepage).trim().length > 4),
        stars: Number(r.stargazers_count || 0),
        updatedAt: String(r.updated_at || new Date().toISOString()),
      })),
    };
  } catch {
    return { ok: false };
  }
}

export function evaluateOnlinePresence(params: {
  user?: GitHubUserSummary;
  repos: GitHubRepoSummary[];
  manualNotesText?: string;
  linkedInHeadline: string;
  linkedInAbout: string;
  targetTrack: SkillTrackProfile;
}): ProfileAuditReport {
  const { user, repos, manualNotesText, linkedInHeadline, linkedInAbout, targetTrack } = params;

  const totalRepoCount = repos.length;
  const forkedCount = repos.filter((r) => r.fork).length;
  const originalRepoCount = Math.max(0, totalRepoCount - forkedCount);
  const copiedRepoPct = totalRepoCount > 0 ? Math.round((forkedCount / totalRepoCount) * 100) : 0;
  const copiedRepoFlag = totalRepoCount > 0 && copiedRepoPct >= 45;

  // Signal 1: Original vs Forked Repo Ratio
  const s1 =
    totalRepoCount === 0
      ? manualNotesText?.trim()
        ? 45
        : 20
      : Math.max(15, Math.min(96, Math.round(100 - copiedRepoPct * 0.9)));

  // Signal 2: Documentation & Live Demo URLs
  const withDesc = repos.filter((r) => r.description && r.description.trim().length > 10).length;
  const withHome = repos.filter((r) => r.hasHomepage).length;
  const s2 =
    totalRepoCount === 0
      ? manualNotesText?.includes("http")
        ? 55
        : 22
      : Math.min(95, Math.round(((withDesc * 0.6 + withHome * 1.4) / Math.max(1, totalRepoCount)) * 75 + 18));

  // Signal 3: Activity Freshness & Stack Alignment
  const langs = Array.from(new Set(repos.map((r) => r.language).filter(Boolean))) as string[];
  const combinedSource = `${langs.join(" ")} ${repos.map((r) => r.name + " " + (r.description || "")).join(" ")} ${manualNotesText || ""}`.toLowerCase();
  const alignedTools = targetTrack.coreTools.filter((t) => combinedSource.includes(t.toLowerCase().split(" ")[0]));
  const recentRepos = repos.filter((r) => Date.now() - new Date(r.updatedAt).getTime() < 90 * 86400000).length;
  const s3 = Math.min(96, Math.max(20, alignedTools.length * 16 + recentRepos * 8 + (langs.length > 0 ? 18 : 0)));

  // Signal 4: Profile Completeness
  let s4 = 20;
  if (user?.bio) s4 += 25;
  if (user?.location) s4 += 15;
  if (user?.blog) s4 += 25;
  if ((user?.followers ?? 0) >= 5) s4 += 10;
  s4 = Math.min(96, s4);

  // Signal 5: LinkedIn Recruiter Search Density
  const liText = `${linkedInHeadline} ${linkedInAbout}`.toLowerCase();
  const liHits = targetTrack.coreTools.filter((t) => liText.includes(t.toLowerCase().split(" ")[0]));
  const hasBadVague = /seeking|looking for|hardworking|quick learner/i.test(liText);
  const s5 =
    !linkedInHeadline.trim() && !linkedInAbout.trim()
      ? 24
      : Math.max(25, Math.min(95, 32 + liHits.length * 16 + (linkedInHeadline.length >= 35 ? 12 : 0) - (hasBadVague ? 10 : 0)));

  const visibilityScore = Math.round((s1 + s2 + s3 + s4 + s5) / 5);

  const statusOf = (v: number): "strong" | "moderate" | "weak" =>
    v >= 72 ? "strong" : v >= 48 ? "moderate" : "weak";

  return {
    visibilityScore,
    copiedRepoPct,
    copiedRepoFlag,
    originalRepoCount,
    totalRepoCount,
    detectedLanguages: langs,
    topRepos: repos.slice(0, 6),
    signals: [
      {
        label: "Original vs. Forked/Copied Ratio",
        score: s1,
        status: statusOf(s1),
        detail:
          totalRepoCount === 0
            ? "No public GitHub repositories scanned yet."
            : copiedRepoFlag
              ? `⚠️ ${copiedRepoPct}% of your repos are forks/clones — recruiters ignore copied repos.`
              : `${originalRepoCount}/${totalRepoCount} original repositories authored cleanly.`,
      },
      {
        label: "Documentation & Live Demo Quality",
        score: s2,
        status: statusOf(s2),
        detail: `${withDesc}/${totalRepoCount} repos describe business impact · ${withHome} include live demo links.`,
      },
      {
        label: "Stack Alignment & Freshness",
        score: s3,
        status: statusOf(s3),
        detail: `Matched ${alignedTools.length} ${targetTrack.shortTitle} tools (${alignedTools.slice(0, 3).join(", ") || "none yet"}) · ${recentRepos} updated in last 90d.`,
      },
      {
        label: "GitHub Profile Completeness",
        score: s4,
        status: statusOf(s4),
        detail: `${user?.bio ? "Bio set" : "Missing Bio"} · ${user?.blog ? "Portfolio URL set" : "Missing Portfolio URL"} · ${user?.location || "No location"}.`,
      },
      {
        label: "LinkedIn Recruiter Search Density",
        score: s5,
        status: statusOf(s5),
        detail:
          liHits.length > 0
            ? `Found ${liHits.length} recruiter keywords (${liHits.slice(0, 3).join(", ")}).`
            : `Missing target ${targetTrack.shortTitle} recruiter terms in Headline/About.`,
      },
    ],
  };
}
