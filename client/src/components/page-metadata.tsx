import { useEffect } from "react";
import { useLocation } from "wouter";

export function PageMetadata() {
  const [location] = useLocation();
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/page-metadata?path=${encodeURIComponent(location)}`, { signal: controller.signal })
      .then(res => { if (!res.ok) throw new Error("Metadata request failed"); return res.json(); })
      .then(meta => {
        document.title = meta.title;
        document.documentElement.lang = meta.lang || "en";
        document.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach(el => el.remove());
        (meta.alternates || []).forEach((alt: { hreflang: string; href: string }) => {
          const link = document.createElement("link");
          link.rel = "alternate"; link.hreflang = alt.hreflang; link.href = alt.href;
          document.head.append(link);
        });
        const set = (selector: string, tag: string, attrs: Record<string, string>) => {
          let element = document.head.querySelector(selector);
          if (!element) { element = document.createElement(tag); document.head.append(element); }
          Object.entries(attrs).forEach(([key, value]) => element!.setAttribute(key, value));
        };
        set('link[rel="canonical"]', "link", { rel: "canonical", href: meta.canonical });
        set('meta[name="description"]', "meta", { name: "description", content: meta.description });
        set('meta[name="robots"]', "meta", { name: "robots", content: meta.noindex ? "noindex, follow" : "index, follow" });
        Object.entries({ title: meta.title, description: meta.description, url: meta.canonical, type: meta.type, image: meta.image, locale: meta.locale || "en_US" }).forEach(([key, value]) =>
          set(`meta[property="og:${key}"]`, "meta", { property: `og:${key}`, content: value as string }));
        Object.entries({ title: meta.title, description: meta.description, image: meta.image }).forEach(([key, value]) =>
          set(`meta[name="twitter:${key}"]`, "meta", { name: `twitter:${key}`, content: value as string }));
        document.getElementById("page-schema")?.remove();
        if (meta.schema) {
          const script = document.createElement("script");
          script.id = "page-schema"; script.type = "application/ld+json";
          script.textContent = JSON.stringify(meta.schema);
          document.head.append(script);
        }
      }).catch(error => { if (error.name !== "AbortError") console.error(error); });
    return () => controller.abort();
  }, [location]);
  return null;
}
