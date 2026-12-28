import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { langFromPath } from "@/lib/i18n";
import { ZH_GUIDES } from "@shared/zh-guides";
import { Search, ExternalLink } from "lucide-react";
import type { Guide, Resource } from "@shared/schema";

// Site-wide search (Joel, Dec 5, 2026): one search box in the header that
// covers both guides and resource listings. Data comes from the existing
// /api/guides and /api/resources endpoints, but only fetched once the user
// first focuses/types in the box (guides payload includes full content),
// then cached by react-query. Filtering is client-side: 35 guides and
// ~264 resources is small. Results are grouped Guides / Resources.

const searchStyles = `
  .hl-search { position: relative; }
  .hl-search-icon { position: absolute; left: 10px; top: 50%; transform: translateY(-50%); width: 15px; height: 15px; color: #b8aca2; pointer-events: none; }
  .hl-search input { width: 190px; height: 36px; background: #201b18; border: 1px solid #3a322c; border-radius: 9px; color: #f3ede8; font-size: 14px; padding: 0 12px 0 32px; outline: none; }
  .hl-search input:focus { border-color: #f97316; width: 240px; }
  .hl-search input::placeholder { color: #8a7d71; }
  .hl-search-mobile input, .hl-search-mobile input:focus { width: 100%; height: 44px; font-size: 16px; }
  .hl-search-results { position: absolute; top: calc(100% + 8px); right: 0; width: min(420px, 92vw); max-height: 70vh; overflow-y: auto; background: #201b18; border: 1px solid #3a322c; border-radius: 12px; box-shadow: 0 18px 40px rgba(0,0,0,.55); z-index: 60; padding: 8px; text-align: left; }
  .hl-search-mobile .hl-search-results { left: 0; right: auto; width: 100%; }
  .hl-search-group { font-size: 11px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: #f97316; padding: 10px 10px 4px; }
  .hl-search-item { display: block; padding: 8px 10px; border-radius: 8px; text-decoration: none; color: #f3ede8; }
  .hl-search-item:hover, .hl-search-item:focus { background: rgba(249,115,22,.12); outline: none; }
  .hl-search-item:visited { color: #f3ede8; }
  .hl-search-item-title { font-size: 14px; font-weight: 650; line-height: 1.35; display: flex; align-items: center; gap: 6px; }
  .hl-search-item-title svg { width: 12px; height: 12px; color: #b8aca2; flex-shrink: 0; }
  .hl-search-item-desc { font-size: 12.5px; color: #b8aca2; line-height: 1.4; margin-top: 2px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .hl-search-badge { color: #fdba74; border: 1px solid #f97316; border-radius: 999px; padding: 0 8px; font-size: 11px; font-weight: 600; white-space: nowrap; }
  .hl-search-empty { padding: 16px 10px; color: #b8aca2; font-size: 14px; text-align: center; }
`;

function scoreGuide(g: Guide, terms: string[], zh = false): number {
  const translated = zh ? ZH_GUIDES[g.slug] : undefined;
  const title = (translated?.title || g.title).toLowerCase();
  const desc = (translated?.metaDescription || g.metaDescription || "").toLowerCase();
  const cat = (translated?.category || g.category || "").toLowerCase();
  const content = `${g.content || ""} ${translated?.content || ""}`.toLowerCase();
  let score = 0;
  for (const t of terms) {
    if (title.includes(t)) score += 10;
    else if (desc.includes(t)) score += 5;
    else if (cat.includes(t)) score += 3;
    else if (content.includes(t)) score += 1;
    else return 0; // every term must match somewhere
  }
  return score;
}

function scoreResource(r: Resource, terms: string[]): number {
  const title = r.title.toLowerCase();
  const desc = (r.description || "").toLowerCase();
  const cat = `${r.category} ${r.subcategory || ""}`.toLowerCase();
  let score = 0;
  for (const t of terms) {
    if (title.includes(t)) score += 10;
    else if (desc.includes(t)) score += 5;
    else if (cat.includes(t)) score += 3;
    else return 0;
  }
  return score;
}

