import { db } from "./db";
import {
  resources,
  forumPosts,
  forumReplies,
  merchItems,
  adminUsers,
  guides,
  pageViews,
  siteSettings,
  type Resource,
  type ForumPost,
  type ForumReply,
  type MerchItem,
  type AdminUser,
  type Guide,
  type InsertResource,
  type InsertGuide,
  type InsertForumPost,
  type InsertForumReply,
} from "@shared/schema";
import { eq, desc, gte, sql } from "drizzle-orm";

export interface IStorage {
  getResources(): Promise<Resource[]>;
  getResource(id: number): Promise<Resource | undefined>;
  createResource(resource: InsertResource): Promise<Resource>;
  updateResource(id: number, resource: Partial<InsertResource>): Promise<Resource | undefined>;
  deleteResource(id: number): Promise<boolean>;
  getGuides(): Promise<Guide[]>;
  getGuide(id: number): Promise<Guide | undefined>;
  getGuideBySlug(slug: string): Promise<Guide | undefined>;
  createGuide(guide: InsertGuide): Promise<Guide>;
  updateGuide(id: number, guide: Partial<InsertGuide>): Promise<Guide | undefined>;
  deleteGuide(id: number): Promise<boolean>;
  getForumPosts(): Promise<ForumPost[]>;
  getForumPost(id: number): Promise<ForumPost | undefined>;
  getForumReplies(postId: number): Promise<ForumReply[]>;
  createForumPost(post: InsertForumPost): Promise<ForumPost>;
  createForumReply(reply: InsertForumReply): Promise<ForumReply>;
  getMerchItems(): Promise<MerchItem[]>;
  getAdminByUsername(username: string): Promise<AdminUser | undefined>;
  createAdmin(username: string, passwordHash: string): Promise<AdminUser>;
  updateAdminPassword(username: string, passwordHash: string): Promise<AdminUser | undefined>;
  getSiteStats(): Promise<{ totalResources: number; totalGuides: number; totalCategories: number; totalHits: number }>;
  recordPageView(path: string, referrer?: string): Promise<void>;
  getPageViewStats(): Promise<{ total: number; today: number; thisWeek: number; topPages: { path: string; count: number }[] }>;
  getSetting(key: string): Promise<string | null>;
  setSetting(key: string, value: string): Promise<void>;
  getReportData(): Promise<{
    totalHits: number;
    totalResources: number;
    totalGuides: number;
    totalCategories: number;
    daysOnline: number;
    launchDate: string;
    daily: { date: string; views: number }[];
    topPages: { path: string; count: number }[];
    generatedAt: string;
  }>;
}

export class DatabaseStorage implements IStorage {
  async getResources(): Promise<Resource[]> {
    return await db.select().from(resources);
  }

  async getResource(id: number): Promise<Resource | undefined> {
    const [resource] = await db.select().from(resources).where(eq(resources.id, id));
    return resource;
  }

  async createResource(resource: InsertResource): Promise<Resource> {
    const [newResource] = await db.insert(resources).values(resource).returning();
    return newResource;
  }

  async updateResource(id: number, resource: Partial<InsertResource>): Promise<Resource | undefined> {
    const [updated] = await db.update(resources).set(resource).where(eq(resources.id, id)).returning();
    return updated;
  }

  async deleteResource(id: number): Promise<boolean> {
    const result = await db.delete(resources).where(eq(resources.id, id)).returning();
    return result.length > 0;
  }

  async getGuides(): Promise<Guide[]> {
    return await db.select().from(guides).orderBy(desc(guides.createdAt));
  }

  async getGuide(id: number): Promise<Guide | undefined> {
    const [guide] = await db.select().from(guides).where(eq(guides.id, id));
    return guide;
  }

  async getGuideBySlug(slug: string): Promise<Guide | undefined> {
    const [guide] = await db.select().from(guides).where(eq(guides.slug, slug));
    return guide;
  }

  async createGuide(guide: InsertGuide): Promise<Guide> {
    const [newGuide] = await db.insert(guides).values(guide).returning();
    return newGuide;
  }

  async updateGuide(id: number, guide: Partial<InsertGuide>): Promise<Guide | undefined> {
    const [updated] = await db.update(guides).set({ ...guide, updatedAt: new Date() }).where(eq(guides.id, id)).returning();
    return updated;
  }

  async deleteGuide(id: number): Promise<boolean> {
    const result = await db.delete(guides).where(eq(guides.id, id)).returning();
    return result.length > 0;
  }

  async getForumPosts(): Promise<ForumPost[]> {
    return await db.select().from(forumPosts).orderBy(desc(forumPosts.createdAt));
  }

  async getForumPost(id: number): Promise<ForumPost | undefined> {
    const [post] = await db.select().from(forumPosts).where(eq(forumPosts.id, id));
    return post;
  }

  async getForumReplies(postId: number): Promise<ForumReply[]> {
    return await db.select().from(forumReplies).where(eq(forumReplies.postId, postId)).orderBy(forumReplies.createdAt);
  }

  async createForumPost(post: InsertForumPost): Promise<ForumPost> {
    const [newPost] = await db.insert(forumPosts).values(post).returning();
    return newPost;
  }

  async createForumReply(reply: InsertForumReply): Promise<ForumReply> {
    const [newReply] = await db.insert(forumReplies).values(reply).returning();
    return newReply;
  }

