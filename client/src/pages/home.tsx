import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import type { Guide } from "@shared/schema";
import type { Lang } from "@/lib/i18n";
import { ZH_GUIDES, zhGuideList } from "@shared/zh-guides";
import { TinypcPromo } from "@/components/tinypc-promo";
import { GUIDE_TOPICS } from "@shared/guide-topics";

// Simpler front page applied Dec 4, 2026 from Joel's approved mockup
// (frontpage-mockup.html): one clear hero, small Mini-PC promo box, five guide
// group cards, featured guide. The sections Joel cut are no longer
// rendered here; no data/files deleted.


// Page-scoped styles reproducing the approved mockup, same approach as
// guides.tsx: header/footer rules only apply while this page is mounted.
const pageStyles = `
  body { background: #141110 !important; }
  header, footer { background: rgba(20,17,16,.94) !important; border-color: #3a322c !important; color: #f3ede8 !important; }
  header .text-muted-foreground, footer .text-muted-foreground { color: #b8aca2 !important; }
  header button, footer button { color: #f3ede8 !important; }
  .hl-home { background: #141110; color: #f3ede8; font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; line-height: 1.5; flex: 1; }
  .hl-home * { box-sizing: border-box; }
  .hl-home a { color: inherit; text-decoration: none; }
  .hl-home-wrap { max-width: 1080px; margin: 0 auto; padding: 0 20px; }
  .hl-home-hero { text-align: center; padding: 72px 0 56px; }
  .hl-home-hero h1 { font-size: 52px; line-height: 1.1; letter-spacing: -1px; font-weight: 700; margin: 0 0 18px; }
  .hl-home-hero h1 span { color: #f97316; }
  .hl-home-hero p { font-size: 20px; color: #c9bcb2; max-width: 640px; margin: 0 auto 32px; }
  .hl-home-btns { display: flex; gap: 14px; justify-content: center; flex-wrap: wrap; }
  .hl-home-btn { display: inline-block; padding: 14px 28px; border-radius: 999px; font-size: 17px; font-weight: 700; }
  .hl-home-btn-outline { border: 2px solid #f97316; color: #f97316 !important; }
  .hl-home-btn-outline:hover { background: rgba(249,115,22,0.12); }
  .hl-home section { margin-bottom: 56px; }
  .hl-home h2 { font-size: 28px; letter-spacing: -0.5px; font-weight: 700; margin: 0 0 6px; }
  .hl-home h2 .count { color: #f97316; font-size: 18px; font-weight: 700; margin-left: 8px; }
  .hl-home-sub { color: #c9bcb2; margin: 0 0 20px; }
  .hl-home-pill { display: inline-block; padding: 16px 34px; border-radius: 999px; font-weight: 700; font-size: 19px; border: 2px solid #f97316; color: #f97316 !important; }
  .hl-home-pill:hover { background: rgba(249,115,22,0.12); }
  .hl-home-pill-big { padding: 16px 34px; font-size: 19px; }
  /* Keep button/pill colors identical after they've been clicked (:visited) */
  .hl-home a.hl-home-btn-outline:visited, .hl-home a.hl-home-btn-outline:active, .hl-home a.hl-home-btn-outline:focus { color: #f97316 !important; border-color: #f97316; }
  .hl-home a.hl-home-pill:visited, .hl-home a.hl-home-pill:active, .hl-home a.hl-home-pill:focus { color: #f97316 !important; border-color: #f97316; }
  .hl-home a.hl-home-card:visited, .hl-home a.hl-home-featured:visited { color: #f3ede8; }
  .hl-home-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 16px; }
  .hl-home-card { display: block; background: #201b18; border: 1px solid #3a322c; border-radius: 14px; padding: 22px; }
  .hl-home-card:hover { border-color: #f97316; }
  .hl-home-card h3 { font-size: 20px; font-weight: 700; margin: 0 0 6px; }
  .hl-home-card h3 .count { color: #f97316; font-size: 15px; font-weight: 700; margin-left: 6px; }
  .hl-home-card p { color: #c9bcb2; font-size: 15px; margin: 0 0 14px; }
  .hl-home-card .read { color: #f97316; font-weight: 700; font-size: 15px; }
  .hl-home-featured { display: block; background: #201b18; border: 1px solid #3a322c; border-left: 6px solid #f97316; border-radius: 14px; padding: 28px; }
  .hl-home-featured:hover { border-color: #f97316; }
  .hl-home-featured .kicker { color: #f97316; font-weight: 700; font-size: 13px; text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 8px; }
  .hl-home-featured h3 { font-size: 26px; font-weight: 700; margin: 0 0 8px; }
  .hl-home-featured p { color: #c9bcb2; margin: 0 0 14px; max-width: 720px; }
  .hl-home-featured .read { color: #f97316; font-weight: 700; }

  .hl-home-topic { margin-bottom: 40px; }
  .hl-home-topic-head { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
  .hl-home-topic-head h3 { font-size: 24px; font-weight: 700; margin: 0; }
  .hl-home-topic-head h3 .count { color: #f97316; font-size: 15px; font-weight: 700; margin-left: 8px; }
  .hl-home-guide { display: flex; flex-direction: column; justify-content: space-between; gap: 10px; min-height: 92px; background: #201b18; border: 1px solid #3a322c; border-radius: 12px; padding: 16px; }
  .hl-home-guide:hover { border-color: #f97316; }
  .hl-home-guide span { font-weight: 650; line-height: 1.35; }
  .hl-home-guide em { color: #f97316; font-style: normal; font-size: 14px; font-weight: 600; }
  .hl-home a.hl-home-guide:visited { color: #f3ede8; }
  @media (max-width: 640px) {
    .hl-home-hero { padding: 48px 0 40px; }
    .hl-home-hero h1 { font-size: 38px; }
    .hl-home-hero p { font-size: 18px; }
  }
`;

