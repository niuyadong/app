<script setup lang="ts">
import { onMounted, ref } from "vue";
import { trpc } from "@/lib/trpc";
import type { AuditLog } from "@db/schema";
import {
  FolderOpened,
  Connection,
  Picture,
  Promotion,
} from "@element-plus/icons-vue";

interface Stats {
  projectCount: number;
  publishedProjectCount: number;
  partnerCount: number;
  visiblePartnerCount: number;
  mediaCount: number;
  lastPublishedAt: Date | null;
}

const stats = ref<Stats | null>(null);
const logs = ref<AuditLog[]>([]);

onMounted(async () => {
  const [s, l] = await Promise.all([
    trpc.content.stats.query(),
    trpc.content.logs.query({ limit: 8 }),
  ]);
  stats.value = s;
  logs.value = l;
});

const cards = () => [
  {
    title: "案例作品",
    value: stats.value?.projectCount,
    sub: `${stats.value?.publishedProjectCount ?? 0} 个已发布`,
    icon: FolderOpened,
    to: "/projects",
  },
  {
    title: "合作商",
    value: stats.value?.partnerCount,
    sub: `${stats.value?.visiblePartnerCount ?? 0} 个展示中`,
    icon: Connection,
    to: "/partners",
  },
  {
    title: "媒体文件",
    value: stats.value?.mediaCount,
    sub: "图片与素材",
    icon: Picture,
    to: "/media",
  },
  {
    title: "最近发布",
    value: stats.value?.lastPublishedAt
      ? new Date(stats.value.lastPublishedAt).toLocaleDateString("zh-CN")
      : "—",
    sub: stats.value?.lastPublishedAt
      ? new Date(stats.value.lastPublishedAt).toLocaleTimeString("zh-CN")
      : "尚未发布过版本",
    icon: Promotion,
    to: "/publish",
  },
];
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h1 class="page-title">仪表盘</h1>
        <p class="page-desc">
          官网内容概览。修改内容后，请到「发布与版本」创建版本快照。
        </p>
      </div>
    </div>

    <div class="stat-grid">
      <router-link
        v-for="c in cards()"
        :key="c.title"
        :to="c.to"
        class="stat-card"
      >
        <div class="stat-card__head">
          <span>{{ c.title }}</span>
          <el-icon :size="16" color="#30b0d0"
            ><component :is="c.icon"
          /></el-icon>
        </div>
        <div class="stat-card__value font-serif-display">
          {{ c.value ?? "…" }}
        </div>
        <div class="stat-card__sub">{{ c.sub }}</div>
      </router-link>
    </div>

    <el-card class="recent-card" shadow="never">
      <template #header><span>最近操作</span></template>
      <el-empty v-if="!logs.length" description="暂无操作记录" />
      <div v-for="log in logs" :key="log.id" class="log-row">
        <el-tag size="small" effect="plain">{{ log.module }}</el-tag>
        <span class="log-row__action">{{ log.action }}</span>
        <span class="log-row__detail">{{ log.detail }}</span>
        <span class="log-row__time">
          {{ new Date(log.createdAt).toLocaleString("zh-CN") }}
        </span>
      </div>
    </el-card>
  </div>
</template>

<style scoped>
.stat-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 16px;
  margin-bottom: 24px;
}
.stat-card {
  display: block;
  background: var(--zh-bg-secondary);
  border: 1px solid var(--zh-border);
  border-radius: 10px;
  padding: 18px 20px;
  text-decoration: none;
  color: inherit;
  transition: border-color 0.2s;
}
.stat-card:hover {
  border-color: rgba(48, 176, 208, 0.4);
}
.stat-card__head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
  color: var(--zh-text-muted);
}
.stat-card__value {
  font-size: 26px;
  margin-top: 10px;
  letter-spacing: 0.05em;
}
.stat-card__sub {
  font-size: 12px;
  color: var(--zh-text-muted);
  margin-top: 4px;
}
.recent-card {
  --el-card-border-color: var(--zh-border);
  background: var(--zh-bg-secondary);
}
.log-row {
  display: flex;
  align-items: baseline;
  gap: 12px;
  padding: 8px 0;
  border-bottom: 1px solid var(--zh-border);
  font-size: 13px;
}
.log-row:last-child {
  border-bottom: none;
}
.log-row__action {
  color: var(--zh-text-secondary);
  flex-shrink: 0;
}
.log-row__detail {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.log-row__time {
  font-size: 12px;
  color: var(--zh-text-muted);
  flex-shrink: 0;
}
</style>
