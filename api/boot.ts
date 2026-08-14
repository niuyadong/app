import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import type { HttpBindings } from "@hono/node-server";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { appRouter } from "./router";
import { createContext } from "./context";
import { env } from "./lib/env";
import { handleUpload } from "./upload";
import { bootstrapDatabase } from "./init-db";
import { serveStatic } from "@hono/node-server/serve-static";

const app = new Hono<{ Bindings: HttpBindings }>();

// 启动时确保数据库表结构就绪（空库自动导入官网初始内容）
void bootstrapDatabase();

app.use(bodyLimit({ maxSize: 50 * 1024 * 1024 }));
// 图片上传与媒体文件服务
app.post("/api/upload", handleUpload);
app.use(
  "/api/uploads/*",
  serveStatic({
    root: "./uploads",
    rewriteRequestPath: p => p.replace(/^\/api\/uploads/, ""),
  })
);
app.use("/api/trpc/*", async c => {
  return fetchRequestHandler({
    endpoint: "/api/trpc",
    req: c.req.raw,
    router: appRouter,
    createContext,
  });
});
app.all("/api/*", c => c.json({ error: "Not Found" }, 404));

export default app;

if (env.isProduction) {
  const { serve } = await import("@hono/node-server");
  const { serveStaticFiles } = await import("./lib/vite");
  serveStaticFiles(app);

  const port = parseInt(process.env.PORT || "3000");
  serve({ fetch: app.fetch, port }, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}
