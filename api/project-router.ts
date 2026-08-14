import { z } from "zod";
import { createRouter, authedQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { projects } from "@db/schema";
import { eq, asc } from "drizzle-orm";
import { writeLog } from "./queries/logs";

const projectInput = z.object({
  slug: z.string().min(1).max(32),
  title: z.string().min(1, "项目名称必填").max(128),
  location: z.string().max(128).default(""),
  year: z.string().max(16).default(""),
  coverImage: z.string().default(""),
  subtitle: z.string().max(255).default(""),
  meta: z.array(z.object({ label: z.string(), value: z.string() })).default([]),
  paragraphs: z.array(z.string()).default([]),
  images: z.array(z.object({ src: z.string(), alt: z.string() })).default([]),
  featured: z.number().int().min(0).max(1).default(1),
  sortOrder: z.number().int().default(0),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
});

export const projectRouter = createRouter({
  list: authedQuery.query(async () => {
    return getDb().select().from(projects).orderBy(asc(projects.sortOrder));
  }),

  byId: authedQuery
    .input(z.object({ id: z.number() }))
    .query(async ({ input }) => {
      return getDb().query.projects.findFirst({
        where: eq(projects.id, input.id),
      });
    }),

  create: authedQuery.input(projectInput).mutation(async ({ ctx, input }) => {
    const [{ id }] = await getDb()
      .insert(projects)
      .values(input)
      .$returningId();
    await writeLog({
      userId: ctx.user.id,
      userName: ctx.user.name ?? "",
      module: "案例管理",
      action: "新增",
      detail: `新增案例「${input.title}」`,
    });
    return { id };
  }),

  update: authedQuery
    .input(z.object({ id: z.number() }).and(projectInput))
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;
      await getDb().update(projects).set(data).where(eq(projects.id, id));
      await writeLog({
        userId: ctx.user.id,
        userName: ctx.user.name ?? "",
        module: "案例管理",
        action: "更新",
        detail: `更新案例「${input.title}」`,
      });
      return { ok: true };
    }),

  setStatus: authedQuery
    .input(
      z.object({
        id: z.number(),
        status: z.enum(["draft", "published", "archived"]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const project = await db.query.projects.findFirst({
        where: eq(projects.id, input.id),
      });
      await db
        .update(projects)
        .set({ status: input.status })
        .where(eq(projects.id, input.id));
      const label = { draft: "草稿", published: "已发布", archived: "已下架" }[
        input.status
      ];
      await writeLog({
        userId: ctx.user.id,
        userName: ctx.user.name ?? "",
        module: "案例管理",
        action: "状态变更",
        detail: `案例「${project?.title ?? input.id}」→ ${label}`,
      });
      return { ok: true };
    }),

  reorder: authedQuery
    .input(z.object({ ids: z.array(z.number()) }))
    .mutation(async ({ input }) => {
      const db = getDb();
      await db.transaction(async tx => {
        for (let i = 0; i < input.ids.length; i++) {
          await tx
            .update(projects)
            .set({ sortOrder: i })
            .where(eq(projects.id, input.ids[i]));
        }
      });
      return { ok: true };
    }),

  remove: authedQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const project = await db.query.projects.findFirst({
        where: eq(projects.id, input.id),
      });
      await db.delete(projects).where(eq(projects.id, input.id));
      await writeLog({
        userId: ctx.user.id,
        userName: ctx.user.name ?? "",
        module: "案例管理",
        action: "删除",
        detail: `删除案例「${project?.title ?? input.id}」`,
      });
      return { ok: true };
    }),
});
