<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { ElMessage, ElMessageBox } from "element-plus";
import { ArrowUp, ArrowDown, Plus } from "@element-plus/icons-vue";
import { trpc } from "@/lib/trpc";
import type { Project } from "@db/schema";

const router = useRouter();
const projects = ref<Project[]>([]);
const loading = ref(true);

const load = async () => {
  loading.value = true;
  try {
    projects.value = await trpc.project.list.query();
  } catch (e) {
    ElMessage.error(e instanceof Error ? e.message : "加载失败");
  } finally {
    loading.value = false;
  }
};
onMounted(load);

const STATUS = {
  draft: { label: "草稿", type: "info" as const },
  published: { label: "已发布", type: "success" as const },
  archived: { label: "已下架", type: "warning" as const },
};

const setStatus = async (p: Project, status: Project["status"]) => {
  try {
    await trpc.project.setStatus.mutate({ id: p.id, status });
    ElMessage.success("状态已更新");
    await load();
  } catch (e) {
    ElMessage.error(e instanceof Error ? e.message : "操作失败");
  }
};

const move = async (index: number, dir: -1 | 1) => {
  const ids = projects.value.map(p => p.id);
  const j = index + dir;
  if (j < 0 || j >= ids.length) return;
  [ids[index], ids[j]] = [ids[j], ids[index]];
  await trpc.project.reorder.mutate({ ids });
  await load();
};

const remove = async (p: Project) => {
  try {
    await ElMessageBox.confirm(
      `确定删除案例「${p.title}」？此操作不可恢复，建议改用「下架」。`,
      "删除案例",
      {
        type: "warning",
        confirmButtonText: "确认删除",
        cancelButtonText: "取消",
      }
    );
  } catch {
    return;
  }
  try {
    await trpc.project.remove.mutate({ id: p.id });
    ElMessage.success("案例已删除");
    await load();
  } catch (e) {
    ElMessage.error(e instanceof Error ? e.message : "删除失败");
  }
};
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h1 class="page-title">案例管理</h1>
        <p class="page-desc">
          官网「精选案例」画廊与详情页内容。实景照片优先，符合品牌「真实胜于华丽」原则。
        </p>
      </div>
      <el-button
        type="primary"
        :icon="Plus"
        @click="router.push('/projects/new')"
      >
        新增案例
      </el-button>
    </div>

    <el-table v-loading="loading" :data="projects" style="width: 100%">
      <el-table-column label="排序" width="70" align="center">
        <template #default="{ $index }">
          <div class="sort-btns">
            <el-button
              :icon="ArrowUp"
              size="small"
              text
              :disabled="$index === 0"
              @click="move($index, -1)"
            />
            <el-button
              :icon="ArrowDown"
              size="small"
              text
              :disabled="$index === projects.length - 1"
              @click="move($index, 1)"
              class="down-btn"
            />
          </div>
        </template>
      </el-table-column>
      <el-table-column label="封面" width="100">
        <template #default="{ row }">
          <img
            v-if="row.coverImage"
            :src="row.coverImage"
            :alt="row.title"
            class="cover"
            @error="row.coverImage = ''"
          />
          <span v-else class="no-img">无图</span>
        </template>
      </el-table-column>
      <el-table-column label="项目" min-width="220">
        <template #default="{ row }">
          <div class="proj-title">{{ row.title }}</div>
          <div class="proj-meta">
            {{ row.location }} · {{ row.year }} · 图集
            {{ row.images.length }} 张
          </div>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag
            :type="STATUS[row.status as keyof typeof STATUS].type"
            effect="plain"
          >
            {{ STATUS[row.status as keyof typeof STATUS].label }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="250" align="right">
        <template #default="{ row }">
          <el-button
            v-if="row.status !== 'published'"
            size="small"
            type="success"
            plain
            @click="setStatus(row, 'published')"
          >
            发布
          </el-button>
          <el-button
            v-else
            size="small"
            type="warning"
            plain
            @click="setStatus(row, 'archived')"
          >
            下架
          </el-button>
          <el-button size="small" @click="router.push(`/projects/${row.id}`)">
            编辑
          </el-button>
          <el-button size="small" type="danger" plain @click="remove(row)">
            删除
          </el-button>
        </template>
      </el-table-column>
      <template #empty>
        <el-empty description="暂无案例，点击右上角「新增案例」" />
      </template>
    </el-table>
  </div>
</template>

<style scoped>
.sort-btns {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
}
.down-btn {
  margin-left: 0;
}
.cover {
  width: 64px;
  height: 44px;
  object-fit: cover;
  border-radius: 4px;
}
.no-img {
  display: inline-flex;
  width: 64px;
  height: 44px;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 4px;
  font-size: 12px;
  color: var(--zh-text-muted);
}
.proj-title {
  font-size: 14px;
  color: var(--zh-text-primary);
}
.proj-meta {
  font-size: 12px;
  color: var(--zh-text-muted);
  margin-top: 2px;
}
</style>
