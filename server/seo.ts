import { storage } from "./storage";
import { resourceCategories } from "../shared/resource-categories";
import { guideHtml, promoBoxHtml } from "./guide-html";
import { ZH_GUIDES, zhGuideList } from "../shared/zh-guides";
import { GUIDE_TOPICS } from "../shared/guide-topics";

const origin = "https://homelabber.info";

const categoryZhNames: Record<string, string> = {
  Communities: "社区", Directories: "目录索引", "Operating Systems": "操作系统",
  "Self-Hosted Apps": "自托管应用", YouTube: "YouTube", Podcasts: "播客",
  Learning: "学习", Hardware: "硬件", "Review Sites": "评测网站",
};

// Simplified Chinese pilot: /zh, /zh/guides and translated guides under
// /zh/guides/<slug> (see shared/zh-guides.ts). English paths with a Chinese
// equivalent (and vice versa) get hreflang en / zh-Hans / x-default pairs.
function alternatePair(path: string): { en: string; zh: string } | null {
  if (path === "/" || path === "/zh") return { en: "/", zh: "/zh" };
  if (path === "/guides" || path === "/zh/guides") return { en: "/guides", zh: "/zh/guides" };
  if (path === "/resources" || path === "/zh/resources") return { en: "/resources", zh: "/zh/resources" };
  const resEn = path.match(/^\/resources\/([^/]+)$/);
  if (resEn && resourceCategories[resEn[1]]) return { en: path, zh: `/zh${path}` };
  const resZh = path.match(/^\/zh\/resources\/([^/]+)$/);
  if (resZh && resourceCategories[resZh[1]]) return { en: path.slice(3), zh: path };
  const en = path.match(/^\/guides\/([^/]+)$/);
  if (en && ZH_GUIDES[en[1]]) return { en: path, zh: `/zh/guides/${en[1]}` };
  const zh = path.match(/^\/zh\/guides\/([^/]+)$/);
  if (zh && ZH_GUIDES[zh[1]]) return { en: `/guides/${zh[1]}`, zh: path };
  return null;
}

