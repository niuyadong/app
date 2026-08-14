import type { Context } from "hono";
import { authenticateRequest } from "./kimi/auth";
import { getDb } from "./queries/connection";
import { mediaAssets } from "@db/schema";
import { writeLog } from "./queries/logs";
import fs from "fs";
import path from "path";
import crypto from "crypto";

const UPLOAD_DIR = path.resolve(process.cwd(), "uploads");
const MAX_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_MIME: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/svg+xml": ".svg",
  "image/bmp": ".bmp",
  "image/gif": ".gif",
};

function sanitizeFilename(name: string): string {
  return name
    .replace(/[^\w一-龥.-]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

export async function handleUpload(c: Context) {
  // 鉴权：复用 JWT 会话
  let user;
  try {
    user = await authenticateRequest(c.req.raw.headers);
  } catch {
    return c.json({ error: "未登录或登录已过期" }, 401);
  }
  if (!user) return c.json({ error: "未登录或登录已过期" }, 401);

  let body;
  try {
    body = await c.req.parseBody();
  } catch {
    return c.json({ error: "请求体解析失败" }, 400);
  }

  const file = body["file"];
  if (!(file instanceof File)) {
    return c.json({ error: "缺少文件字段 file" }, 400);
  }
  if (file.size > MAX_SIZE) {
    return c.json({ error: "文件超过 10MB 限制" }, 400);
  }
  const ext = ALLOWED_MIME[file.type];
  if (!ext) {
    return c.json(
      { error: "仅支持 JPG / PNG / WebP / SVG / BMP / GIF 图片" },
      400
    );
  }

  const group =
    typeof body["group"] === "string" && body["group"]
      ? (body["group"] as string).slice(0, 64)
      : "其他";
  const alt =
    typeof body["alt"] === "string"
      ? (body["alt"] as string).slice(0, 255)
      : "";

  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const base = sanitizeFilename(file.name.replace(/\.[^.]+$/, "")) || "image";
  const storedName = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}-${base}${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  fs.writeFileSync(path.join(UPLOAD_DIR, storedName), buffer);

  const url = `/api/uploads/${storedName}`;
  const [{ id }] = await getDb()
    .insert(mediaAssets)
    .values({
      url,
      filename: file.name,
      groupName: group,
      alt,
      mime: file.type,
      size: file.size,
      uploadedBy: user.id,
    })
    .$returningId();

  await writeLog({
    userId: user.id,
    userName: user.name ?? "",
    module: "媒体库",
    action: "上传",
    detail: `上传图片「${file.name}」(${Math.round(file.size / 1024)}KB)`,
  });

  return c.json({ id, url, filename: file.name });
}