export default function Home({ lang = "en" }: { lang?: Lang }) {
  const zh = lang === "zh";
  const { data: featured } = useQuery<Guide>({
    queryKey: ["/api/featured-guide"],
  });
  const { data: guides = [] } = useQuery<Guide[]>({
    queryKey: ["/api/guides"],
    enabled: !zh,
  });
  const titleBySlug = new Map<string, string>(
    zh
      ? Object.values(ZH_GUIDES).map((g) => [g.slug, g.title])
      : guides.map((g) => [g.slug, g.title]),
  );
  const topicSections = GUIDE_TOPICS.map((topic) => ({
    ...topic,
    shown: topic.slugs
      .map((slug) => ({ slug, title: titleBySlug.get(slug) }))
      .filter((g): g is { slug: string; title: string } => Boolean(g.title)),
  })).filter((topic) => topic.shown.length > 0);
  // Chinese homepage features a translated guide: the rotating featured guide
  // when it has a translation, otherwise the top translated guide.
  const zhFeatured = featured && ZH_GUIDES[featured.slug] ? ZH_GUIDES[featured.slug] : zhGuideList[0];
  const featuredCard = zh
    ? zhFeatured && { href: `/zh/guides/${zhFeatured.slug}`, title: zhFeatured.title, description: zhFeatured.metaDescription }
    : featured && { href: `/guides/${featured.slug}`, title: featured.title, description: featured.metaDescription };

  return (
    <div className="hl-home">
      <style>{pageStyles}</style>
      <div className="hl-home-wrap">
        <div className="hl-home-hero">
          <h1 data-testid="text-hero-heading">
            {zh ? <>家庭实验室指南，<span>没有废话。</span></> : <>Homelab guides, <span>without the fluff.</span></>}
          </h1>
          <p data-testid="text-hero-description">
            {zh
              ? "家庭实验室指南与精选资源目录——让你动手搭建、折腾、学习。"
              : "Homelab guides and a curated directory of the best homelab resources — so you can build it, break it, and learn."}
          </p>
          <div className="hl-home-btns">
            <Link
              href={zh ? "/zh/guides" : "/guides"}
              className="hl-home-btn hl-home-btn-outline"
              data-testid="link-all-guides-top"
            >
              {zh ? "浏览指南" : "Browse Guides"}
            </Link>
            <Link
              href={zh ? "/zh/resources" : "/resources"}
              className="hl-home-btn hl-home-btn-outline"
              data-testid="button-directory"
            >
              {zh ? "目录" : "Directory"}
            </Link>
          </div>
        </div>

        <TinypcPromo lang={lang} />

        <section>
          <h2 data-testid="text-guides-heading">
            {zh ? "按主题浏览指南" : "Guides by topic"}<span className="count">{zh ? "38 篇指南" : "38 guides"}</span>
          </h2>
          <p className="hl-home-sub">{zh ? "选择你想做的事情。" : "Pick what you're trying to do."}</p>
          {topicSections.map((topic) => (
            <div key={topic.id} className="hl-home-topic" data-testid={`section-topic-${topic.id}`}>
              <div className="hl-home-topic-head">
                <h3>
                  {zh ? topic.zhTitle : topic.title}
                  <span className="count">{zh ? `${topic.slugs.length} 篇指南` : `${topic.slugs.length} guides`}</span>
                </h3>
              </div>
              <p className="hl-home-sub">{zh ? topic.zhDescription : topic.description}</p>
              <div className="hl-home-grid">
                {topic.shown.map((guide) => (
                  <Link
                    key={guide.slug}
                    href={zh ? `/zh/guides/${guide.slug}` : `/guides/${guide.slug}`}
                    className="hl-home-guide"
                    data-testid={`card-guide-${guide.slug}`}
                  >
                    <span>{guide.title}</span>
                    <em>{zh ? "阅读指南 →" : "Read guide →"}</em>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </section>

        {featuredCard && (
          <section>
            <Link
              href={featuredCard.href}
              className="hl-home-featured"
              data-testid="card-featured-guide"
            >
              <div className="kicker">{zh ? "精选指南" : "Featured guide"}</div>
              <h3>{featuredCard.title}</h3>
              <p>{featuredCard.description}</p>
              <span className="read">{zh ? "阅读指南 →" : "Read guide →"}</span>
            </Link>
          </section>
        )}
      </div>
    </div>
  );
}
