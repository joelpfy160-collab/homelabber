import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { ExternalLink, Search, Users, Globe, List, Video, Cpu, Server, HardDrive, Box, Home, Shield, Lock, Layout, Book, Headphones, Mail } from "lucide-react";
import { useState } from "react";
import type { Resource } from "@shared/schema";
import { Link, useParams } from "wouter";
import { resourceCategories, categoryPath } from "@shared/resource-categories";
import NotFound from "./not-found";
import type { Lang } from "@/lib/i18n";
import { ZH_RESOURCE_DESCRIPTIONS, ZH_RESOURCE_URL_OVERRIDES } from "@shared/zh-resources";
import { TinypcPromo } from "@/components/tinypc-promo";

const categoryZh: Record<string, string> = {
  Communities: "社区",
  Directories: "目录索引",
  "Operating Systems": "操作系统",
  "Self-Hosted Apps": "自托管应用",
  YouTube: "YouTube",
  Podcasts: "播客",
  Learning: "学习资源",
  Hardware: "硬件",
  "Review Sites": "评测网站",
};
const categoryDescriptionsZh: Record<string, string> = {
  Communities: "面向 homelab 爱好者的论坛、subreddit 和 Discord 服务器。",
  Directories: "精选的自托管软件列表与目录。",
  "Operating Systems": "虚拟化平台、NAS 操作系统与容器平台。",
  "Self-Hosted Apps": "寻找自托管软件的目录、索引与发现工具。",
  YouTube: "homelab、自托管、Linux 与网络相关的 YouTube 频道。",
  Podcasts: "随时随地学习的 homelab、自托管与 Linux 播客。",
  Learning: "YouTube 频道、博客、课程与教程。",
  Hardware: "购买服务器、网络设备与配件的地方。",
  "Review Sites": "硬件评测、基准测试与科技分析网站。",
};
const subcategoryZh: Record<string, string> = {
  "The Rest": "其余",
  "Top 15 for Beginners": "新手推荐前 15",
  "Homelab Podcasts": "Homelab 播客",
  "Infrastructure & Linux": "基础设施与 Linux",
};

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  users: Users,
  globe: Globe,
  list: List,
  video: Video,
  cpu: Cpu,
  server: Server,
  "hard-drive": HardDrive,
  box: Box,
  home: Home,
  shield: Shield,
  lock: Lock,
  layout: Layout,
  book: Book,
  headphones: Headphones,
  search: Search,
};

const categoryIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  Communities: Users,
  Directories: List,
  "Operating Systems": Box,
  "Self-Hosted Apps": Box,
  YouTube: Video,
  Podcasts: Headphones,
  Learning: Book,
  Hardware: HardDrive,
  "Review Sites": Globe,
};

const categoryDescriptions: Record<string, string> = {
  Communities: "Forums, subreddits, and Discord servers for homelabbers.",
  Directories: "Curated lists and directories of self-hosted software.",
  "Operating Systems": "Hypervisors, NAS operating systems, and containerization platforms.",
  "Self-Hosted Apps": "Directories, catalogs, and discovery tools for finding self-hosted software.",
  YouTube: "Homelab, self-hosting, Linux, and networking YouTube channels.",
  Podcasts: "Homelab, self-hosting, and Linux podcasts to learn on the go.",
  Learning: "YouTube channels, blogs, courses, and tutorials.",
  Hardware: "Where to buy servers, networking gear, and components.",
  "Review Sites": "Hardware reviews, benchmarks, and tech analysis sites.",
};

const categories = ["Communities", "Directories", "Operating Systems", "Self-Hosted Apps", "YouTube", "Podcasts", "Learning", "Hardware", "Review Sites"];

