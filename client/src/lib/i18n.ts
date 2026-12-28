import { ZH_GUIDE_SLUGS } from "@shared/zh-guides";

// Simplified Chinese pilot (Dec 12, 2026): homepage/nav + top 5 guides under
// /zh/. Everything else stays English; the switcher falls back to the other
// language's homepage when no equivalent page exists.
export type Lang = "en" | "zh";

export function langFromPath(path: string): Lang {
  return path === "/zh" || path.startsWith("/zh/") ? "zh" : "en";
}

const zhSlugs = new Set<string>(ZH_GUIDE_SLUGS);

export function equivalentPath(path: string, target: Lang): string {
  const clean = path.replace(/\/+$/, "") || "/";
  if (target === "zh") {
    if (clean === "/") return "/zh";
    if (clean === "/guides") return "/zh/guides";
    if (clean === "/resources" || clean.startsWith("/resources/")) return `/zh${clean}`;
    const match = clean.match(/^\/guides\/([^/]+)$/);
    if (match && zhSlugs.has(match[1])) return `/zh/guides/${match[1]}`;
    return "/zh";
  }
  if (clean === "/zh") return "/";
  if (clean === "/zh/guides") return "/guides";
  if (clean === "/zh/resources" || clean.startsWith("/zh/resources/")) return clean.slice(3);
  const match = clean.match(/^\/zh\/guides\/([^/]+)$/);
  if (match) return `/guides/${match[1]}`;
  return "/";
}
