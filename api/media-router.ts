import { z } from "zod";
import { createRouter, authedQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { mediaAssets } from "@db/schema";
import { eq, desc } from "drizzle-orm";
import { writeLog } from "./queries/logs";

export const mediaRouter = createRouter({
  list: authedQuery
    .input(z.object({ group: z.string().optional() }).optional())
    .query(async ({ input }) => {
      const db = getDb();
      if (input?.group) {
        return db
          .select()
          .from(mediaAssets)
          .where(eq(mediaAssets.groupName, input.group))
          .orderBy(desc(mediaAssets.createdAt));
      }
      return db.select().from(mediaAssets).orderBy(desc(mediaAssets.createdAt));
    }),

  update: authedQuery
    .input(
      z.object({
        id: z.number(),
        alt: z.string().max(255).optional(),
        groupName: z.string().max(64).optional(),
      })
    )
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      await getDb().update(mediaAssets).set(data).where(eq(mediaAssets.id, id));
      return { ok: true };
    }),

  remove: authedQuery
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
      const db = getDb();
      const asset = await db.query.mediaAssets.findFirst({
        where: eq(mediaAssets.id, input.id),
      });
      await db.delete(mediaAssets).where(eq(mediaAssets.id, input.id));
      await writeLog({
        userId: ctx.user.id,
        userName: ctx.user.name ?? "",
        module: "媒体库",
        action: "删除",
        detail: `删除文件「${asset?.filename ?? input.id}」`,
      });
      return { ok: true };
    }),
});
