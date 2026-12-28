import { Mail, Coffee, Eye } from "lucide-react";
import { SiReddit, SiDiscord, SiGithub } from "react-icons/si";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { langFromPath } from "@/lib/i18n";

type SiteStats = {
  totalHits: number;
  totalResources: number;
  totalGuides: number;
  totalCategories: number;
  daysOnline: number;
};

type ReportData = {
  totalHits: number;
  daily: { date: string; views: number }[];
};

export function Footer() {
  const [location] = useLocation();
  const zh = langFromPath(location) === "zh";
  const { data: stats } = useQuery<SiteStats>({ queryKey: ["/api/stats"] });
  const { data: report } = useQuery<ReportData>({ queryKey: ["/api/report"] });

  const todayISO = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
  const todayViews = report?.daily?.find((d) => d.date === todayISO)?.views ?? 0;

  return (
    <footer className="mt-auto border-t border-border/80 bg-card/80">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <img src="/homelabber-workshop-logo.png" alt="Homelabber.info" className="brand-logo h-9 w-12 rounded-sm object-cover object-top" />
            <div>
              <span className="block text-lg font-bold uppercase tracking-[.08em]">Home<span className="text-primary">labber</span></span>
              <span className="font-mono text-[9px] tracking-[.2em] text-muted-foreground">{zh ? "中文版 // 指南与目录" : "INFO // FIELD NOTES"}</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <a
              href="mailto:info@homelabber.info"
              className="text-muted-foreground transition-colors hover:text-primary"
              data-testid="link-footer-email"
            >
              <Mail className="h-5 w-5" />
            </a>
            <a
              href="https://www.reddit.com/r/homelab/"
              target="_blank"
              rel="noreferrer"
              className="text-muted-foreground transition-colors hover:text-primary"
              data-testid="link-footer-reddit"
            >
              <SiReddit className="h-5 w-5" />
            </a>
            <a
              href="https://discord.gg/homelab"
              target="_blank"
              rel="noreferrer"
              className="text-muted-foreground transition-colors hover:text-primary"
              data-testid="link-footer-discord"
            >
              <SiDiscord className="h-5 w-5" />
            </a>
            <a
              href="https://github.com/awesome-selfhosted/awesome-selfhosted"
              target="_blank"
              rel="noreferrer"
              className="text-muted-foreground transition-colors hover:text-primary"
              data-testid="link-footer-github"
            >
              <SiGithub className="h-5 w-5" />
            </a>
            <a
              href="https://www.buymeacoffee.com/pfyffer"
              target="_blank"
              rel="noreferrer"
              className="text-muted-foreground transition-colors hover:text-primary"
              data-testid="link-footer-coffee"
            >
              <Coffee className="h-5 w-5" />
            </a>
          </div>

          <p className="text-sm text-muted-foreground" data-testid="text-copyright">
            {zh ? "info@homelabber.info · 为社区而建。" : "info@homelabber.info · Built for the community."}
          </p>
        </div>

        <nav className="mt-6 flex flex-wrap items-center justify-center gap-2 border-t border-border/50 pt-5 font-mono text-[11px] uppercase tracking-wider" aria-label="Footer navigation">
          <Link href={zh ? "/zh/resources" : "/resources"} className="rounded-sm px-3 py-2 text-muted-foreground transition-colors hover:bg-muted hover:text-primary" data-testid="link-footer-directory">
            {zh ? "目录" : "Directory"}
          </Link>
          <Link href={zh ? "/zh/guides" : "/guides"} className="rounded-sm px-3 py-2 text-muted-foreground transition-colors hover:bg-muted hover:text-primary" data-testid="link-footer-guides">
            {zh ? "指南" : "Guides"}
          </Link>
          <a href="https://status.homelabber.info" className="rounded-sm px-3 py-2 text-muted-foreground transition-colors hover:bg-muted hover:text-primary" data-testid="link-footer-status">
            {zh ? "状态" : "Status"}
          </a>
        </nav>

        <div className="mt-3 flex flex-col items-center justify-center gap-2 text-xs text-muted-foreground sm:flex-row sm:gap-4">
          <a
            href="/stats.html?v=3"
            className="flex items-center gap-1.5 hover-elevate active-elevate-2 px-2 py-1 rounded-md"
            data-testid="link-footer-stats"
          >
            <Eye className="h-3.5 w-3.5" />
            <span data-testid="text-footer-total-views">
              <strong className="text-foreground">{stats?.totalHits?.toLocaleString() ?? "—"}</strong> {zh ? "次浏览" : "page views"}
            </span>
            <span className="opacity-60">·</span>
            <span data-testid="text-footer-today-views">
              <strong className="text-foreground">{todayViews.toLocaleString()}</strong> {zh ? "今日" : "today"}
            </span>
            <span className="opacity-60">·</span>
            <span>{zh ? "查看完整统计 →" : "view full stats →"}</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
