/**
 * 门户内容契约 —— 与至禾装饰官网 src/config.ts 的 TypeScript 接口一一对应。
 * 前后端共用，作为后台数据模型与前台渲染之间的数据契约。
 */

// ── 站点全局 ─────────────────────────────────────────────
export interface SiteConfigContent {
  language: string;
  siteTitle: string;
  siteDescription: string;
}

// ── 导航 ─────────────────────────────────────────────────
export interface NavLinkItem {
  label: string;
  targetId: string;
}

export interface NavigationContent {
  brandMark: string;
  brandLogo?: string;
  links: NavLinkItem[];
}

// ── Hero 首屏 ────────────────────────────────────────────
export interface HeroContent {
  wordmarkText: string;
  wordmarkLogo?: string;
  eyebrow: string;
  titleLine1: string;
  titleLine2: string;
  descriptionLine1: string;
  descriptionLine2: string;
  ctaText: string;
  ctaTargetId: string;
}

// ── 关于我们（服务流程时间轴） ────────────────────────────
export interface AboutStep {
  phase: string;
  items: string[];
}

export interface AboutContent {
  sectionLabel: string;
  title: string;
  intro: string;
  keywords: string[];
  steps: AboutStep[];
}

// ── 服务体系（五大经营类目） ──────────────────────────────
export interface ServiceCategory {
  title: string;
  items: string[];
}

export interface ServicesContent {
  sectionLabel: string;
  title: string;
  categories: ServiceCategory[];
}

// ── 设计哲学 ─────────────────────────────────────────────
export interface PhilosophyContent {
  eyebrow: string;
  title: string;
  body: string;
  rollingWords: string[];
}

// ── 材质词汇表 ───────────────────────────────────────────
export interface MediumItem {
  cn: string;
  en: string;
  description: string;
}

export interface MediumsContent {
  sectionLabel: string;
  items: MediumItem[];
}

// ── 页脚与联系信息 ────────────────────────────────────────
export interface FooterEntry {
  text: string;
  href?: string;
}

export interface FooterColumn {
  heading: string;
  entries: FooterEntry[];
}

export interface FooterContent {
  visionText: string;
  brandName: string;
  columns: FooterColumn[];
  copyright: string;
  videoPath: string;
  qrImage?: string;
}

export interface ContactContent {
  address: string;
  phone: string;
  email: string;
}

// ── 案例（精选作品集） ────────────────────────────────────
export interface ProjectMetaItem {
  label: string;
  value: string;
}

export interface ProjectImage {
  src: string;
  alt: string;
}

// ── 合作商 ───────────────────────────────────────────────
export const PARTNER_CATEGORIES = [
  "材料供应",
  "软装配套",
  "施工协作",
  "其他",
] as const;
export type PartnerCategory = (typeof PARTNER_CATEGORIES)[number];

// ── 区块内容键 ───────────────────────────────────────────
export const SECTION_KEYS = [
  "site",
  "navigation",
  "hero",
  "about",
  "services",
  "philosophy",
  "mediums",
  "footer",
  "contact",
] as const;
export type SectionKey = (typeof SECTION_KEYS)[number];

export const SECTION_LABELS: Record<SectionKey, string> = {
  site: "站点设置",
  navigation: "导航",
  hero: "首屏 Hero",
  about: "关于我们 / 服务流程",
  services: "服务体系（五大类目）",
  philosophy: "设计哲学",
  mediums: "材质词汇表",
  footer: "页脚",
  contact: "联系信息",
};

// ── 媒体分组 ─────────────────────────────────────────────
export const MEDIA_GROUPS = [
  "案例图片",
  "合作商Logo",
  "品牌标识",
  "二维码",
  "其他",
] as const;
export type MediaGroup = (typeof MEDIA_GROUPS)[number];

// ── 发布版本快照 ──────────────────────────────────────────
export interface SiteSnapshot {
  sections: Record<string, unknown>;
  projects: unknown[];
  partners: unknown[];
}
