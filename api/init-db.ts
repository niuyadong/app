/**
 * 启动时数据库自举：
 * 1. ensureSchema —— CREATE TABLE IF NOT EXISTS（幂等、非破坏性）
 * 2. seedAll —— 当内容表为空时导入官网初始内容（幂等）
 * 正常情况下 drizzle-kit push 已建表时，此逻辑自动跳过。
 */
import { sql } from "drizzle-orm";
import { eq } from "drizzle-orm";
import { getDb } from "./queries/connection";
import { siteSections, projects, partners } from "@db/schema";
import { sections, seedProjects, seedPartners } from "./seed-data";
import { ensureLocalAdmin } from "./password";

const DDL = [
  `CREATE TABLE IF NOT EXISTS users (
    id bigint unsigned NOT NULL AUTO_INCREMENT PRIMARY KEY,
    unionId varchar(255) NOT NULL UNIQUE,
    name varchar(255),
    email varchar(320),
    avatar text,
    passwordHash varchar(255),
    role enum('user','admin') NOT NULL DEFAULT 'user',
    createdAt timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updatedAt timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
    lastSignInAt timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS site_sections (
    id bigint unsigned NOT NULL AUTO_INCREMENT PRIMARY KEY,
    \`key\` varchar(64) NOT NULL UNIQUE,
    value json NOT NULL,
    updatedAt timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS projects (
    id bigint unsigned NOT NULL AUTO_INCREMENT PRIMARY KEY,
    slug varchar(32) NOT NULL UNIQUE,
    title varchar(128) NOT NULL,
    location varchar(128) NOT NULL DEFAULT '',
    year varchar(16) NOT NULL DEFAULT '',
    coverImage text,
    subtitle varchar(255) NOT NULL DEFAULT '',
    meta json NOT NULL,
    paragraphs json NOT NULL,
    images json NOT NULL,
    featured int NOT NULL DEFAULT 1,
    sortOrder int NOT NULL DEFAULT 0,
    status enum('draft','published','archived') NOT NULL DEFAULT 'draft',
    createdAt timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updatedAt timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS partners (
    id bigint unsigned NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name varchar(128) NOT NULL,
    logo text,
    category enum('材料供应','软装配套','施工协作','其他') NOT NULL DEFAULT '其他',
    description varchar(255) NOT NULL DEFAULT '',
    link varchar(512) NOT NULL DEFAULT '',
    previousLogo text,
    sortOrder int NOT NULL DEFAULT 0,
    status enum('visible','hidden') NOT NULL DEFAULT 'visible',
    createdAt timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updatedAt timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS media_assets (
    id bigint unsigned NOT NULL AUTO_INCREMENT PRIMARY KEY,
    url text NOT NULL,
    filename varchar(255) NOT NULL,
    groupName varchar(64) NOT NULL DEFAULT '其他',
    alt varchar(255) NOT NULL DEFAULT '',
    mime varchar(128) NOT NULL DEFAULT '',
    size int NOT NULL DEFAULT 0,
    uploadedBy bigint unsigned,
    createdAt timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS content_versions (
    id bigint unsigned NOT NULL AUTO_INCREMENT PRIMARY KEY,
    note varchar(255) NOT NULL DEFAULT '',
    snapshot json NOT NULL,
    createdBy bigint unsigned,
    createdAt timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS audit_logs (
    id bigint unsigned NOT NULL AUTO_INCREMENT PRIMARY KEY,
    userId bigint unsigned,
    userName varchar(255) NOT NULL DEFAULT '',
    module varchar(64) NOT NULL,
    action varchar(64) NOT NULL,
    detail text,
    createdAt timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
];

export async function ensureSchema() {
  const db = getDb();
  for (const statement of DDL) {
    await db.execute(sql.raw(statement));
  }
  await ensurePasswordHashColumn();
}

/**
 * 老库升级：早期版本 users 表无 passwordHash 列，幂等补齐。
 * 补列后通过 information_schema 复核，失败会抛出明确错误（交由重试/日志暴露），
 * 不再静默吞掉。
 */
async function ensurePasswordHashColumn() {
  const db = getDb();
  try {
    await db.execute(
      sql.raw(`ALTER TABLE users ADD COLUMN passwordHash varchar(255)`)
    );
    console.log("[init-db] users 表已补充 passwordHash 列");
    return;
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (/duplicate column/i.test(msg)) {
      return; // 列已存在，正常
    }
    // 权限不足等其他错误：打印出来，继续用 information_schema 复核
    console.warn("[init-db] ALTER users 补列异常（将复核列是否存在）:", msg);
  }

  const result = (await db.execute(
    sql.raw(
      `SELECT COUNT(*) AS c FROM information_schema.COLUMNS
       WHERE TABLE_SCHEMA = DATABASE()
         AND TABLE_NAME = 'users'
         AND COLUMN_NAME = 'passwordHash'`
    )
  )) as unknown;
  const rows =
    Array.isArray(result) && Array.isArray(result[0]) ? result[0] : result;
  const count = Number((rows as Array<{ c?: number }>)?.[0]?.c ?? 0);
  if (count < 1) {
    throw new Error(
      "[init-db] users 表缺少 passwordHash 列且自动补列失败。" +
        "请在数据库中手动执行：ALTER TABLE users ADD COLUMN passwordHash varchar(255);"
    );
  }
}

export async function seedAll() {
  const db = getDb();

  for (const [key, value] of Object.entries(sections)) {
    await db
      .insert(siteSections)
      .values({ key, value: value as Record<string, unknown> })
      .onDuplicateKeyUpdate({
        set: { value: value as Record<string, unknown> },
      });
  }

  for (const p of seedProjects) {
    const existing = await db.query.projects.findFirst({
      where: eq(projects.slug, p.slug),
    });
    if (existing) {
      await db.update(projects).set(p).where(eq(projects.id, existing.id));
    } else {
      await db.insert(projects).values(p);
    }
  }

  for (const p of seedPartners) {
    const existing = await db.query.partners.findFirst({
      where: eq(partners.name, p.name),
    });
    if (!existing) {
      await db.insert(partners).values(p);
    }
  }
}

function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/** 单次初始化：建表 + 空库时导入初始数据 + 确保默认管理员存在 */
async function bootstrapOnce() {
  await ensureSchema();
  const existing = await getDb().query.siteSections.findFirst();
  if (!existing) {
    await seedAll();
    console.log("[init-db] 空库检测：已导入官网初始内容");
  }
  await ensureLocalAdmin();
}

/**
 * 服务器启动时调用，带重试：
 * 冷启动时数据库（privatelink）可能暂时不可达，最多重试 6 次，间隔递增，
 * 避免因一次性失败导致后续所有请求都报错。
 */
export async function bootstrapDatabase() {
  const maxAttempts = 6;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      await bootstrapOnce();
      console.log("[init-db] 数据库就绪");
      return;
    } catch (err) {
      console.error(
        `[init-db] 数据库初始化失败（第 ${attempt}/${maxAttempts} 次）:`,
        err
      );
      if (attempt < maxAttempts) {
        await sleep(3000 * attempt);
      }
    }
  }
  console.error(
    "[init-db] 多次重试后数据库仍未就绪。请检查 DATABASE_URL 网络连通性，" +
      "或在数据库中手动执行：ALTER TABLE users ADD COLUMN passwordHash varchar(255);"
  );
}