export async function pageMetadata(rawUrl: string) {
  const url = new URL(rawUrl, origin);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const isZh = path === "/zh" || path.startsWith("/zh/");
  const category = path.startsWith("/resources/")
    ? resourceCategories[path.slice(11)]
    : path.startsWith("/zh/resources/")
      ? resourceCategories[path.slice(14)]
      : undefined;
  let title = isZh ? "未找到页面" : "Page Not Found";
  let description = isZh ? "该页面不存在。" : "This page is not available.";
  let status = 404;
  let type = "website";
  let schema: Record<string, unknown> | null = null;
  const canonical = origin + path;
  const pages: Record<string, [string, string]> = {
    "/": ["Homelab Resources & Self-Hosted Tools", "Discover curated homelab tools, operating systems, hardware, and practical guides for building your home server."],
    "/resources": ["Homelab Directory", "Browse the curated directory of homelab communities, software, hardware, and learning links by category."],
    "/awesome-homelab": ["Homelab Directory", "Explore our complete collection of curated homelab software, communities, hardware, tutorials, and channels."],
    "/guides": ["Homelab Guides & Comparisons", "Compare homelab platforms, plan your hardware, and learn to run self-hosted services with practical guides."],
    "/resources/youtube": ["Best Homelab YouTube Channels", "The best YouTube channels about homelabbing — Lawrence Systems, NetworkChuck, Techno Tim and 46 more, with what each channel covers."],
    "/zh": ["家庭实验室资源与自托管工具", "探索精选的家庭实验室工具、操作系统、硬件和实用指南，打造你的家庭服务器。"],
    "/zh/guides": ["家庭实验室指南与对比", "对比家庭实验室平台、规划硬件，并通过实用指南学习运行自托管服务。"],
    "/zh/resources": ["家庭实验室目录", "按分类浏览精选目录：家庭实验室社区、软件、硬件与学习链接。"],
  };
  if (pages[path]) {
    [title, description] = pages[path];
    status = 200;
  } else if (category) {
    title = isZh ? `家庭实验室${categoryZhNames[category] ?? category}资源` : `${category} for Your Homelab`;
    description = isZh
      ? `浏览为家庭实验室精选的${categoryZhNames[category] ?? category}资源，附说明与链接，帮你做出选择。`
      : `Browse curated ${category.toLowerCase()} resources for your homelab, with descriptions and links to help you choose.`;
    status = 200;
  } else if (path.startsWith("/zh/guides/")) {
    const guide = ZH_GUIDES[decodeURIComponent(path.slice(11))];
    if (guide) {
      title = guide.title;
      description = guide.metaDescription;
      status = 200;
      type = "article";
      schema = {
        "@context": "https://schema.org", "@type": "Article",
        headline: guide.title, description, mainEntityOfPage: canonical, url: canonical,
        inLanguage: "zh-Hans",
        image: `${origin}/homelabber-workshop-logo.png`,
        datePublished: guide.createdAt ?? undefined,
        dateModified: guide.updatedAt ?? undefined,
        publisher: { "@type": "Organization", name: "Homelabber.info", url: origin },
      };
    }
  } else if (path.startsWith("/guides/")) {
    const guide = await storage.getGuideBySlug(decodeURIComponent(path.slice(8)));
    if (guide) {
      title = guide.title;
      description = guide.metaDescription;
      status = 200;
      type = "article";
      schema = {
        "@context": "https://schema.org", "@type": "Article",
        headline: guide.title, description, mainEntityOfPage: canonical, url: canonical,
        inLanguage: "en",
        image: `${origin}/homelabber-workshop-logo.png`,
        datePublished: guide.createdAt?.toISOString(),
        dateModified: guide.updatedAt?.toISOString(),
        publisher: { "@type": "Organization", name: "Homelabber.info", url: origin },
      };
    }
  } else if (path === "/weekly") {
    status = 410;
    title = "Page Removed";
    description = "This page has been removed. Browse our homelab guides and directory instead.";
  } else if (path.startsWith("/admin")) {
    status = 200;
    title = "Administration";
    description = "Homelabber.info administration.";
  }
  if (path === "/guides" || path === "/zh/guides" || path === "/resources" || path === "/zh/resources" || path === "/awesome-homelab" || category) {
    const items = path === "/guides"
      ? (await storage.getGuides()).map(g => ({ name: g.title, url: `${origin}/guides/${g.slug}` }))
      : path === "/zh/guides"
        ? zhGuideList.map(g => ({ name: g.title, url: `${origin}/zh/guides/${g.slug}` }))
        : (await storage.getResources()).filter(r => !category || r.category === category).map(r => ({ name: r.title, url: r.url }));
    schema = {
      "@context": "https://schema.org", "@type": "ItemList", name: title,
      url: canonical, numberOfItems: items.length, inLanguage: isZh ? "zh-Hans" : "en",
      itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, ...item })),
    };
  }
  if (path === "/" || path === "/zh") schema = { "@context": "https://schema.org", "@type": "WebSite", name: "Homelabber.info", url: canonical, inLanguage: isZh ? "zh-Hans" : "en" };
  const pair = status === 200 ? alternatePair(path) : null;
  const alternates = pair
    ? [
        { hreflang: "en", href: origin + pair.en },
        { hreflang: "zh-Hans", href: origin + pair.zh },
        { hreflang: "x-default", href: origin + pair.en },
      ]
    : [];
  return { title: `${title} | Homelabber.info`, description, canonical, type, schema, status,
    lang: isZh ? "zh-Hans" : "en", locale: isZh ? "zh_CN" : "en_US", alternates,
    noindex: status !== 200 || path.startsWith("/admin"), image: `${origin}/homelabber-workshop-logo.png` };
}

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function renderPageMetadata(template: string, url: string) {
  const meta = await pageMetadata(url);
  const tags = [
    `<title>${escape(meta.title)}</title>`,
    `<link rel="canonical" href="${escape(meta.canonical)}">`,
    ...meta.alternates.map(alt => `<link rel="alternate" hreflang="${alt.hreflang}" href="${escape(alt.href)}">`),
    `<meta name="description" content="${escape(meta.description)}">`,
    `<meta name="robots" content="${meta.noindex ? "noindex, follow" : "index, follow"}">`,
    ...Object.entries({ title: meta.title, description: meta.description, url: meta.canonical, type: meta.type, image: meta.image, site_name: "Homelabber.info", locale: meta.locale })
      .map(([key, value]) => `<meta property="og:${key}" content="${escape(value)}">`),
    ...Object.entries({ card: "summary_large_image", title: meta.title, description: meta.description, image: meta.image })
      .map(([key, value]) => `<meta name="twitter:${key}" content="${escape(value)}">`),
    ...(meta.schema ? [`<script id="page-schema" type="application/ld+json">${JSON.stringify(meta.schema).replace(/</g, "\\u003c")}</script>`] : []),
  ].join("\n");
  let html = template.replace(/<html lang="[^"]*">/i, `<html lang="${meta.lang}">`)
    .replace(/<title>[\s\S]*?<\/title>/gi, "")
    .replace(/<meta\s+(?:name|property)="(?:description|keywords|robots|og:[^"]*|twitter:[^"]*)"[^>]*>/gi, "")
    .replace(/<link\s+rel="canonical"[^>]*>/gi, "")
    .replace(/<link\s+rel="alternate"\s+hreflang="[^"]*"[^>]*>/gi, "")
    .replace(/<script[^>]*type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace("</head>", `${tags}\n</head>`);
  if (meta.type === "article" && meta.status === 200) {
    const path = new URL(url, origin).pathname.replace(/\/+$/, "");
    if (path.startsWith("/zh/guides/")) {
      const guide = ZH_GUIDES[decodeURIComponent(path.slice(11))];
      if (guide) {
        // No initial-guide JSON seed: the client reads zh content statically,
        // and seeding under the English API key would poison that cache.
        html = html.replace('<div id="root"></div>', () =>
          `<div id="root">${guideHtml(guide, "zh")}</div>`);
      }
    } else {
      const slug = decodeURIComponent(path.slice(8));
      const guide = await storage.getGuideBySlug(slug);
      if (guide) {
        const data = JSON.stringify(guide).replace(/</g, "\\u003c");
        html = html.replace('<div id="root"></div>', () =>
          `<div id="root">${guideHtml(guide)}</div><script id="initial-guide" type="application/json">${data}</script>`);
      }
    }
  }
  if (meta.type !== "article" && meta.status === 200) {
    // Crawlable SSR fallback nav for JS-shell pages (home, guides, resources):
    // real anchors incl. the Chinese section, replaced by React on load.
    const path = new URL(url, origin).pathname.replace(/\/+$/, "") || "/";
    const zh = path === "/zh" || path.startsWith("/zh/");
    let list = "";
    if (path === "/" || path === "/zh") {
      const en = await storage.getGuides();
      const bySlug = new Map(en.map((g) => [g.slug, g.title]));
      list = GUIDE_TOPICS.map((topic) => {
        const items = topic.slugs.map((slug) => {
          const title = zh ? ZH_GUIDES[slug]?.title : bySlug.get(slug);
          if (!title) return "";
          const href = zh ? `/zh/guides/${slug}` : `/guides/${slug}`;
          return `<li><a href="${href}" style="color:#f3ede8">${escape(title)}</a></li>`;
        }).join("");
        return `<section><h2>${escape(zh ? topic.zhTitle : topic.title)} <span style="color:#f97316">${topic.slugs.length}${zh ? " 篇指南" : " guides"}</span></h2><p>${escape(zh ? topic.zhDescription : topic.description)}</p><ul>${items}</ul></section>`;
      }).join("");
    } else if (path === "/guides" || path === "/zh/guides") {
      // Searchable index in React; SSR fallback keeps every guide link
      // crawlable under its topic heading.
      const en = await storage.getGuides();
      const bySlug = new Map(en.map((g) => [g.slug, g.title]));
      const grouped = new Set(GUIDE_TOPICS.flatMap((t) => t.slugs));
      const section = (heading: string, slugs: string[]) => {
        const items = slugs.map((slug) => {
          const title = zh ? ZH_GUIDES[slug]?.title : bySlug.get(slug);
          if (!title) return "";
          const href = zh ? `/zh/guides/${slug}` : `/guides/${slug}`;
          const alt = !zh && ZH_GUIDES[slug] ? ` · <a href="/zh/guides/${slug}" hreflang="zh-Hans" lang="zh-Hans">中文版</a>` : "";
          return `<li><a href="${href}" style="color:#f3ede8">${escape(title)}</a>${alt}</li>`;
        }).join("");
        return items ? `<section><h2>${escape(heading)}</h2><ul>${items}</ul></section>` : "";
      };
      list = GUIDE_TOPICS.map((t) => section(zh ? t.zhTitle : t.title, t.slugs)).join("")
        + section(zh ? "更多指南" : "More Guides", en.filter((g) => !grouped.has(g.slug)).map((g) => g.slug));
    }
    const isDirectory = path === "/guides" || path === "/zh/guides" || path === "/resources" || path === "/zh/resources" || path.startsWith("/resources/") || path.startsWith("/zh/resources/");
    const isHome = path === "/" || path === "/zh";
    const promo = isDirectory || isHome ? promoBoxHtml(zh) : "";
    const nav = `<main style="background:#141110;color:#f3ede8;font-family:system-ui,sans-serif;padding:2rem 1rem"><nav aria-label="${zh ? "站点导航" : "Site navigation"}"><a href="/" style="color:#f97316">Homelabber.info</a> · <a href="/guides" style="color:#f3ede8">Guides</a> · <a href="/resources" style="color:#f3ede8">Directory</a> · <a href="/zh" hreflang="zh-Hans" lang="zh-Hans" style="color:#f3ede8">中文版</a> · <a href="/zh/guides" hreflang="zh-Hans" lang="zh-Hans" style="color:#f3ede8">中文指南</a> · <a href="/zh/resources" hreflang="zh-Hans" lang="zh-Hans" style="color:#f3ede8">中文目录</a> · <a href="https://tinypc.homelabber.info/zh/" hreflang="zh-CN" lang="zh-Hans" style="color:#f3ede8">迷你主机选购指南</a> · <a href="https://status.homelabber.info" style="color:#f3ede8">Status</a></nav>${promo}<h1>${escape(meta.title)}</h1><p>${escape(meta.description)}</p>${list}</main>`;
    html = html.replace('<div id="root"></div>', () => `<div id="root">${nav}</div>`);
  }
  return { html, status: meta.status };
}
