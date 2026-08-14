import { z } from "zod";
import { createRouter, authedQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { partners } from "@db/schema";
import { eq, asc } from "drizzle-orm";
import { PARTNER_CATEGORIES } from "@contracts/content";
import { writeLog } from "./queries/logs";

const partnerInput = z.object({
  name: z.string().min(1, "合作商名称必填").max(128),
  logo: z.string().default(""),
  category: z.enum(PARTNER_CATEGORIES).default("其他"),
  description: z.string().max(255).default(""),
  link: z.string().max(512).default(""),
  sortOrder: z.number().int().default(0),
  status: z.enum(["visible", "hidden"]).default("visible"),
});

export const partnerRouter = createRouter({
  list: authedQuery.query(async () => {
    return getDb().select().from(partners).orderBy(asc(partners.sortOrder));
  }),

  create: authedQuery.input(partnerInput).mutation(async ({ ctx, input }) => {
    const [{ id }] = await getDb()
      .insert(partners)
      .values(input)
      .$returningId();
    await writeLog({
      userId: ctx.user.id,
      userName: ctx.user.name ?? "",
      module: "合作商管理",
      action: "新增",
      detail: `新增合作商「${input.name}」`,
    });
    return { id };
  }),

  update: authedQuery
    .input(z.object({ id: z.number() }).and(partnerInput))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const { id, ...data } = input;
      // Logo 替换时保留上一版本，便于回退
      const existing = await db.query.partners.findFirst({
        where: eq(partners.id, id),
      });
      const logoChanged = existing && existing.logo !== data.logo;
      await db
        .update(partners)
        .set({
          ...data,
          ...(logoChanged ? { previousLogo: existing.logo } : {}),
        })
        .where(eq(partners.id, id));
      await writeLog({
        userId: ctx.user.id,
        userName: ctx.user.name ?? "",
        module: "合作商管理",
        action: logoChanged ? "替换Logo" : "更新",
        detail: `${logoChanged ? "替换 Logo 并更新" : "更新"}合作商「${input.name}」`,
      });
      return { ok: true };
    }),

  restorePreviousLogo: authedQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const existing = await db.query.partners.findFirst({
        where: eq(partners.id, input.id),
      });
      if (!existing?.previousLogo) throw new Error("没有可回退的历史 Logo");
      await db
        .update(partners)
        .set({ logo: existing.previousLogo, previousLogo: null })
        .where(eq(partners.id, input.id));
      await writeLog({
        userId: ctx.user.id,
        userName: ctx.user.name ?? "",
        module: "合作商管理",
        action: "回退Logo",
        detail: `回退合作商「${existing.name}」Logo 到上一版本`,
      });
      return { ok: true };
    }),

  setStatus: authedQuery
    .input(z.object({ id: z.number(), status: z.enum(["visible", "hidden"]) }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const partner = await db.query.partners.findFirst({
        where: eq(partners.id, input.id),
      });
      await db
        .update(partners)
        .set({ status: input.status })
        .where(eq(partners.id, input.id));
      await writeLog({
        userId: ctx.user.id,
        userName: ctx.user.name ?? "",
        module: "合作商管理",
        action: input.status === "hidden" ? "隐藏" : "恢复",
        detail: `合作商「${partner?.name ?? input.id}」${input.status === "hidden" ? "已隐藏" : "恢复展示"}`,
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
            .update(partners)
            .set({ sortOrder: i })
            .where(eq(partners.id, input.ids[i]));
        }
      });
      return { ok: true };
    }),

  remove: authedQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const partner = await db.query.partners.findFirst({
        where: eq(partners.id, input.id),
      });
      await db.delete(partners).where(eq(partners.id, input.id));
      await writeLog({
        userId: ctx.user.id,
        userName: ctx.user.name ?? "",
        module: "合作商管理",
        action: "删除",
        detail: `删除合作商「${partner?.name ?? input.id}」`,
      });
      return { ok: true };
    }),
});
