import {
  mysqlTable,
  mysqlEnum,
  serial,
  varchar,
  text,
  json,
  int,
  timestamp,
  bigint,
  index,
} from "drizzle-orm/mysql-core";
import type { ProjectMetaItem, ProjectImage } from "@contracts/content";

export const users = mysqlTable("users", {
  id: serial("id").primaryKey(),
  unionId: varchar("unionId", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }),
  email: varchar("email", { length: 320 }),
  avatar: text("avatar"),
  passwordHash: varchar("passwordHash", { length: 255 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
  lastSignInAt: timestamp("lastSignInAt").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ── 区块内容（单例配置，键值存储 JSON） ─────────────────────
export const siteSections = mysqlTable("site_sections", {
  id: serial("id").primaryKey(),
  key: varchar("key", { length: 64 }).notNull().unique(),
  value: json("value").$type<Record<string, unknown>>().notNull(),
  updatedAt: timestamp("updatedAt")
    .defaultNow()
    .notNull()
    .$onUpdate(() => new Date()),
});

export type SiteSection = typeof siteSections.$inferSelect;

// ── 精选案例 ─────────────────────────────────────────────
export const projects = mysqlTable(
  "projects",
  {
    id: serial("id").primaryKey(),
    slug: varchar("slug", { length: 32 }).notNull().unique(),
    title: varchar("title", { length: 128 }).notNull(),
    location: varchar("location", { length: 128 }).default("").notNull(),
    year: varchar("year", { length: 16 }).default("").notNull(),
    coverImage: text("coverImage"),
    subtitle: varchar("subtitle", { length: 255 }).default("").notNull(),
    meta: json("meta").$type<ProjectMetaItem[]>().notNull(),
    paragraphs: json("paragraphs").$type<string[]>().notNull(),
    images: json("images").$type<ProjectImage[]>().notNull(),
    featured: int("featured").default(1).notNull(),
    sortOrder: int("sortOrder").default(0).notNull(),
    status: mysqlEnum("status", ["draft", "published", "archived"])
      .default("draft")
      .notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt")
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  table => ({
    statusIdx: index("projects_status_idx").on(table.status),
    sortIdx: index("projects_sort_idx").on(table.sortOrder),
  })
);

export type Project = typeof projects.$inferSelect;
export type InsertProject = typeof projects.$inferInsert;

// ── 合作商 ───────────────────────────────────────────────
export const partners = mysqlTable(
  "partners",
  {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 128 }).notNull(),
    logo: text("logo"),
    category: mysqlEnum("category", [
      "材料供应",
      "软装配套",
      "施工协作",
      "其他",
    ])
      .default("其他")
      .notNull(),
    description: varchar("description", { length: 255 }).default("").notNull(),
    link: varchar("link", { length: 512 }).default("").notNull(),
    previousLogo: text("previousLogo"),
    sortOrder: int("sortOrder").default(0).notNull(),
    status: mysqlEnum("status", ["visible", "hidden"])
      .default("visible")
      .notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt")
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  table => ({
    statusIdx: index("partners_status_idx").on(table.status),
  })
);

export type Partner = typeof partners.$inferSelect;
export type InsertPartner = typeof partners.$inferInsert;

// ── 媒体库 ───────────────────────────────────────────────
export const mediaAssets = mysqlTable(
  "media_assets",
  {
    id: serial("id").primaryKey(),
    url: text("url").notNull(),
    filename: varchar("filename", { length: 255 }).notNull(),
    groupName: varchar("groupName", { length: 64 }).default("其他").notNull(),
    alt: varchar("alt", { length: 255 }).default("").notNull(),
    mime: varchar("mime", { length: 128 }).default("").notNull(),
    size: int("size").default(0).notNull(),
    uploadedBy: bigint("uploadedBy", { mode: "number", unsigned: true }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => ({
    groupIdx: index("media_group_idx").on(table.groupName),
  })
);

export type MediaAsset = typeof mediaAssets.$inferSelect;

// ── 发布版本快照 ──────────────────────────────────────────
export const contentVersions = mysqlTable("content_versions", {
  id: serial("id").primaryKey(),
  note: varchar("note", { length: 255 }).default("").notNull(),
  snapshot: json("snapshot").$type<Record<string, unknown>>().notNull(),
  createdBy: bigint("createdBy", { mode: "number", unsigned: true }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ContentVersion = typeof contentVersions.$inferSelect;

// ── 操作日志 ─────────────────────────────────────────────
export const auditLogs = mysqlTable(
  "audit_logs",
  {
    id: serial("id").primaryKey(),
    userId: bigint("userId", { mode: "number", unsigned: true }),
    userName: varchar("userName", { length: 255 }).default("").notNull(),
    module: varchar("module", { length: 64 }).notNull(),
    action: varchar("action", { length: 64 }).notNull(),
    detail: text("detail"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => ({
    moduleIdx: index("audit_module_idx").on(table.module),
  })
);

export type AuditLog = typeof auditLogs.$inferSelect;