// Prominent categories + dark/orange restyle (Joel, Dec 4, 2026): the category
// nav used to be a small sidebar list under the search bar and got lost.
// Now the nine categories are large cards ABOVE the search bar, and the page
// matches the approved mockup look used on /guides and the front page
// (dark #141110, orange #f97316, #201b18 cards). Header/footer darkening is
// page-scoped: the <style> tag unmounts with this page.
const pageStyles = `
  body { background: #141110 !important; }
  header, footer { background: rgba(20,17,16,.94) !important; border-color: #3a322c !important; color: #f3ede8 !important; }
  header .text-muted-foreground, footer .text-muted-foreground { color: #b8aca2 !important; }
  header button, footer button { color: #f3ede8 !important; }
  .hl-res { background: #141110; color: #f3ede8; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; flex: 1; }
  .hl-res * { box-sizing: border-box; }
  .hl-res-wrap { max-width: 1080px; margin: 0 auto; padding: 32px 20px 56px; }
  .hl-res h1 { font-size: 40px; line-height: 1.15; font-weight: 700; margin: 28px 0 6px; }
  .hl-res h1 b { color: #f97316; }
  .hl-res-sub { color: #b8aca2; margin: 0 0 26px; font-size: 17px; }
  .hl-res-cats { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 12px; margin: 0 0 28px; }
  .hl-res-cat { background: #201b18; border: 2px solid #3a322c; border-radius: 14px; padding: 18px; text-decoration: none; color: #f3ede8; display: flex; flex-direction: column; gap: 6px; }
  .hl-res-cat:hover { border-color: #f97316; }
  .hl-res-cat.active { background: linear-gradient(135deg, #431407, #1c1917); border-color: #f97316; }
  .hl-res-cat-top { display: flex; align-items: center; justify-content: space-between; }
  .hl-res-cat-top svg { width: 28px; height: 28px; color: #f97316; }
  .hl-res-cat-count { color: #f97316; font-size: 15px; font-weight: 700; }
  .hl-res-cat-name { font-size: 20px; font-weight: 700; line-height: 1.2; }
  .hl-res-cat-desc { color: #b8aca2; font-size: 14px; line-height: 1.4; }
  .hl-res-search { position: relative; margin: 0 0 30px; }
  .hl-res-search svg { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); width: 18px; height: 18px; color: #b8aca2; }
  .hl-res-search input { width: 100%; height: 52px; background: #201b18; border: 1px solid #3a322c; border-radius: 12px; color: #f3ede8; font-size: 16px; padding: 0 16px 0 44px; outline: none; }
  .hl-res-search input:focus { border-color: #f97316; }
  .hl-res-search input::placeholder { color: #8a7d71; }
  .hl-res h2 { font-size: 28px; line-height: 1.2; font-weight: 700; margin: 0 0 4px; }
  .hl-res-count { color: #f97316; font-size: 15px; font-weight: 600; vertical-align: middle; }
  .hl-res-desc { color: #b8aca2; margin: 0 0 18px; }
  .hl-res h3.hl-res-subcat { font-size: 20px; font-weight: 700; margin: 26px 0 14px; }
  .hl-res-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 12px; }
  .hl-res-card { background: #201b18; border: 1px solid #3a322c; border-radius: 12px; padding: 16px; text-decoration: none; color: #f3ede8; display: flex; flex-direction: column; gap: 8px; }
  .hl-res-card:hover { border-color: #f97316; }
  .hl-res-card-top { display: flex; align-items: center; justify-content: space-between; }
  .hl-res-card-top svg { width: 24px; height: 24px; color: #f97316; }
  .hl-res-badge { color: #fdba74; border: 1px solid #f97316; border-radius: 999px; padding: 2px 10px; font-size: 12px; font-weight: 600; }
  .hl-res-card-title { font-weight: 650; line-height: 1.35; display: flex; align-items: center; gap: 6px; }
  .hl-res-card-title svg { width: 13px; height: 13px; color: #b8aca2; flex-shrink: 0; }
  .hl-res-card-desc { color: #b8aca2; font-size: 14px; line-height: 1.45; }
  .hl-res-empty { text-align: center; padding: 48px 0; color: #b8aca2; }
  .hl-res-suggest { margin-top: 32px; border: 1px dashed #f97316; border-radius: 12px; padding: 18px; display: flex; align-items: center; gap: 16px; background: #201b18; }
  .hl-res-suggest svg { width: 22px; height: 22px; color: #f97316; flex-shrink: 0; }
  .hl-res-suggest h3 { margin: 0 0 4px; font-size: 17px; font-weight: 700; }
  .hl-res-suggest p { margin: 0; color: #b8aca2; font-size: 14px; }
  .hl-res-suggest a { color: #f97316; }
`;

function ResourceCard({ resource, zh = false }: { resource: Resource; zh?: boolean }) {
  const IconComponent = iconMap[resource.icon || "globe"] || Globe;
  return (
    <a
      key={resource.id}
      href={zh ? ZH_RESOURCE_URL_OVERRIDES[resource.id] ?? resource.url : resource.url}
      target="_blank"
      rel="noreferrer"
      className="hl-res-card"
      data-testid={`card-resource-${resource.id}`}
    >
      <div className="hl-res-card-top">
        <IconComponent />
        <span className="hl-res-badge" data-testid={`badge-category-${resource.id}`}>{zh ? categoryZh[resource.category] ?? resource.category : resource.category}</span>
      </div>
      <div className="hl-res-card-title" data-testid={`text-resource-title-${resource.id}`}>
        {resource.title}
        <ExternalLink />
      </div>
      <div className="hl-res-card-desc" data-testid={`text-resource-desc-${resource.id}`}>
        {zh ? ZH_RESOURCE_DESCRIPTIONS[resource.id] ?? resource.description : resource.description}
      </div>
    </a>
  );
}

