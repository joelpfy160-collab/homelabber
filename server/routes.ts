import type { Express, Request, Response, NextFunction } from "express";
import type { Server } from "http";
import bcrypt from "bcrypt";
import { storage } from "./storage";
import { TrackRateLimit } from "./track-rate-limit";
import { insertResourceSchema, insertGuideSchema } from "@shared/schema";
import { ZH_GUIDE_SLUGS } from "@shared/zh-guides";
import { z } from "zod";
import { seedDatabase } from "./seed";
import path from "path";
import fs from "fs";
import crypto from "crypto";

const adminTokens = new Map<string, { adminId: number; adminUsername: string }>();

const trackRateLimit = new TrackRateLimit();
const botUserAgent = /bot|crawler|spider|slurp|mediabot|mediapartners|baidu|yandex|sogou|exabot|facebot|ia_archiver|mj12bot|ahrefsbot|semrushbot|dotbot|petalbot|applebot|bingbot|googlebot|duckduckbot/i;

function getAdminFromToken(req: Request) {
  const token = req.headers["x-admin-token"] as string | undefined;
  if (!token) return null;
  return adminTokens.get(token) || null;
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  if (!getAdminFromToken(req)) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  next();
}

async function ensureTablesExist() {
  const { pool } = await import("./db");
  await pool.query(`
    CREATE TABLE IF NOT EXISTS page_views (
      id SERIAL PRIMARY KEY,
      path TEXT NOT NULL,
      referrer TEXT,
      created_at TIMESTAMP DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
}


// --- Mini-PC Buying Guide (tinypc) traffic from self-hosted Umami ---
// Reads Umami's Postgres directly (read-only queries). The connection string
// comes from /opt/umami/.env on this server and is never sent to the client.
let umamiPool: any = null;
let umamiCache: { at: number; data: any } | null = null;

async function getTinypcTraffic() {
  if (umamiCache && Date.now() - umamiCache.at < 60_000) return umamiCache.data;
  try {
    if (!umamiPool) {
      const env = fs.readFileSync("/opt/umami/.env", "utf8");
      const m = env.match(/^DATABASE_URL=(.+)$/m);
      if (!m) throw new Error("umami DATABASE_URL not found");
      const { Pool } = await import("pg");
      umamiPool = new Pool({ connectionString: m[1].trim().replace(/^"|"$/g, ""), max: 2 });
    }
    const site = await umamiPool.query(
      "SELECT website_id FROM website WHERE domain = 'tinypc.homelabber.info' LIMIT 1"
    );
    if (!site.rows.length) throw new Error("tinypc website not in umami");
    const wid = site.rows[0].website_id;
    const daily = await umamiPool.query(
      `SELECT to_char(d.day, 'YYYY-MM-DD') AS date,
              COALESCE(e.pageviews, 0)::int AS pageviews,
              COALESCE(e.visitors, 0)::int AS visitors,
              COALESCE(e.zh, 0)::int AS zh
         FROM generate_series(
                (now() AT TIME ZONE 'America/New_York')::date - 13,
                (now() AT TIME ZONE 'America/New_York')::date,
                interval '1 day') AS d(day)
         LEFT JOIN (
           SELECT (created_at AT TIME ZONE 'America/New_York')::date AS day,
                  count(*) AS pageviews,
                  count(DISTINCT session_id) AS visitors,
                  count(*) FILTER (WHERE url_path LIKE '/zh%') AS zh
             FROM website_event
            WHERE website_id = $1 AND event_type = 1
            GROUP BY 1
         ) e ON e.day = d.day
        ORDER BY d.day`,
      [wid]
    );
    const totals = await umamiPool.query(
      `SELECT count(*)::int AS pageviews,
              count(DISTINCT session_id)::int AS visitors,
              count(*) FILTER (WHERE url_path LIKE '/zh%')::int AS zh
         FROM website_event
        WHERE website_id = $1 AND event_type = 1`,
      [wid]
    );
    const data = {
      daily: daily.rows,
      totalPageviews: totals.rows[0].pageviews,
      totalVisitors: totals.rows[0].visitors,
      totalZh: totals.rows[0].zh,
    };
    umamiCache = { at: Date.now(), data };
    return data;
  } catch (err) {
    console.error("tinypc umami stats failed:", (err as Error).message);
    return null;
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  await ensureTablesExist();

  seedDatabase().catch((err) => console.error("Seed error:", err));

  // The initial admin account is only created when ADMIN_INITIAL_PASSWORD is
  // set in the environment. An existing admin's password is never reset here.
  const adminPassword = process.env.ADMIN_INITIAL_PASSWORD;
  if (adminPassword) {
    const existingAdmin = await storage.getAdminByUsername("admin");
    if (!existingAdmin) {
      const hash = await bcrypt.hash(adminPassword, 10);
      await storage.createAdmin("admin", hash);
      console.log("Admin account created from ADMIN_INITIAL_PASSWORD");
    }
  }

  app.post("/api/admin/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      if (!username || !password) {
        return res.status(400).json({ message: "Username and password required" });
      }
      const admin = await storage.getAdminByUsername(username);
      if (!admin) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      const valid = await bcrypt.compare(password, admin.passwordHash);
      if (!valid) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      const token = crypto.randomUUID();
      adminTokens.set(token, { adminId: admin.id, adminUsername: admin.username });
      res.json({ message: "Logged in", username: admin.username, token });
    } catch (err) {
      res.status(500).json({ message: "Login failed" });
    }
  });

  app.post("/api/admin/logout", (req, res) => {
    const token = req.headers["x-admin-token"] as string | undefined;
    if (token) adminTokens.delete(token);
    res.json({ message: "Logged out" });
  });

  app.get("/api/admin/me", (req, res) => {
    const info = getAdminFromToken(req);
    if (info) {
      res.json({ username: info.adminUsername });
    } else {
      res.status(401).json({ message: "Not authenticated" });
    }
  });

  app.post("/api/admin/change-password", requireAdmin, async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body;
      if (!currentPassword || !newPassword) {
        return res.status(400).json({ message: "Both current and new password required" });
      }
      const info = getAdminFromToken(req)!;
      const admin = await storage.getAdminByUsername(info.adminUsername);
      if (!admin) {
        return res.status(404).json({ message: "Admin not found" });
      }
      const valid = await bcrypt.compare(currentPassword, admin.passwordHash);
      if (!valid) {
        return res.status(401).json({ message: "Current password is incorrect" });
      }
      const hash = await bcrypt.hash(newPassword, 10);
      await storage.updateAdminPassword(admin.username, hash);
      res.json({ message: "Password changed successfully" });
    } catch (err) {
      res.status(500).json({ message: "Failed to change password" });
    }
  });

  app.get("/api/resources", async (_req, res) => {
    try {
      const allResources = await storage.getResources();
      res.json(allResources);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch resources" });
    }
  });

  app.get("/api/stats", async (req, res) => {
    try {
      const stats = await storage.getSiteStats();
      const launchDate = new Date("2024-12-01");
      const daysOnline = Math.floor((Date.now() - launchDate.getTime()) / (1000 * 60 * 60 * 24));
      res.json({ ...stats, daysOnline });
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  app.get("/download/homelabber-export.tar.gz", (req, res) => {
    const file = path.join(process.cwd(), "homelabber-export.tar.gz");
    if (!fs.existsSync(file)) return res.status(404).send("Export not found");
    res.download(file, "homelabber-export.tar.gz");
  });

  app.post("/api/track", async (req, res) => {
    try {
      if (botUserAgent.test(req.get("user-agent") || "")) {
        return res.json({ ok: true });
      }
      const ip = req.get("x-forwarded-for")?.split(",")[0].trim() || req.ip || "unknown";
      if (!trackRateLimit.allow(ip)) {
        return res.status(429).json({ message: "Too many requests" });
      }
      const { path: pagePath, referrer } = req.body;
      if (!pagePath || typeof pagePath !== "string") return res.status(400).json({ message: "path required" });
      await storage.recordPageView(pagePath.slice(0, 500), referrer?.slice(0, 500));
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ message: "Failed to record view" });
    }
  });

  app.get("/api/report", async (req, res) => {
    try {
      const data = await storage.getReportData();
      res.json(data);
    } catch (err) {
      res.status(500).json({ message: "Failed to generate report" });
    }
  });

  // Alias used by stats.html -- same payload as /api/report
  app.get("/api/live-report", async (req, res) => {
    try {
      const data = await storage.getReportData();
      res.set("Cache-Control", "no-store");
      res.json(data);
    } catch (err) {
      res.status(500).json({ message: "Failed to generate report" });
    }
  });

  app.get("/api/admin/settings", requireAdmin, async (req, res) => {
    try {
      const baselineHits = await storage.getSetting("baseline_hits");
      res.json({ baselineHits: baselineHits ? parseInt(baselineHits, 10) : 0 });
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch settings" });
    }
  });

  app.post("/api/admin/settings", requireAdmin, async (req, res) => {
    try {
      const { baselineHits } = req.body;
      if (typeof baselineHits !== "number" || baselineHits < 0) {
        return res.status(400).json({ message: "baselineHits must be a non-negative number" });
      }
      await storage.setSetting("baseline_hits", String(Math.floor(baselineHits)));
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ message: "Failed to save settings" });
    }
  });

  app.get("/api/admin/analytics", requireAdmin, async (req, res) => {
    try {
      const stats = await storage.getPageViewStats();
      res.json(stats);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  app.get("/api/admin/site-stats", requireAdmin, async (req, res) => {
    try {
      const [guides, resources] = await Promise.all([storage.getGuides(), storage.getResources()]);
      const resourcesByCategory: Record<string, number> = {};
      for (const resource of resources) {
        resourcesByCategory[resource.category] = (resourcesByCategory[resource.category] || 0) + 1;
      }
      let ttciVisits: number | null = null;
      try {
        const raw = fs.readFileSync("/var/lib/ttci-counter/count.txt", "utf8").trim();
        const parsed = parseInt(raw, 10);
        ttciVisits = Number.isNaN(parsed) ? null : parsed;
      } catch {}
      const ttciTraffic = await getTinypcTraffic();
      res.json({
        guidesTotal: guides.length,
        resourcesTotal: resources.length,
        resourcesByCategory,
        ttciVisits,
        ttciTraffic,
      });
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch site stats" });
    }
  });

  app.post("/api/admin/resources", requireAdmin, async (req, res) => {
    try {
      const data = insertResourceSchema.parse(req.body);
      const resource = await storage.createResource(data);
      res.status(201).json(resource);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      }
      res.status(500).json({ message: "Failed to create resource" });
    }
  });

  app.patch("/api/admin/resources/:id", requireAdmin, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid resource ID" });
      }
      const data = insertResourceSchema.partial().parse(req.body);
      const resource = await storage.updateResource(id, data);
      if (!resource) {
        return res.status(404).json({ message: "Resource not found" });
      }
      res.json(resource);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      }
      res.status(500).json({ message: "Failed to update resource" });
    }
  });

  app.delete("/api/admin/resources/:id", requireAdmin, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid resource ID" });
      }
      const deleted = await storage.deleteResource(id);
      if (!deleted) {
        return res.status(404).json({ message: "Resource not found" });
      }
      res.json({ message: "Resource deleted" });
    } catch (err) {
      res.status(500).json({ message: "Failed to delete resource" });
    }
  });

  app.get("/api/guides", async (_req, res) => {
    try {
      const allGuides = await storage.getGuides();
      res.json(allGuides);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch guides" });
    }
  });

  app.get("/api/guides/:slug", async (req, res) => {
    try {
      const guide = await storage.getGuideBySlug(req.params.slug);
      if (!guide) {
        return res.status(404).json({ message: "Guide not found" });
      }
      res.json(guide);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch guide" });
    }
  });

  // Featured guide for the homepage: rotates to the next guide (by id order)
  // every 3 days, anchored on the guide + date stored in site_settings
  // (featured_anchor_slug / featured_anchor_date).
  app.get("/api/featured-guide", async (_req, res) => {
    try {
      const allGuides = await storage.getGuides();
      if (!allGuides.length) {
        return res.status(404).json({ message: "No guides available" });
      }
      const sorted = [...allGuides].sort((a, b) => a.id - b.id);
      const anchorSlug =
        (await storage.getSetting("featured_anchor_slug")) ||
        "first-synology-nas-buying-guide";
      const anchorDateStr =
        (await storage.getSetting("featured_anchor_date")) || "2026-11-20";
      const anchorIdxRaw = sorted.findIndex((g) => g.slug === anchorSlug);
      const anchorIdx = anchorIdxRaw >= 0 ? anchorIdxRaw : 0;
      const anchorTime = Date.parse(`${anchorDateStr}T00:00:00Z`);
      const now = new Date();
      const todayUTC = Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate(),
      );
      const days = Math.floor((todayUTC - anchorTime) / 86400000);
      const periods = days > 0 ? Math.floor(days / 3) : 0;
      const featured = sorted[(anchorIdx + periods) % sorted.length];
      const { content: _content, ...rest } = featured;
      res.json({ ...rest, rotationPeriodDays: 3, periodIndex: periods });
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch featured guide" });
    }
  });

  const xmlEscape = (s: string) =>
    s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");

  // Dynamic sitemap: static pages plus every guide in the database, so new
  // guides are discoverable by search engines as soon as they are published.
  // Chinese pilot pages (/zh, /zh/guides, translated guides) are included
  // with xhtml:link hreflang alternates pairing them to the English version.
  app.get("/sitemap.xml", async (_req, res) => {
    try {
      const staticPages: { path: string; priority: string; changefreq: string }[] = [
        { path: "/", priority: "1.0", changefreq: "weekly" },
        { path: "/awesome-homelab", priority: "0.9", changefreq: "weekly" },
        { path: "/guides", priority: "0.9", changefreq: "weekly" },
        { path: "/resources", priority: "0.8", changefreq: "weekly" },
        { path: "/resources/communities", priority: "0.7", changefreq: "monthly" },
        { path: "/resources/directories", priority: "0.7", changefreq: "monthly" },
        { path: "/resources/hardware", priority: "0.7", changefreq: "monthly" },
        { path: "/resources/learning", priority: "0.7", changefreq: "monthly" },
        { path: "/resources/operating-systems", priority: "0.7", changefreq: "monthly" },
        { path: "/resources/podcasts", priority: "0.7", changefreq: "monthly" },
        { path: "/resources/review-sites", priority: "0.7", changefreq: "monthly" },
        { path: "/resources/self-hosted-apps", priority: "0.7", changefreq: "monthly" },
        { path: "/resources/youtube", priority: "0.7", changefreq: "monthly" },
        { path: "/zh", priority: "1.0", changefreq: "weekly" },
        { path: "/zh/guides", priority: "0.9", changefreq: "weekly" },
        { path: "/zh/resources", priority: "0.8", changefreq: "weekly" },
        { path: "/zh/resources/communities", priority: "0.7", changefreq: "monthly" },
        { path: "/zh/resources/directories", priority: "0.7", changefreq: "monthly" },
        { path: "/zh/resources/hardware", priority: "0.7", changefreq: "monthly" },
        { path: "/zh/resources/learning", priority: "0.7", changefreq: "monthly" },
        { path: "/zh/resources/operating-systems", priority: "0.7", changefreq: "monthly" },
        { path: "/zh/resources/podcasts", priority: "0.7", changefreq: "monthly" },
        { path: "/zh/resources/review-sites", priority: "0.7", changefreq: "monthly" },
        { path: "/zh/resources/self-hosted-apps", priority: "0.7", changefreq: "monthly" },
        { path: "/zh/resources/youtube", priority: "0.7", changefreq: "monthly" },
      ];
      const zhSlugs = new Set<string>(ZH_GUIDE_SLUGS);
      const alternates = (enPath: string, zhPath: string) =>
        [
          `    <xhtml:link rel="alternate" hreflang="en" href="https://homelabber.info${enPath}"/>`,
          `    <xhtml:link rel="alternate" hreflang="zh-Hans" href="https://homelabber.info${zhPath}"/>`,
          `    <xhtml:link rel="alternate" hreflang="x-default" href="https://homelabber.info${enPath}"/>`,
        ].join("\n");
      const pairFor = (path: string): string => {
        if (path === "/" || path === "/zh") return "\n" + alternates("/", "/zh");
        if (path === "/guides" || path === "/zh/guides") return "\n" + alternates("/guides", "/zh/guides");
        if (path === "/resources" || path === "/zh/resources") return "\n" + alternates("/resources", "/zh/resources");
        const resEn = path.match(/^\/resources\/([^/]+)$/);
        if (resEn) return "\n" + alternates(path, `/zh${path}`);
        const resZh = path.match(/^\/zh\/resources\/([^/]+)$/);
        if (resZh) return "\n" + alternates(path.slice(3), path);
        const en = path.match(/^\/guides\/([^/]+)$/);
        if (en && zhSlugs.has(en[1])) return "\n" + alternates(path, `/zh/guides/${en[1]}`);
        const zh = path.match(/^\/zh\/guides\/([^/]+)$/);
        if (zh && zhSlugs.has(zh[1])) return "\n" + alternates(`/guides/${zh[1]}`, path);
        return "";
      };
      const allGuides = await storage.getGuides();
      const guideEntry = (path: string, lastmod?: string) =>
        `  <url>\n    <loc>https://homelabber.info${path}</loc>${pairFor(path)}${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ""}\n    <changefreq>monthly</changefreq>\n    <priority>0.8</priority>\n  </url>`;
      const urls = [
        ...staticPages.map(
          (p) =>
            `  <url>\n    <loc>https://homelabber.info${p.path}</loc>${pairFor(p.path)}\n    <changefreq>${p.changefreq}</changefreq>\n    <priority>${p.priority}</priority>\n  </url>`,
        ),
        ...[...allGuides]
          .sort((a, b) => a.id - b.id)
          .flatMap((g) => {
            const lastmod = g.updatedAt
              ? new Date(g.updatedAt).toISOString().slice(0, 10)
              : undefined;
            const entries = [guideEntry(`/guides/${g.slug}`, lastmod)];
            if (zhSlugs.has(g.slug)) entries.push(guideEntry(`/zh/guides/${g.slug}`, lastmod));
            return entries;
          }),
      ];
      res
        .type("application/xml")
        .send(
          `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`,
        );
    } catch (err) {
      res.status(500).json({ message: "Failed to generate sitemap" });
    }
  });

  // RSS feed of the guides, newest first, for feed readers and aggregators.
  app.get("/feed.xml", async (_req, res) => {
    try {
      const allGuides = await storage.getGuides();
      const items = [...allGuides]
        .sort((a, b) => b.id - a.id)
        .map((g) => {
          const link = `https://homelabber.info/guides/${g.slug}`;
          const pubDate = g.createdAt
            ? new Date(g.createdAt).toUTCString()
            : new Date().toUTCString();
          return `    <item>\n      <title>${xmlEscape(g.title)}</title>\n      <link>${link}</link>\n      <guid isPermaLink="true">${link}</guid>\n      <pubDate>${pubDate}</pubDate>\n      <category>${xmlEscape(g.category)}</category>\n      <description>${xmlEscape(g.metaDescription)}</description>\n    </item>`;
        });
      res
        .type("application/rss+xml")
        .send(
          `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n  <channel>\n    <title>Homelabber.info Guides</title>\n    <link>https://homelabber.info/guides</link>\n    <description>In-depth homelab comparisons, buying guides, and tutorials from Homelabber.info.</description>\n    <language>en-us</language>\n    <atom:link href="https://homelabber.info/feed.xml" rel="self" type="application/rss+xml" />\n${items.join("\n")}\n  </channel>\n</rss>\n`,
        );
    } catch (err) {
      res.status(500).json({ message: "Failed to generate feed" });
    }
  });

  app.post("/api/admin/guides", requireAdmin, async (req, res) => {
    try {
      const data = insertGuideSchema.parse(req.body);
      const guide = await storage.createGuide(data);
      res.status(201).json(guide);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      }
      res.status(500).json({ message: "Failed to create guide" });
    }
  });

  app.patch("/api/admin/guides/:id", requireAdmin, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid guide ID" });
      }
      const data = insertGuideSchema.partial().parse(req.body);
      const guide = await storage.updateGuide(id, data);
      if (!guide) {
        return res.status(404).json({ message: "Guide not found" });
      }
      res.json(guide);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      }
      res.status(500).json({ message: "Failed to update guide" });
    }
  });

  app.delete("/api/admin/guides/:id", requireAdmin, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ message: "Invalid guide ID" });
      }
      const deleted = await storage.deleteGuide(id);
      if (!deleted) {
        return res.status(404).json({ message: "Guide not found" });
      }
      res.json({ message: "Guide deleted" });
    } catch (err) {
      res.status(500).json({ message: "Failed to delete guide" });
    }
  });

  app.get("/api/forum/posts", async (_req, res) => {
    try {
      const posts = await storage.getForumPosts();
      res.json(posts);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch forum posts" });
    }
  });

  app.get("/api/forum/posts/:id", async (req, res) => {
    try {
      const id = Number(req.params.id);
      const post = await storage.getForumPost(id);
      if (!post) {
        return res.status(404).json({ message: "Post not found" });
      }
      const replies = await storage.getForumReplies(id);
      res.json({ post, replies });
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch post" });
    }
  });

  app.post("/api/forum/posts", async (req, res) => {
    try {
      const { insertForumPostSchema } = await import("@shared/schema");
      const input = insertForumPostSchema.parse(req.body);
      const post = await storage.createForumPost(input);
      res.status(201).json(post);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      }
      res.status(500).json({ message: "Failed to create post" });
    }
  });

  app.post("/api/forum/posts/:id/replies", async (req, res) => {
    try {
      const postId = Number(req.params.id);
      const post = await storage.getForumPost(postId);
      if (!post) {
        return res.status(404).json({ message: "Post not found" });
      }
      const { insertForumReplySchema } = await import("@shared/schema");
      const partialInput = insertForumReplySchema.omit({ postId: true }).parse(req.body);
      const reply = await storage.createForumReply({ ...partialInput, postId });
      res.status(201).json(reply);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      }
      res.status(500).json({ message: "Failed to create reply" });
    }
  });

  app.get("/api/merch", async (_req, res) => {
    try {
      const items = await storage.getMerchItems();
      res.json(items);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch merch items" });
    }
  });

  return httpServer;
}