export function SiteSearch({ mobile = false, onNavigate }: { mobile?: boolean; onNavigate?: () => void }) {
  const [location] = useLocation();
  const zh = langFromPath(location) === "zh";
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [open, setOpen] = useState(false);
  const [activated, setActivated] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(query.trim().toLowerCase()), 180);
    return () => clearTimeout(id);
  }, [query]);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const { data: guides, isLoading: guidesLoading } = useQuery<Guide[]>({
    queryKey: ["/api/guides"],
    enabled: activated,
  });
  const { data: resources, isLoading: resourcesLoading } = useQuery<Resource[]>({
    queryKey: ["/api/resources"],
    enabled: activated,
  });

  const terms = useMemo(() => debounced.split(/\s+/).filter(Boolean), [debounced]);

  const guideResults = useMemo(() => {
    if (!guides || terms.length === 0) return [];
    return guides
      .map((g) => ({ g, s: scoreGuide(g, terms, zh) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 6)
      .map((x) => x.g);
  }, [guides, terms, zh]);

  const resourceResults = useMemo(() => {
    if (!resources || terms.length === 0) return [];
    return resources
      .map((r) => ({ r, s: scoreResource(r, terms) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 6)
      .map((x) => x.r);
  }, [resources, terms]);

  const showResults = open && debounced.length >= 2;
  const loading = guidesLoading || resourcesLoading;
  const noResults = showResults && !loading && guideResults.length === 0 && resourceResults.length === 0;

  function close() {
    setOpen(false);
    setQuery("");
    onNavigate?.();
  }

  return (
    <div className={`hl-search${mobile ? " hl-search-mobile" : ""}`} ref={rootRef}>
      <style>{searchStyles}</style>
      <Search className="hl-search-icon" />
      <input
        ref={inputRef}
        type="search"
        value={query}
        placeholder={zh ? "搜索指南和目录" : "Search guides & directory"}
        aria-label={zh ? "搜索指南和目录" : "Search guides and directory"}
        data-testid={mobile ? "input-site-search-mobile" : "input-site-search"}
        onFocus={() => { setActivated(true); setOpen(true); }}
        onChange={(e) => { setActivated(true); setQuery(e.target.value); setOpen(true); }}
        onKeyDown={(e) => {
          if (e.key === "Escape") { setOpen(false); inputRef.current?.blur(); }
        }}
      />
      {showResults && (
        <div className="hl-search-results" role="listbox" data-testid="site-search-results">
          {loading && <div className="hl-search-empty">{zh ? "搜索中…" : "Searching…"}</div>}
          {noResults && <div className="hl-search-empty">{zh ? `没有与“${query.trim()}”匹配的结果` : `No matches for “${query.trim()}”`}</div>}
          {guideResults.length > 0 && (
            <>
              <div className="hl-search-group">{zh ? "指南" : "Guides"}</div>
              {guideResults.map((g) => {
                const translated = zh ? ZH_GUIDES[g.slug] : undefined;
                return (
                  <Link key={g.id} href={translated ? `/zh/guides/${g.slug}` : `/guides/${g.slug}`} className="hl-search-item" onClick={close} data-testid={`search-result-guide-${g.slug}`}>
                    <span className="hl-search-item-title">{translated?.title || g.title}</span>
                    {(translated?.metaDescription || g.metaDescription) && <span className="hl-search-item-desc">{translated?.metaDescription || g.metaDescription}</span>}
                  </Link>
                );
              })}
            </>
          )}
          {resourceResults.length > 0 && (
            <>
              <div className="hl-search-group">{zh ? "目录" : "Directory"}</div>
              {resourceResults.map((r) => (
                <a key={r.id} href={r.url} target="_blank" rel="noreferrer" className="hl-search-item" onClick={close} data-testid={`search-result-resource-${r.id}`}>
                  <span className="hl-search-item-title">{r.title} <ExternalLink /> <span className="hl-search-badge">{r.category}</span></span>
                  {r.description && <span className="hl-search-item-desc">{r.description}</span>}
                </a>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
