<script setup lang="ts">
import { onMounted, ref } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { Promotion, RefreshLeft } from "@element-plus/icons-vue";
import { trpc } from "@/lib/trpc";

interface VersionRow {
  id: number;
  note: string;
  createdBy: number | null;
  createdAt: Date;
}

const versions = ref<VersionRow[]>([]);
const loading = ref(true);
const publishing = ref(false);
const note = ref("");

const load = async () => {
  loading.value = true;
  try {
    versions.value = await trpc.content.listVersions.query();
  } catch (e) {
    ElMessage.error(e instanceof Error ? e.message : "加载失败");
  } finally {
    loading.value = false;
  }
};
onMounted(load);

const publish = async () => {
  publishing.value = true;
  try {
    await trpc.content.publish.mutate({ note: note.value || undefined });
    note.value = "";
    ElMessage.success("版本快照已创建");
    await load();
  } catch (e) {
    ElMessage.error(e instanceof Error ? e.message : "发布失败");
  } finally {
    publishing.value = false;
  }
};

const rollback = async (v: VersionRow) => {
  try {
    await ElMessageBox.confirm(
      `当前区块内容、案例与合作商数据将被版本 #${v.id} 的快照覆盖。建议先创建一个新版本快照保存当前状态。确定回滚？`,
      `回滚到版本 #${v.id}`,
      {
        type: "warning",
        confirmButtonText: "确认回滚",
        cancelButtonText: "取消",
      }
    );
  } catch {
    return;
  }
  try {
    await trpc.content.rollback.mutate({ versionId: v.id });
    ElMessage.success("已回滚到所选版本");
  } catch (e) {
    ElMessage.error(e instanceof Error ? e.message : "回滚失败");
  }
};
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h1 class="page-title">发布与版本</h1>
        <p class="page-desc">
          内容修改即时生效；在此创建版本快照以便追溯与一键回滚。
        </p>
      </div>
    </div>

    <el-card shadow="never" class="pub-card">
      <template #header>创建新版本</template>
      <div class="pub-row">
        <el-input
          v-model="note"
          placeholder="版本备注（可选），如：上线书香私宅新实景图"
          maxlength="255"
        />
        <el-button
          type="primary"
          :icon="Promotion"
          :loading="publishing"
          @click="publish"
        >
          创建版本快照
        </el-button>
      </div>
    </el-card>

    <el-card shadow="never" class="pub-card">
      <template #header>历史版本</template>
      <el-table v-loading="loading" :data="versions" style="width: 100%">
        <el-table-column label="版本" width="90">
          <template #default="{ row }">
            <span style="font-weight: 500">#{{ row.id }}</span>
          </template>
        </el-table-column>
        <el-table-column label="备注" min-width="220">
          <template #default="{ row }">{{ row.note || "—" }}</template>
        </el-table-column>
        <el-table-column label="创建时间" width="200">
          <template #default="{ row }">
            <span style="color: var(--zh-text-muted)">
              {{ new Date(row.createdAt).toLocaleString("zh-CN") }}
            </span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120" align="right">
          <template #default="{ row }">
            <el-button
              size="small"
              :icon="RefreshLeft"
              plain
              @click="rollback(row)"
            >
              回滚
            </el-button>
          </template>
        </el-table-column>
        <template #empty>
          <el-empty description="暂无版本，先创建第一个快照" />
        </template>
      </el-table>
    </el-card>
  </div>
</template>

<style scoped>
.pub-card {
  --el-card-border-color: var(--zh-border);
  background: var(--zh-bg-secondary);
  margin-bottom: 20px;
}
.pub-row {
  display: flex;
  gap: 12px;
}
</style>
