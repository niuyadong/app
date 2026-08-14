<script setup lang="ts">
import { onMounted, ref } from "vue";
import { ElMessage } from "element-plus";
import { trpc } from "@/lib/trpc";
import type { AuditLog } from "@db/schema";

const logs = ref<AuditLog[]>([]);
const loading = ref(true);

onMounted(async () => {
  try {
    logs.value = await trpc.content.logs.query({ limit: 200 });
  } catch (e) {
    ElMessage.error(e instanceof Error ? e.message : "加载失败");
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h1 class="page-title">操作日志</h1>
        <p class="page-desc">谁在何时对哪个模块做了什么操作，全程可追溯。</p>
      </div>
    </div>

    <el-table v-loading="loading" :data="logs" style="width: 100%">
      <el-table-column label="模块" width="120">
        <template #default="{ row }">
          <el-tag size="small" effect="plain">{{ row.module }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="action" label="操作" width="110" />
      <el-table-column
        prop="detail"
        label="详情"
        min-width="260"
        show-overflow-tooltip
      />
      <el-table-column label="操作人" width="130">
        <template #default="{ row }">
          <span style="color: var(--zh-text-muted)">{{
            row.userName || "—"
          }}</span>
        </template>
      </el-table-column>
      <el-table-column label="时间" width="190">
        <template #default="{ row }">
          <span style="color: var(--zh-text-muted)">
            {{ new Date(row.createdAt).toLocaleString("zh-CN") }}
          </span>
        </template>
      </el-table-column>
      <template #empty>
        <el-empty description="暂无操作记录" />
      </template>
    </el-table>
  </div>
</template>
