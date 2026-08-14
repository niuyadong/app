import { z } from "zod";
import { createRouter, authedQuery } from "./middleware";
import { getDb } from "./queries/connection";
import {
  siteSections,
  projects,
  partners,
  mediaAssets,
  contentVersions,
} from "@db/schema";
import { eq, desc } from "drizzle-orm";
import { SECTION_KEYS } from "@contracts/content";
import { writeLog, listLogs } from "./queries/logs";

async function buildSnapshot() {
  const db = getDb();
  const sections = await db.select().from(siteSections);
  const sectionMap: Record<string, unknown> = {};
  for (const s of sections) sectionMap[s.key] = s.value;
  const allProjects = await db
    .select()
    .from(projects)
    .orderBy(projects.sortOrder);
  const allPartners = await db
    .select()
    .from(partners)
    .orderBy(partners.sortOrder);
  return { sections: sectionMap, projects: allProjects, partners: allPartners };
}

export const contentRouter = createRouter({
  // ── 区块内容 ──────────────────────────────────────────
  getSections: authedQuery.query(async () => {
    const rows = await getDb().select().from(siteSections);
    const map: Record<string, unknown> = {};
    for (const r of rows) map[r.key] = r.value;
    return map;
  }),

  updateSection: authedQuery
    .input(
      z.object({
        key: z.enum(SECTION_KEYS),
        value: z.record(z.string(), z.unknown()),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      await db
        .insert(siteSections)
        .values({ key: input.key, value: input.value })
        .onDuplicateKeyUpdate({ set: { value: input.value } });
      await writeLog({
        userId: ctx.user.id,
        userName: ctx.user.name ?? "",
        module: "内容区块",
        action: "更新",
        detail: `更新区块「${input.key}」`,
      });
      return { ok: true };
    }),

  // ── 发布与版本 ────────────────────────────────────────
  publish: authedQuery
    .input(z.object({ note: z.string().max(255).optional() }))
    .mutation(async ({ ctx, input }) => {
      const snapshot = await buildSnapshot();
      const [{ id }] = await getDb()
        .insert(contentVersions)
        .values({
          note: input.note ?? "",
          snapshot: snapshot as Record<string, unknown>,
          createdBy: ctx.user.id,
        })
        .$returningId();
      await writeLog({
        userId: ctx.user.id,
        userName: ctx.user.name ?? "",
        module: "发布",
        action: "创建版本",
        detail: `发布版本 #${id}${input.note ? `：${input.note}` : ""}`,
      });
      return { id };
    }),

  listVersions: authedQuery.query(async () => {
    return getDb()
      .select({
        id: contentVersions.id,
        note: contentVersions.note,
        createdBy: contentVersions.createdBy,
        createdAt: contentVersions.createdAt,
      })
      .from(contentVersions)
      .orderBy(desc(contentVersions.createdAt))
      .limit(50);
  }),

  rollback: authedQuery
    .input(z.object({ versionId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const version = await db.query.contentVersions.findFirst({
        where: eq(contentVersions.id, input.versionId),
      });
      if (!version) throw new Error("版本不存在");
      const snapshot = version.snapshot as {
        sections: Record<string, Record<string, unknown>>;
        projects: (typeof projects.$inferSelect)[];
        partners: (typeof partners.$inferSelect)[];
      };

      await db.transaction(async tx => {
        // 恢复区块
        for (const [key, value] of Object.entries(snapshot.sections ?? {})) {
          await tx
            .insert(siteSections)
            .values({ key, value })
            .onDuplicateKeyUpdate({ set: { value } });
        }
        // 恢复案例
        await tx.delete(projects);
        for (const p of snapshot.projects ?? []) {
          const row = p as unknown as Record<string, unknown>;
          const { id: _id, createdAt, updatedAt: _u, ...rest } = row;
          await tx.insert(projects).values({
            ...rest,
            createdAt: createdAt ? new Date(createdAt as string) : new Date(),
            updatedAt: new Date(),
          } as typeof projects.$inferInsert);
        }
        // 恢复合作商
        await tx.delete(partners);
        for (const p of snapshot.partners ?? []) {
          const row = p as unknown as Record<string, unknown>;
          const { id: _id, createdAt, updatedAt: _u, ...rest } = row;
          await tx.insert(partners).values({
            ...rest,
            createdAt: createdAt ? new Date(createdAt as string) : new Date(),
            updatedAt: new Date(),
          } as typeof partners.$inferInsert);
        }
      });

      await writeLog({
        userId: ctx.user.id,
        userName: ctx.user.name ?? "",
        module: "发布",
        action: "回滚",
        detail: `回滚到版本 #${input.versionId}`,
      });
      return { ok: true };
    }),

  // ── 仪表盘统计 ────────────────────────────────────────
  stats: authedQuery.query(async () => {
    const db = getDb();
    const allProjects = await db.select().from(projects);
    const allPartners = await db.select().from(partners);
    const allMedia = await db.select().from(mediaAssets);
    const versions = await db
      .select({ id: contentVersions.id, createdAt: contentVersions.createdAt })
      .from(contentVersions)
      .orderBy(desc(contentVersions.createdAt))
      .limit(1);
    return {
      projectCount: allProjects.length,
      publishedProjectCount: allProjects.filter(p => p.status === "published")
        .length,
      partnerCount: allPartners.length,
      visiblePartnerCount: allPartners.filter(p => p.status === "visible")
        .length,
      mediaCount: allMedia.length,
      lastPublishedAt: versions[0]?.createdAt ?? null,
    };
  }),

  // ── 操作日志 ──────────────────────────────────────────
  logs: authedQuery
    .input(z.object({ limit: z.number().min(1).max(200).optional() }))
    .query(({ input }) => listLogs(input.limit ?? 100)),
});
