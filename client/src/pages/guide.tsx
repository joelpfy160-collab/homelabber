import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import type { Guide } from "@shared/schema";
import type { Lang } from "@/lib/i18n";
import { ZH_GUIDES, zhGuideList } from "@shared/zh-guides";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, ArrowRight, Calendar } from "lucide-react";
import { useEffect } from "react";
import DOMPurify from "dompurify";
import { TinypcPromo } from "@/components/tinypc-promo";

function renderMarkdown(content: string) {
  const lines = content.split("\n");
  const elements: JSX.Element[] = [];
  let inTable = false;
  let tableRows: string[][] = [];
  let tableHeaders: string[] = [];
  let inCodeBlock = false;
  let codeLines: string[] = [];
  let codeLanguage = "";
  let listItems: string[] = [];
  let listType: "ul" | "ol" | null = null;
  let key = 0;

  const flushList = () => {
    if (listItems.length === 0) return;
    const items = listItems.map((item, i) => (
      <li key={i} dangerouslySetInnerHTML={{ __html: inlineFormat(item) }} />
    ));
    if (listType === "ol") {
      elements.push(<ol key={key++} className="list-decimal pl-6 my-3 space-y-1 text-muted-foreground">{items}</ol>);
    } else {
      elements.push(<ul key={key++} className="list-disc pl-6 my-3 space-y-1 text-muted-foreground">{items}</ul>);
    }
    listItems = [];
    listType = null;
  };

  const flushTable = () => {
    if (tableHeaders.length === 0) return;
    elements.push(
      <div key={key++} className="overflow-x-auto my-6">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="border-b-2 border-border">
              {tableHeaders.map((h, i) => (
                <th key={i} className="text-left p-2 font-semibold">{h.trim()}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tableRows.map((row, ri) => (
              <tr key={ri} className="border-b border-border">
                {row.map((cell, ci) => (
                  <td key={ci} className="p-2 text-muted-foreground" dangerouslySetInnerHTML={{ __html: inlineFormat(cell.trim()) }} />
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
    tableHeaders = [];
    tableRows = [];
    inTable = false;
  };

  function inlineFormat(text: string): string {
    const raw = text
      .replace(/\*\*(.+?)\*\*/g, '<strong class="text-foreground font-semibold">$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/`(.+?)`/g, '<code class="bg-muted px-1.5 py-0.5 rounded text-sm font-mono">$1</code>')
      .replace(/\[(.+?)\]\((.+?)\)/g, (_m, label, href) =>
        href.startsWith("/")
          ? `<a href="${href}" class="text-primary hover:underline">${label}</a>`
          : `<a href="${href}" class="text-primary hover:underline" target="_blank" rel="noreferrer">${label}</a>`,
      );
    return DOMPurify.sanitize(raw, {
      ALLOWED_TAGS: ["strong", "em", "code", "a"],
      ALLOWED_ATTR: ["href", "class", "target", "rel"],
    });
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.startsWith("```")) {
      if (inCodeBlock) {
        elements.push(
          <pre key={key++} className="bg-muted rounded-lg p-4 my-4 overflow-x-auto text-sm font-mono">
            <code>{codeLines.join("\n")}</code>
          </pre>
        );
        codeLines = [];
        inCodeBlock = false;
      } else {
        flushList();
        flushTable();
        inCodeBlock = true;
        codeLanguage = line.slice(3).trim();
      }
      continue;
    }

    if (inCodeBlock) {
      codeLines.push(line);
      continue;
    }

    if (line.startsWith("|") && line.endsWith("|")) {
      const cells = line.split("|").filter(Boolean);
      if (cells.every(c => c.trim().match(/^[-:]+$/))) {
        continue;
      }
      if (!inTable) {
        flushList();
        inTable = true;
        tableHeaders = cells;
      } else {
        tableRows.push(cells);
      }
      continue;
    } else if (inTable) {
      flushTable();
    }

    if (line.match(/^#{1,4}\s/)) {
      flushList();
      const level = line.match(/^(#+)/)?.[1].length || 1;
      const text = line.replace(/^#+\s*/, "");
      const formattedText = inlineFormat(text);
      if (level === 2) {
        elements.push(<h2 key={key++} className="text-2xl font-bold mt-10 mb-4" dangerouslySetInnerHTML={{ __html: formattedText }} />);
      } else if (level === 3) {
        elements.push(<h3 key={key++} className="text-xl font-semibold mt-8 mb-3" dangerouslySetInnerHTML={{ __html: formattedText }} />);
      } else if (level === 4) {
        elements.push(<h4 key={key++} className="text-lg font-semibold mt-6 mb-2" dangerouslySetInnerHTML={{ __html: formattedText }} />);
      }
      continue;
    }

    const ulMatch = line.match(/^[-*]\s+(.+)/);
    const olMatch = line.match(/^\d+\.\s+(.+)/);
    if (ulMatch) {
      if (listType === "ol") flushList();
      listType = "ul";
      listItems.push(ulMatch[1]);
      continue;
    }
    if (olMatch) {
      if (listType === "ul") flushList();
      listType = "ol";
      listItems.push(olMatch[1]);
      continue;
    }

    flushList();

    if (line.trim() === "") {
      continue;
    }

    elements.push(
      <p key={key++} className="text-muted-foreground my-3 leading-relaxed" dangerouslySetInnerHTML={{ __html: inlineFormat(line) }} />
    );
  }

  flushList();
  flushTable();

  return elements;
}

export default function GuidePage({ lang = "en" }: { lang?: Lang }) {
  const zh = lang === "zh";
  const params = useParams<{ slug: string }>();
  const zhGuide = zh && params.slug ? ZH_GUIDES[params.slug] : undefined;

  const { data: enGuide, isLoading: enLoading, error } = useQuery<Guide>({
    queryKey: [`/api/guides/${params.slug}`],
    enabled: !zh && !!params.slug,
  });

  const { data: allGuides = [] } = useQuery<Guide[]>({
    queryKey: ["/api/guides"],
    enabled: !zh,
  });

  const guide = zh
    ? zhGuide && {
        slug: zhGuide.slug,
        title: zhGuide.title,
        metaDescription: zhGuide.metaDescription,
        category: zhGuide.category,
        content: zhGuide.content,
        updatedAt: zhGuide.updatedAt,
      }
    : enGuide;
  const isLoading = !zh && enLoading;
  const guidesHref = zh ? "/zh/guides" : "/guides";

  const related = !guide
    ? []
    : zh
      ? [
          ...zhGuideList.filter((g) => g.slug !== guide.slug && g.category === guide.category),
          ...zhGuideList.filter((g) => g.slug !== guide.slug && g.category !== guide.category),
        ].slice(0, 3)
      : [
          ...allGuides.filter((g) => g.slug !== guide.slug && g.category === guide.category),
          ...allGuides.filter((g) => g.slug !== guide.slug && g.category !== guide.category),
        ].slice(0, 3);

  if (isLoading) {
    return (
      <div className="flex-1 mx-auto max-w-3xl px-4 py-12">
        <Skeleton className="h-8 w-3/4 mb-4" />
        <Skeleton className="h-4 w-1/2 mb-8" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if ((!zh && error) || !guide) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8">
        <h1 className="text-2xl font-bold mb-4">{zh ? "未找到指南" : "Guide Not Found"}</h1>
        <p className="text-muted-foreground mb-6">{zh ? "你查找的指南不存在，或尚未翻译。" : "The guide you're looking for doesn't exist."}</p>
        <Link href={guidesHref}>
          <Button variant="outline">
            <ArrowLeft className="w-4 h-4 mr-2" />
            {zh ? "返回指南列表" : "Back to Guides"}
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="flex-1">
      <article className="mx-auto max-w-3xl px-4 py-12" data-testid="guide-article">
        <Link href={guidesHref}>
          <Button variant="ghost" size="sm" className="mb-6" data-testid="link-back-guides">
            <ArrowLeft className="w-4 h-4 mr-2" />
            {zh ? "全部指南" : "All Guides"}
          </Button>
        </Link>

        <TinypcPromo lang={lang} />

        <Badge variant="secondary" className="mb-4">
          {guide.category}
        </Badge>

        <h1 className="text-3xl md:text-4xl font-bold mb-4" data-testid="text-guide-title">
          {guide.title}
        </h1>

        <p className="text-muted-foreground mb-2" data-testid="text-guide-description">
          {guide.metaDescription}
        </p>

        {guide.updatedAt && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-8">
            <Calendar className="w-4 h-4" />
            <span>{zh ? "更新于 " : "Updated "}{new Date(guide.updatedAt).toLocaleDateString(zh ? "zh-CN" : "en-US", { year: "numeric", month: "long", day: "numeric" })}</span>
          </div>
        )}

        <hr className="my-6" />

        <div className="prose-custom" data-testid="guide-content">
          {renderMarkdown(guide.content)}
        </div>

        <hr className="my-10" />

        {related.length > 0 && (
          <div className="mb-10" data-testid="related-guides">
            <h2 className="text-xl font-bold mb-4">{zh ? "继续阅读" : "Keep reading"}</h2>
            <div className="grid gap-4">
              {related.map((g) => (
                <Link key={g.slug} href={zh ? `/zh/guides/${g.slug}` : `/guides/${g.slug}`}>
                  <Card className="h-full cursor-pointer hover-elevate" data-testid={`card-related-${g.slug}`}>
                    <CardContent className="p-5">
                      <Badge variant="secondary" className="mb-2">
                        {g.category}
                      </Badge>
                      <h3 className="font-semibold mb-1">{g.title}</h3>
                      <p className="text-sm text-muted-foreground mb-2">{g.metaDescription}</p>
                      <span className="inline-flex items-center gap-1 text-sm text-primary">
                        {zh ? "阅读这篇指南" : "Read this guide"}
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
            {zh && (
              <a href="https://tinypc.homelabber.info/zh/" className="block mt-4" data-testid="card-related-tinypc-zh">
                <Card className="h-full cursor-pointer hover-elevate">
                  <CardContent className="p-5">
                    <Badge variant="secondary" className="mb-2">迷你主机选购指南</Badge>
                    <h3 className="font-semibold mb-1">对比每一台迷你主机</h3>
                    <p className="text-sm text-muted-foreground mb-2">42 款迷你主机一张表对比——规格、价格与四类 5 星评分。</p>
                    <span className="inline-flex items-center gap-1 text-sm text-primary">
                      打开选购指南
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </CardContent>
                </Card>
              </a>
            )}
          </div>
        )}

        <div className="text-center">
          <p className="text-muted-foreground mb-4">{zh ? "这篇指南对你有帮助吗？" : "Found this guide helpful?"}</p>
          <div className="flex gap-3 justify-center">
            <Link href={guidesHref}>
              <Button variant="outline">{zh ? "阅读更多指南" : "Read More Guides"}</Button>
            </Link>
            <Link href={zh ? "/zh/resources" : "/resources"}>
              <Button>{zh ? "浏览目录" : "Browse Directory"}</Button>
            </Link>
          </div>
        </div>
      </article>
    </div>
  );
}