export default function Resources({ lang = "en" }: { lang?: Lang }) {
  const zh = lang === "zh";
  const [search, setSearch] = useState("");
  const { category } = useParams<{ category?: string }>();
  const activeCategory = (category ? resourceCategories[category] : null) || "Communities";

  const { data: resources, isLoading } = useQuery<Resource[]>({
    queryKey: ["/api/resources"],
  });
  if (category && !resourceCategories[category]) return <NotFound />;

  const filtered = resources?.filter((r) => {
    const matchesSearch =
      search === "" ||
      r.title.toLowerCase().includes(search.toLowerCase()) ||
      r.description.toLowerCase().includes(search.toLowerCase()) ||
      (zh && (ZH_RESOURCE_DESCRIPTIONS[r.id] ?? "").includes(search));
    const matchesCategory = r.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  const categoryCounts = resources
    ? categories.reduce((acc, cat) => {
        acc[cat] = resources.filter((r) => r.category === cat).length;
        return acc;
      }, {} as Record<string, number>)
    : {};

  const subcategories = filtered ? [...new Set(filtered.map((r) => r.subcategory || ""))] : [];
  const hasSubcategories = subcategories.some((s) => s !== "");
  const grouped = hasSubcategories
    ? subcategories
        .filter((s) => s !== "")
        .map((sub) => ({
          label: sub,
          items: (filtered || []).filter((r) => r.subcategory === sub),
        }))
    : [];
  const ungrouped = hasSubcategories ? (filtered || []).filter((r) => !r.subcategory) : [];

  return (
    <div className="hl-res">
      <style>{pageStyles}</style>
      <div className="hl-res-wrap">
        <TinypcPromo lang={lang} />
        <h1 data-testid="text-resources-heading">
          {zh ? <>家庭实验室<b>目录</b></> : <>Homelab <b>Directory</b></>}
        </h1>
        <p className="hl-res-sub" data-testid="text-resources-description">
          {zh
            ? "为 homelab 爱好者精选的最佳工具、社区、指南与硬件来源。选择一个分类："
            : "A curated collection of the best tools, communities, guides, and hardware sources for homelabbers. Pick a category:"}
        </p>

        <nav className="hl-res-cats" data-testid="nav-resource-categories">
          {categories.map((cat) => {
            const CatIcon = categoryIcons[cat] || Globe;
            const isActive = activeCategory === cat;
            return (
              <Link
                key={cat}
                href={zh ? `/zh${categoryPath(cat)}` : categoryPath(cat)}
                className={`hl-res-cat${isActive ? " active" : ""}`}
                data-testid={`button-category-${cat.toLowerCase()}`}
              >
                <span className="hl-res-cat-top">
                  <CatIcon />
                  <span className="hl-res-cat-count">{categoryCounts[cat] ?? 0}</span>
                </span>
                <span className="hl-res-cat-name">{zh ? categoryZh[cat] ?? cat : cat}</span>
                <span className="hl-res-cat-desc">{zh ? categoryDescriptionsZh[cat] : categoryDescriptions[cat]}</span>
              </Link>
            );
          })}
        </nav>

        <div className="hl-res-search">
          <Search />
          <input
            placeholder={zh ? `搜索${categoryZh[activeCategory] ?? activeCategory}…` : `Search ${activeCategory}...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            data-testid="input-search-resources"
          />
        </div>

        <main>
          <h2 data-testid="text-category-heading">
            {zh ? categoryZh[activeCategory] ?? activeCategory : activeCategory}{" "}
            <span className="hl-res-count">{filtered ? filtered.length : categoryCounts[activeCategory] ?? 0} {zh ? "个条目" : "listings"}</span>
          </h2>
          <p className="hl-res-desc" data-testid="text-category-description">
            {zh ? categoryDescriptionsZh[activeCategory] : categoryDescriptions[activeCategory]}
          </p>

          {isLoading ? (
            <div className="hl-res-grid">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-[130px] w-full rounded-xl bg-[#201b18]" />
              ))}
            </div>
          ) : filtered && filtered.length > 0 ? (
            hasSubcategories ? (
              <div>
                {grouped.map((group) => (
                  <div key={group.label}>
                    <h3
                      className="hl-res-subcat"
                      data-testid={`text-subcategory-${group.label.toLowerCase().replace(/\s+/g, "-")}`}
                    >
                      {zh ? subcategoryZh[group.label] ?? group.label : group.label}
                    </h3>
                    <div className="hl-res-grid">
                      {group.items.map((resource) => (
                        <ResourceCard key={resource.id} resource={resource} zh={zh} />
                      ))}
                    </div>
                  </div>
                ))}
                {ungrouped.length > 0 && (
                  <div>
                    <h3 className="hl-res-subcat" data-testid="text-subcategory-the-rest">
                      {zh ? "其余" : "The Rest"}
                    </h3>
                    <div className="hl-res-grid">
                      {ungrouped.map((resource) => (
                        <ResourceCard key={resource.id} resource={resource} zh={zh} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="hl-res-grid">
                {filtered.map((resource) => (
                  <ResourceCard key={resource.id} resource={resource} zh={zh} />
                ))}
              </div>
            )
          ) : (
            <div className="hl-res-empty" data-testid="text-no-resources">
              {zh ? "没有找到与搜索匹配的条目。" : "No listings found matching your search."}
            </div>
          )}

          <div className="hl-res-suggest" data-testid="card-suggest-resource">
            <Mail />
            <div>
              <h3>{zh ? "少了什么？" : "Something missing?"}</h3>
              <p>
                {zh ? "如果你觉得缺少某个资源，或想推荐一个，请发送到 " : "If you feel that a resource is missing or you'd like to suggest one, please send it to "}
                <a href="mailto:info@homelabber.info">info@homelabber.info</a>
              </p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
