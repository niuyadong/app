import { authRouter } from "./auth-router";
import { createRouter, publicQuery } from "./middleware";
import { contentRouter } from "./content-router";
import { projectRouter } from "./project-router";
import { partnerRouter } from "./partner-router";
import { mediaRouter } from "./media-router";

export const appRouter = createRouter({
  ping: publicQuery.query(() => ({ ok: true, ts: Date.now() })),
  auth: authRouter,
  content: contentRouter,
  project: projectRouter,
  partner: partnerRouter,
  media: mediaRouter,
});

export type AppRouter = typeof appRouter;
