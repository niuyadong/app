/**
 * 本地账号密码认证（替代 Kimi OAuth 登录）。
 *
 * 设计说明：
 * - 本地账号复用 users 表，unionId 约定为 `local:${username}`，与平台账号隔离；
 * - 密码使用 Node 内置 scrypt 加盐哈希（格式 scrypt:<salt>:<hash>），不明文存储；
 * - 登录成功后仍签发与平台一致的 JWT 会话（signSessionToken + kimi_sid Cookie），
 *   因此 authenticateRequest / upload 等既有鉴权链路无需改动。
 */
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { users } from "@db/schema";
import { getDb } from "./queries/connection";

/** 默认管理员账号（首次启动且不存在时自动创建，登录后请尽快修改密码） */
export const DEFAULT_ADMIN_USERNAME = "admin";
export const DEFAULT_ADMIN_PASSWORD = "admin123456";

export function localUnionId(username: string): string {
  return `local:${username.trim().toLowerCase()}`;
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, salt, hash] = stored.split(":");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const candidate = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return (
    candidate.length === expected.length && timingSafeEqual(candidate, expected)
  );
}

/** 首次启动时确保默认管理员存在（幂等） */
export async function ensureLocalAdmin() {
  const db = getDb();
  const unionId = localUnionId(DEFAULT_ADMIN_USERNAME);
  const existing = await db.query.users.findFirst({
    where: eq(users.unionId, unionId),
  });
  if (existing) {
    // 老版本创建的用户可能缺少密码哈希，补齐默认密码
    if (!existing.passwordHash) {
      await db
        .update(users)
        .set({ passwordHash: hashPassword(DEFAULT_ADMIN_PASSWORD) })
        .where(eq(users.id, existing.id));
      console.log("[auth] 已为默认管理员补齐密码哈希");
    }
    return;
  }
  await db.insert(users).values({
    unionId,
    name: "管理员",
    role: "admin",
    passwordHash: hashPassword(DEFAULT_ADMIN_PASSWORD),
    lastSignInAt: new Date(),
  });
  console.log(
    `[auth] 已创建默认管理员账号 ${DEFAULT_ADMIN_USERNAME}（请登录后尽快修改密码）`
  );
}
