import type { Guide } from "@shared/schema";
import { zhGuideList } from "../shared/zh-guides";

export const escapeHtml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

// Escape text first. Only create known formatting tags; never interpret authored HTML.
function inline(text: string): string {
  const tokens: string[] = [];
  const token = (html: string) => {
    tokens.push(html);
    return `\u0000${tokens.length - 1}\u0000`;
  };
  const safe = escapeHtml(text.replace(/\u0000/g, ""));
  return safe
    .replace(/`([^`]+)`/g, (_, code) => token(`<code>${code}</code>`))
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
      if (!/^(https?:\/\/|\/(?!\/)|#)/i.test(href)) return label;
      return token(`<a href="${href}" rel="noreferrer">${label}</a>`);
    })
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/\u0000(\d+)\u0000/g, (_, index) => tokens[Number(index)]);
}

export function guideMarkdown(content: string): string {
  const output: string[] = [];
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) continue;
    if (line.startsWith("```")) {
      const code: string[] = [];
      while (++i < lines.length && !lines[i].startsWith("```")) code.push(lines[i]);
      output.push(`<pre><code>${escapeHtml(code.join("\n"))}</code></pre>`);
    } else if (/^\|.*\|$/.test(line)) {
      const rows: string[][] = [];
      do {
        const cells = lines[i].slice(1, -1).split("|").map(cell => cell.trim());
        if (!cells.every(cell => /^[-: ]+$/.test(cell))) rows.push(cells);
        i++;
      } while (i < lines.length && /^\|.*\|$/.test(lines[i]));
      i--;
      const header = rows.shift() || [];
      output.push(`<div class="overflow-x-auto"><table><thead><tr>${header.map(cell => `<th>${inline(cell)}</th>`).join("")}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(cell => `<td>${inline(cell)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`);
    } else if (/^#{1,4}\s/.test(line)) {
      const level = Math.max(2, line.match(/^#+/)![0].length);
      output.push(`<h${level}>${inline(line.replace(/^#+\s*/, ""))}</h${level}>`);
    } else if (/^(?:[-*]|\d+\.)\s/.test(line)) {
      const ordered = /^\d+\./.test(line);
      const pattern = ordered ? /^\d+\.\s+(.+)/ : /^[-*]\s+(.+)/;
      const items: string[] = [];
      while (i < lines.length && pattern.test(lines[i])) {
        items.push(`<li>${inline(lines[i].replace(pattern, "$1"))}</li>`);
        i++;
      }
      i--;
      const tag = ordered ? "ol" : "ul";
      output.push(`<${tag}>${items.join("")}</${tag}>`);
    } else {
      output.push(`<p>${inline(line)}</p>`);
    }
  }
  return output.join("\n");
}

// Promo box for the Mini-PC Buying Guide, SSR twin of
// client/src/components/tinypc-promo.tsx (approved Dec 14, 2026).
export function promoBoxHtml(zh: boolean): string {
  const heading = zh ? "🖥️ 正在选购迷你主机？" : "🖥️ Shopping for a mini PC?";
  const text = zh
    ? `并排比较 42 款机型——规格、升级上限，以及<strong style="color:#f3ede8">每周核查的最新价格</strong>。`
    : `Compare 42 models side by side — specs, upgrade limits, and <strong style="color:#f3ede8">current prices, checked weekly</strong>.`;
  const href = zh ? "https://tinypc.homelabber.info/zh/" : "https://tinypc.homelabber.info";
  const label = zh ? "迷你主机选购指南 →" : "Mini-PC Buying Guide →";
  return `<aside data-tinypc-promo style="box-sizing:border-box;border:1px solid #f97316;border-radius:12px;background:#1e1917;color:#f3ede8;padding:16px 18px;margin:16px 0 24px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 16px"><div style="min-width:200px;flex:1"><div style="font-size:16px;font-weight:700">${heading}</div><div style="font-size:14px;color:#b8aca2;margin-top:4px;line-height:1.45">${text}</div></div><a href="${href}" style="box-sizing:border-box;color:#f97316;border:1px solid #f97316;border-radius:999px;padding:8px 18px;font-size:14px;font-weight:600;text-decoration:none;white-space:nowrap">${label}</a></aside>`;
}

export type GuideHtmlInput = Pick<Guide, "slug" | "title" | "metaDescription" | "content"> & {
  updatedAt?: Date | string | null;
};

export function guideHtml(guide: GuideHtmlInput, lang: "en" | "zh" = "en"): string {
  const zh = lang === "zh";
  const self = zhGuideList.find((g) => g.slug === guide.slug);
  const related = [
        ...zhGuideList.filter((g) => g.slug !== guide.slug && g.category === self?.category),
        ...zhGuideList.filter((g) => g.slug !== guide.slug && g.category !== self?.category),
      ].slice(0, 3);
  const altLink = self
    ? (zh
        ? ` · <a href="/guides/${guide.slug}" hreflang="en" lang="en">English version</a>`
        : ` · <a href="/zh/guides/${guide.slug}" hreflang="zh-Hans" lang="zh-Hans">中文版</a>`)
    : "";
  const updated = guide.updatedAt ? new Date(guide.updatedAt) : null;
  return `<main class="mx-auto max-w-3xl px-4 py-12">
    <nav aria-label="${zh ? "站点导航" : "Site navigation"}"><a href="${zh ? "/zh" : "/"}">Homelabber.info</a> · <a href="${zh ? "/zh/guides" : "/guides"}">${zh ? "全部指南" : "All guides"}</a> · <a href="${zh ? "/zh/resources" : "/resources"}">${zh ? "目录" : "Directory"}</a>${altLink}</nav>
    ${promoBoxHtml(zh)}
    <article data-server-guide="${escapeHtml(guide.slug)}">
      <h1>${escapeHtml(guide.title)}</h1>
      <p>${escapeHtml(guide.metaDescription)}</p>
      ${updated ? `<p>${zh ? "更新于" : "Updated"} <time datetime="${updated.toISOString()}">${updated.toISOString().slice(0, 10)}</time></p>` : ""}
      ${guideMarkdown(guide.content)}
    </article>
    ${zh ? `<section aria-label="相关中文指南"><h2>继续阅读</h2><ul>${related.map((g) => `<li><a href="/zh/guides/${g.slug}">${escapeHtml(g.title)}</a></li>`).join("")}<li><a href="https://tinypc.homelabber.info/zh/">迷你主机选购指南 — 对比每一台迷你主机</a></li></ul></section>` : self ? `<section aria-label="Chinese version" lang="zh-Hans"><h2>中文版</h2><ul><li><a href="/zh/guides/${guide.slug}" hreflang="zh-Hans">${escapeHtml(self.title)}</a></li>${related.map((g) => `<li><a href="/zh/guides/${g.slug}" hreflang="zh-Hans">${escapeHtml(g.title)}</a></li>`).join("")}<li><a href="https://tinypc.homelabber.info/zh/">迷你主机选购指南 — 对比每一台迷你主机</a></li></ul></section>` : ""}
    <nav aria-label="${zh ? "更多阅读" : "More reading"}"><a href="${zh ? "/zh/guides" : "/guides"}">${zh ? "更多家庭实验室指南" : "More homelab guides"}</a> · <a href="${zh ? "/zh/resources" : "/resources"}">${zh ? "浏览目录" : "Browse directory"}</a> · <a href="https://status.homelabber.info">${zh ? "状态" : "Status"}</a></nav>
  </main>`;
}
