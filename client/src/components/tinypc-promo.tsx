import type { Lang } from "@/lib/i18n";

// Promo box for the Mini-PC Buying Guide (tinypc.homelabber.info), approved
// by Joel Dec 14, 2026. Shown at the top of guide + directory pages.
// SSR twin lives in server/guide-html.ts (promoBoxHtml) for crawlers/no-JS.
export function TinypcPromo({ lang = "en" }: { lang?: Lang }) {
  const zh = lang === "zh";
  return (
    <aside
      data-testid="tinypc-promo"
      style={{
        boxSizing: "border-box",
        border: "1px solid #f97316",
        borderRadius: 12,
        background: "#1e1917",
        color: "#f3ede8",
        padding: "16px 18px",
        marginBottom: 24,
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "10px 16px",
      }}
    >
      <div style={{ minWidth: 200, flex: 1 }}>
        <div style={{ fontSize: 16, fontWeight: 700 }}>
          {zh ? "🖥️ 正在选购迷你主机？" : "🖥️ Shopping for a mini PC?"}
        </div>
        <div style={{ fontSize: 14, color: "#b8aca2", marginTop: 4, lineHeight: 1.45 }}>
          {zh ? (
            <>并排比较 42 款机型——规格、升级上限，以及<strong style={{ color: "#f3ede8" }}>每周核查的最新价格</strong>。</>
          ) : (
            <>Compare 42 models side by side — specs, upgrade limits, and <strong style={{ color: "#f3ede8" }}>current prices, checked weekly</strong>.</>
          )}
        </div>
      </div>
      <a
        href={zh ? "https://tinypc.homelabber.info/zh/" : "https://tinypc.homelabber.info"}
        style={{
          boxSizing: "border-box",
          color: "#f97316",
          border: "1px solid #f97316",
          borderRadius: 999,
          padding: "8px 18px",
          fontSize: 14,
          fontWeight: 600,
          textDecoration: "none",
          whiteSpace: "nowrap",
        }}
      >
        {zh ? "迷你主机选购指南 →" : "Mini-PC Buying Guide →"}
      </a>
    </aside>
  );
}