  async getMerchItems(): Promise<MerchItem[]> {
    return await db.select().from(merchItems);
  }

  async getAdminByUsername(username: string): Promise<AdminUser | undefined> {
    const [admin] = await db.select().from(adminUsers).where(eq(adminUsers.username, username));
    return admin;
  }

  async createAdmin(username: string, passwordHash: string): Promise<AdminUser> {
    const [admin] = await db.insert(adminUsers).values({ username, passwordHash }).returning();
    return admin;
  }

  async updateAdminPassword(username: string, passwordHash: string): Promise<AdminUser | undefined> {
    const [admin] = await db.update(adminUsers).set({ passwordHash }).where(eq(adminUsers.username, username)).returning();
    return admin;
  }

  async getSiteStats(): Promise<{ totalResources: number; totalGuides: number; totalCategories: number; totalHits: number }> {
    const baselineStr = await this.getSetting("baseline_hits");
    const baseline = baselineStr ? parseInt(baselineStr, 10) : 0;
    const [resourceCount] = await db.select({ count: sql<number>`count(*)` }).from(resources);
    const [guideCount] = await db.select({ count: sql<number>`count(*)` }).from(guides);
    const [categoryCount] = await db.select({ count: sql<number>`count(distinct category)` }).from(resources);
    const [hitCount] = await db.select({ count: sql<number>`count(*)` }).from(pageViews);
    return {
      totalResources: Number(resourceCount.count),
      totalGuides: Number(guideCount.count),
      totalCategories: Number(categoryCount.count),
      totalHits: Number(hitCount.count) + baseline,
    };
  }

  async recordPageView(path: string, referrer?: string): Promise<void> {
    await db.insert(pageViews).values({ path, referrer: referrer || null });
  }

  async getSetting(key: string): Promise<string | null> {
    const [row] = await db.select().from(siteSettings).where(eq(siteSettings.key, key));
    return row ? row.value : null;
  }

  async setSetting(key: string, value: string): Promise<void> {
    await db
      .insert(siteSettings)
      .values({ key, value })
      .onConflictDoUpdate({ target: siteSettings.key, set: { value } });
  }

  async getReportData() {
    const launchDate = new Date("2026-03-21T00:00:00Z");
    const daysOnline = Math.floor((Date.now() - launchDate.getTime()) / (1000 * 60 * 60 * 24));
    const baselineStr = await this.getSetting("baseline_hits");
    const baseline = baselineStr ? parseInt(baselineStr, 10) : 0;
    const [trackedRow] = await db.select({ count: sql<number>`count(*)` }).from(pageViews);
    const totalHits = { count: (Number(trackedRow.count) + baseline) };
    const [resourceCount] = await db.select({ count: sql<number>`count(*)` }).from(resources);
    const [guideCount] = await db.select({ count: sql<number>`count(*)` }).from(guides);
    const [categoryCount] = await db.select({ count: sql<number>`count(distinct category)` }).from(resources);
    const daily = await db
      .select({ date: sql<string>`DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'America/New_York')::text`, views: sql<number>`count(*)` })
      .from(pageViews)
      .where(gte(pageViews.createdAt, launchDate))
      .groupBy(sql`DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'America/New_York')`)
      .orderBy(sql`DATE(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'America/New_York') asc`);
    const topPages = await db
      .select({ path: pageViews.path, count: sql<number>`count(*)` })
      .from(pageViews)
      .where(gte(pageViews.createdAt, launchDate))
      .groupBy(pageViews.path)
      .orderBy(sql`count(*) desc`)
      .limit(10);
    return {
      totalHits: Number(totalHits.count),
      totalResources: Number(resourceCount.count),
      totalGuides: Number(guideCount.count),
      totalCategories: Number(categoryCount.count),
      daysOnline,
      launchDate: "2026-03-21",
      daily: daily.map((d) => ({ date: d.date, views: Number(d.views) })),
      topPages: topPages.map((p) => ({ path: p.path, count: Number(p.count) })),
      generatedAt: new Date().toISOString(),
    };
  }

  async getPageViewStats(): Promise<{ total: number; today: number; thisWeek: number; topPages: { path: string; count: number }[] }> {
    const baselineStr = await this.getSetting("baseline_hits");
    const baseline = baselineStr ? parseInt(baselineStr, 10) : 0;
    const [tracked] = await db.select({ count: sql<number>`count(*)` }).from(pageViews);
    const [today] = await db.select({ count: sql<number>`count(*)` }).from(pageViews).where(sql`(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'America/New_York')::date = (now() AT TIME ZONE 'America/New_York')::date`);
    const [thisWeek] = await db.select({ count: sql<number>`count(*)` }).from(pageViews).where(sql`(created_at AT TIME ZONE 'UTC' AT TIME ZONE 'America/New_York')::date >= (now() AT TIME ZONE 'America/New_York')::date - 7`);
    const topPages = await db
      .select({ path: pageViews.path, count: sql<number>`count(*)` })
      .from(pageViews)
      .groupBy(pageViews.path)
      .orderBy(sql`count(*) desc`)
      .limit(10);
    return {
      total: Number(tracked.count) + baseline,
      today: Number(today.count),
      thisWeek: Number(thisWeek.count),
      topPages: topPages.map((r) => ({ path: r.path, count: Number(r.count) })),
    };
  }
}

export const storage = new DatabaseStorage();
