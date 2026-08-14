<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { ArrowUp, ArrowDown, Plus, RefreshLeft } from "@element-plus/icons-vue";
import { trpc } from "@/lib/trpc";
import type { Partner } from "@db/schema";
import { PARTNER_CATEGORIES } from "@contracts/content";
import ImagePicker from "@/components/ImagePicker.vue";

const partners = ref<Partner[]>([]);
const loading = ref(true);
const dialogOpen = ref(false);
const editing = ref<Partner | null>(null);
const saving = ref(false);

const form = reactive({
  name: "",
  logo: "",
  category: "材料供应" as Partner["category"],
  description: "",
  link: "",
  status: "visible" as Partner["status"],
});

const load = async () => {
  loading.value = true;
  try {
    partners.value = await trpc.partner.list.query();
  } catch (e) {
    ElMessage.error(e instanceof Error ? e.message : "加载失败");
  } finally {
    loading.value = false;
  }
};
onMounted(load);

const openCreate = () => {
  editing.value = null;
  Object.assign(form, {
    name: "",
    logo: "",
    category: "材料供应",
    description: "",
    link: "",
    status: "visible",
  });
  dialogOpen.value = true;
};

const openEdit = (p: Partner) => {
  editing.value = p;
  Object.assign(form, {
    name: p.name,
    logo: p.logo ?? "",
    category: p.category,
    description: p.description,
    link: p.link,
    status: p.status,
  });
  dialogOpen.value = true;
};

const submit = async () => {
  if (!form.name.trim()) {
    ElMessage.error("请填写合作商名称");
    return;
  }
  saving.value = true;
  try {
    if (editing.value) {
      await trpc.partner.update.mutate({
        id: editing.value.id,
        ...form,
        sortOrder: 0,
      });
      ElMessage.success("合作商已保存");
    } else {
      await trpc.partner.create.mutate({ ...form, sortOrder: 0 });
      ElMessage.success("合作商已新增");
    }
    dialogOpen.value = false;
    await load();
  } catch (e) {
    ElMessage.error(e instanceof Error ? e.message : "保存失败");
  } finally {
    saving.value = false;
  }
};

const toggleStatus = async (p: Partner) => {
  await trpc.partner.setStatus.mutate({
    id: p.id,
    status: p.status === "visible" ? "hidden" : "visible",
  });
  await load();
};

const restoreLogo = async (p: Partner) => {
  try {
    await trpc.partner.restorePreviousLogo.mutate({ id: p.id });
    ElMessage.success("已回退到上一版 Logo");
    await load();
  } catch (e) {
    ElMessage.error(e instanceof Error ? e.message : "回退失败");
  }
};

const move = async (index: number, dir: -1 | 1) => {
  const ids = partners.value.map(p => p.id);
  const j = index + dir;
  if (j < 0 || j >= ids.length) return;
  [ids[index], ids[j]] = [ids[j], ids[index]];
  await trpc.partner.reorder.mutate({ ids });
  await load();
};

const remove = async (p: Partner) => {
  try {
    await ElMessageBox.confirm(
      `确定删除「${p.name}」？如仅是合作终止，建议使用「隐藏」保留记录。`,
      "删除合作商",
      {
        type: "warning",
        confirmButtonText: "确认删除",
        cancelButtonText: "取消",
      }
    );
  } catch {
    return;
  }
  await trpc.partner.remove.mutate({ id: p.id });
  ElMessage.success("合作商已删除");
  await load();
};
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h1 class="page-title">合作商管理</h1>
        <p class="page-desc">
          维护页脚「合作伙伴」Logo 墙的展示内容。合作终止请用「隐藏」而非删除。
        </p>
      </div>
      <el-button type="primary" :icon="Plus" @click="openCreate"
        >新增合作商</el-button
      >
    </div>

    <el-table v-loading="loading" :data="partners" style="width: 100%">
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
              :disabled="$index === partners.length - 1"
              @click="move($index, 1)"
              class="down-btn"
            />
          </div>
        </template>
      </el-table-column>
      <el-table-column label="Logo" width="110">
        <template #default="{ row }">
          <img v-if="row.logo" :src="row.logo" :alt="row.name" class="logo" />
          <span v-else class="no-logo">无Logo</span>
        </template>
      </el-table-column>
      <el-table-column label="合作商" min-width="200">
        <template #default="{ row }">
          <div class="p-name">{{ row.name }}</div>
          <div class="p-desc">{{ row.description || "—" }}</div>
        </template>
      </el-table-column>
      <el-table-column label="分类" width="110">
        <template #default="{ row }">
          <el-tag effect="plain">{{ row.category }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="90">
        <template #default="{ row }">
          <el-tag
            :type="row.status === 'visible' ? 'success' : 'info'"
            effect="plain"
          >
            {{ row.status === "visible" ? "展示中" : "已隐藏" }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="300" align="right">
        <template #default="{ row }">
          <el-button
            v-if="row.previousLogo"
            size="small"
            :icon="RefreshLeft"
            plain
            title="回退到上一版 Logo"
            @click="restoreLogo(row)"
          >
            回退Logo
          </el-button>
          <el-button size="small" plain @click="toggleStatus(row)">
            {{ row.status === "visible" ? "隐藏" : "恢复" }}
          </el-button>
          <el-button size="small" @click="openEdit(row)">编辑</el-button>
          <el-button size="small" type="danger" plain @click="remove(row)"
            >删除</el-button
          >
        </template>
      </el-table-column>
      <template #empty>
        <el-empty description="暂无合作商，点击右上角「新增合作商」" />
      </template>
    </el-table>

    <el-dialog
      v-model="dialogOpen"
      :title="editing ? '编辑合作商' : '新增合作商'"
      width="560px"
    >
      <el-form label-position="top">
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="名称 *">
              <el-input v-model="form.name" placeholder="合作商名称" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="分类">
              <el-select v-model="form.category" style="width: 100%">
                <el-option
                  v-for="c in PARTNER_CATEGORIES"
                  :key="c"
                  :label="c"
                  :value="c"
                />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item
          :label="
            editing ? 'Logo（选择新图即替换，旧版自动保留可回退）' : 'Logo'
          "
        >
          <ImagePicker v-model="form.logo" group="合作商Logo" />
        </el-form-item>
        <el-form-item label="合作简介（≤100 字）">
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="2"
            maxlength="100"
            show-word-limit
          />
        </el-form-item>
        <el-form-item label="外链（可选）">
          <el-input v-model="form.link" placeholder="https://" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogOpen = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submit"
          >保存</el-button
        >
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.sort-btns {
  display: flex;
  flex-direction: column;
}
.down-btn {
  margin-left: 0;
}
.logo {
  width: 72px;
  height: 40px;
  object-fit: contain;
  background: rgba(255, 255, 255, 0.06);
  border-radius: 4px;
  padding: 4px;
}
.no-logo {
  display: inline-flex;
  width: 72px;
  height: 40px;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 4px;
  font-size: 12px;
  color: var(--zh-text-muted);
}
.p-name {
  font-size: 14px;
  color: var(--zh-text-primary);
}
.p-desc {
  font-size: 12px;
  color: var(--zh-text-muted);
  margin-top: 2px;
  max-width: 260px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
