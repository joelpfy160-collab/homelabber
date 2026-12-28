import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Search, X } from "lucide-react";
import type { Guide } from "@shared/schema";
import type { Lang } from "@/lib/i18n";
import { ZH_GUIDES } from "@shared/zh-guides";
import { GUIDE_TOPICS } from "@shared/guide-topics";
import { Skeleton } from "@/components/ui/skeleton";
import { TinypcPromo } from "@/components/tinypc-promo";

// Searchable guide index (approved Dec 15, 2026): the front page is the
// welcome mat with guides grouped by topic; this page is the toolbox —
// search by title/description, filter by topic pill, newest first.
// Topic assignment comes from shared/guide-topics.ts (same source as the
// front page). Any guide not in a topic lands under "More Guides".
// Visual design matches the site: dark #141110, orange #f97316, outline
// buttons/pills only.
const pageStyles = `
  body { background: #141110 !important; }
  header, footer { background: rgba(20,17,16,.94) !important; border-color: #3a322c !important; color: #f3ede8 !important; }
  header .text-muted-foreground, footer .text-muted-foreground { color: #b8aca2 !important; }
  header button, footer button { color: #f3ede8 !important; }
  .hl-guides { background: #141110; color: #f3ede8; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; flex: 1; }
  .hl-guides * { box-sizing: border-box; }
  .hl-guides-wrap { max-width: 1080px; margin: 0 auto; padding: 32px 20px 56px; }
  .hl-guides h1 { font-size: 40px; line-height: 1.15; font-weight: 700; margin: 28px 0 6px; }
  .hl-guides h1 b { color: #f97316; }
  .hl-guides-sub { color: #b8aca2; margin: 0 0 22px; font-size: 17px; }
  .hl-guides a:visited { color: #f3ede8; }
  .hl-guides-search { display: flex; align-items: center; gap: 10px; background: #201b18; border: 1px solid #3a322c; border-radius: 12px; padding: 0 14px; margin: 0 0 14px; }
  .hl-guides-search:focus-within { border-color: #f97316; }
  .hl-guides-search svg { width: 20px; height: 20px; color: #b8aca2; flex: none; }
  .hl-guides-search input { flex: 1; min-width: 0; background: transparent; border: 0; outline: 0; color: #f3ede8; font-size: 17px; padding: 14px 0; font-family: inherit; }
  .hl-guides-search input::placeholder { color: #8a7d72; }
  .hl-guides-clear { background: transparent; border: 1px solid #3a322c; border-radius: 999px; color: #b8aca2; cursor: pointer; display: flex; align-items: center; padding: 5px; flex: none; }
  .hl-guides-clear:hover { border-color: #f97316; color: #f97316; }
  .hl-guides-clear svg { width: 15px; height: 15px; }
  .hl-guides-pills { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 10px; }
  .hl-guides-pill { background: transparent; border: 1px solid #3a322c; border-radius: 999px; color: #f3ede8; cursor: pointer; font-size: 14px; font-weight: 600; padding: 7px 14px; font-family: inherit; }
  .hl-guides-pill:hover { border-color: #f97316; }
  .hl-guides-pill.active { border-color: #f97316; color: #f97316; background: rgba(249,115,22,.12); }
  .hl-guides-pill .n { color: #b8aca2; font-weight: 500; margin-left: 5px; }
  .hl-guides-pill.active .n { color: #f97316; }
  .hl-guides-count-line { color: #b8aca2; font-size: 14px; margin: 0 0 16px; }
  .hl-guides-list { display: flex; flex-direction: column; gap: 10px; }
  .hl-guides-row { background: #201b18; border: 1px solid #3a322c; border-radius: 12px; padding: 15px 17px; text-decoration: none; color: #f3ede8; display: block; }
  .hl-guides-row:hover { border-color: #f97316; }
  .hl-guides-row-title { font-weight: 650; font-size: 17px; line-height: 1.35; display: block; }
  .hl-guides-row-desc { color: #b8aca2; font-size: 14.5px; line-height: 1.45; margin: 5px 0 10px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .hl-guides-row-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; font-size: 13.5px; }
  .hl-guides-tag { border: 1px solid #f97316; color: #f97316; border-radius: 999px; padding: 2px 10px; font-weight: 600; }
  .hl-guides-date { color: #8a7d72; }
  .hl-guides-read { color: #f97316; font-weight: 600; margin-left: auto; }
  .hl-guides-empty { border: 1px dashed #3a322c; border-radius: 12px; padding: 34px 20px; text-align: center; color: #b8aca2; }
  .hl-guides-empty button { margin-top: 14px; background: transparent; border: 1px solid #f97316; color: #f97316; border-radius: 999px; padding: 8px 18px; font-weight: 600; cursor: pointer; font-family: inherit; font-size: 14px; }
  .hl-guides-more { margin-top: 26px; }
`;

interface GuideItem {
  slug: string;
  title: string;
  description: string;
  createdAt: string | null;
  topicId: string;
}

const topicBySlug = new Map<string, string>();
for (const topic of GUIDE_TOPICS) {
  for (const slug of topic.slugs) topicBySlug.set(slug, topic.id);
}

export default function Guides({ lang = "en" }: { lang?: Lang }) {
  const zh = lang === "zh";
  const [search, setSearch] = useState("");
  const [topic, setTopic] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const hash = window.location.hash.replace("#", "");
      if (GUIDE_TOPICS.some((t) => t.id === hash)) return hash;
    }
    return "all";
  });
  const { data: guides = [], isLoading: guidesLoading } = useQuery<Guide[]>({
    queryKey: ["/api/guides"],
    enabled: !zh,
  });
  const isLoading = !zh && guidesLoading;

  const items = useMemo<GuideItem[]>(() => {
    const raw = zh
      ? Object.values(ZH_GUIDES).map((g) => ({
          slug: g.slug,
          title: g.title,
          description: g.metaDescription,
          createdAt: g.createdAt,
        }))
      : guides.map((g) => ({
          slug: g.slug,
          title: g.title,
          description: g.metaDescription,
          createdAt: g.createdAt ? String(g.createdAt) : null,
        }));
    return raw
      .map((g) => ({ ...g, topicId: topicBySlug.get(g.slug) ?? "more-guides" }))
      .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
  }, [zh, guides]);

  const hasMore = items.some((g) => g.topicId === "more-guides");
  const pills = [
    { id: "all", label: zh ? "全部" : "All", count: items.length },
    ...GUIDE_TOPICS.map((t) => ({
      id: t.id,
      label: zh ? t.zhTitle : t.title,
      count: items.filter((g) => g.topicId === t.id).length,
    })).filter((p) => p.count > 0),
    ...(hasMore
      ? [{ id: "more-guides", label: zh ? "更多指南" : "More Guides", count: items.filter((g) => g.topicId === "more-guides").length }]
      : []),
  ];

  const query = search.trim().toLowerCase();
  const filtered = items.filter((g) => {
    if (topic !== "all" && g.topicId !== topic) return false;
    if (!query) return true;
    const topicTitle = GUIDE_TOPICS.find((t) => t.id === g.topicId);
    const haystack = `${g.title} ${g.description} ${topicTitle?.title ?? ""} ${topicTitle?.zhTitle ?? ""}`.toLowerCase();
    return query.split(/\s+/).every((term) => haystack.includes(term));
  });

  const topicLabel = (id: string) => {
    const t = GUIDE_TOPICS.find((x) => x.id === id);
    if (!t) return zh ? "更多指南" : "More Guides";
    return zh ? t.zhTitle : t.title;
  };

  const formatDate = (iso: string | null) => {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString(zh ? "zh-CN" : "en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const clearFilters = () => {
    setSearch("");
    setTopic("all");
  };

  return (
    <div className="hl-guides">
      <style>{pageStyles}</style>
      <div className="hl-guides-wrap">
        <TinypcPromo lang={lang} />
        <h1 data-testid="text-guides-heading">
          Homelabber <b>{zh ? "指南" : "Guides"}</b>
        </h1>
        <p className="hl-guides-sub" data-testid="text-guides-description">
          {zh
            ? `搜索全部 ${items.length || 38} 篇指南，或按主题筛选——最新发布的排在最前面。`
            : `Search all ${items.length || 38} guides or filter by topic — newest first. Prefer browsing? The front page has them grouped by topic.`}
        </p>

        <div className="hl-guides-search">
          <Search />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={zh ? "搜索指南…" : "Search guides…"}
            aria-label={zh ? "搜索指南" : "Search guides"}
            data-testid="input-search-guides"
          />
          {search && (
            <button
              type="button"
              className="hl-guides-clear"
              onClick={() => setSearch("")}
              aria-label={zh ? "清除搜索" : "Clear search"}
              data-testid="button-clear-guide-search"
            >
              <X />
            </button>
          )}
        </div>

        <div className="hl-guides-pills" role="group" aria-label={zh ? "按主题筛选" : "Filter by topic"}>
          {pills.map((pill) => (
            <button
              key={pill.id}
              type="button"
              className={`hl-guides-pill${topic === pill.id ? " active" : ""}`}
              onClick={() => setTopic(pill.id)}
              aria-pressed={topic === pill.id}
              data-testid={`pill-topic-${pill.id}`}
            >
              {pill.label}
              <span className="n">{pill.count}</span>
            </button>
          ))}
        </div>

        <p className="hl-guides-count-line" data-testid="text-guides-count">
          {zh
            ? `显示 ${filtered.length} / ${items.length} 篇指南 · 按最新排序`
            : `Showing ${filtered.length} of ${items.length} guides · newest first`}
        </p>

        {isLoading ? (
          <div className="hl-guides-list">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-[104px] w-full rounded-xl bg-[#201b18]" />
            ))}
          </div>
        ) : filtered.length > 0 ? (
          <div className="hl-guides-list">
            {filtered.map((guide) => (
              <Link
                key={guide.slug}
                href={zh ? `/zh/guides/${guide.slug}` : `/guides/${guide.slug}`}
                className="hl-guides-row"
                data-testid={`card-guide-${guide.slug}`}
              >
                <span className="hl-guides-row-title">{guide.title}</span>
                {guide.description && <span className="hl-guides-row-desc">{guide.description}</span>}
                <span className="hl-guides-row-meta">
                  <span className="hl-guides-tag">{topicLabel(guide.topicId)}</span>
                  {guide.createdAt && <span className="hl-guides-date">{formatDate(guide.createdAt)}</span>}
                  <span className="hl-guides-read">{zh ? "阅读指南 →" : "Read guide →"}</span>
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="hl-guides-empty" data-testid="text-no-guides">
            <div>{zh ? "没有找到匹配的指南，换个关键词试试。" : "No guides match that search. Try different words."}</div>
            <button type="button" onClick={clearFilters} data-testid="button-clear-guide-filters">
              {zh ? "清除筛选" : "Clear search & filters"}
            </button>
          </div>
        )}

        {zh && (
          <div className="hl-guides-list hl-guides-more">
            <Link href="/guides" className="hl-guides-row" data-testid="card-all-english-guides">
              <span className="hl-guides-row-title">全部英文指南（38 篇）</span>
              <span className="hl-guides-row-meta">
                <span className="hl-guides-read">查看英文版 →</span>
              </span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
