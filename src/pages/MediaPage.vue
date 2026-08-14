<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import { Delete, UploadFilled } from "@element-plus/icons-vue";
import { trpc } from "@/lib/trpc";
import { uploadImage } from "@/lib/upload";
import { MEDIA_GROUPS } from "@contracts/content";
import type { MediaAsset } from "@db/schema";

const media = ref<MediaAsset[]>([]);
const loading = ref(true);
const uploading = ref(false);
const group = ref("全部");
const uploadGroup = ref<string>(MEDIA_GROUPS[0]);

const load = async () => {
  loading.value = true;
  try {
    media.value = await trpc.media.list.query(
      group.value === "全部" ? undefined : { group: group.value }
    );
  } catch (e) {
    ElMessage.error(e instanceof Error ? e.message : "加载失败");
  } finally {
    loading.value = false;
  }
};
onMounted(load);
watch(group, load);

const onFilesChange = async (e: Event) => {
  const input = e.target as HTMLInputElement;
  const files = input.files;
  input.value = "";
  if (!files?.length) return;
  uploading.value = true;
  let ok = 0;
  for (const file of Array.from(files)) {
    try {
      await uploadImage(file, uploadGroup.value);
      ok++;
    } catch (err) {
      ElMessage.error(
        `${file.name}：${err instanceof Error ? err.message : "上传失败"}`
      );
    }
  }
  if (ok) ElMessage.success(`成功上传 ${ok} 个文件`);
  uploading.value = false;
  await load();
};

const saveAlt = async (m: MediaAsset) => {
  try {
    await trpc.media.update.mutate({ id: m.id, alt: m.alt });
    ElMessage.success("已保存");
  } catch (e) {
    ElMessage.error(e instanceof Error ? e.message : "保存失败");
  }
};

const remove = async (m: MediaAsset) => {
  try {
    await ElMessageBox.confirm(
      `确定删除「${m.filename}」？正在引用该图片的内容将显示异常。`,
      "删除文件",
      {
        type: "warning",
        confirmButtonText: "确认删除",
        cancelButtonText: "取消",
      }
    );
  } catch {
    return;
  }
  await trpc.media.remove.mutate({ id: m.id });
  ElMessage.success("文件已删除");
  await load();
};
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h1 class="page-title">媒体库</h1>
        <p class="page-desc">
          统一管理官网图片资源。替换图片时引用处自动生效。
        </p>
      </div>
      <div style="display: flex; gap: 10px; align-items: center">
        <el-select v-model="group" style="width: 140px">
          <el-option label="全部分组" value="全部" />
          <el-option v-for="g in MEDIA_GROUPS" :key="g" :label="g" :value="g" />
        </el-select>
        <el-select v-model="uploadGroup" style="width: 160px">
          <el-option
            v-for="g in MEDIA_GROUPS"
            :key="g"
            :label="`上传到：${g}`"
            :value="g"
          />
        </el-select>
        <label class="upload-btn" :class="{ disabled: uploading }">
          <el-icon><UploadFilled /></el-icon>
          {{ uploading ? "上传中…" : "批量上传" }}
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/svg+xml,image/bmp,image/gif"
            style="display: none"
            :disabled="uploading"
            @change="onFilesChange"
          />
        </label>
      </div>
    </div>

    <div v-if="loading" v-loading="true" style="height: 300px" />
    <el-empty
      v-else-if="!media.length"
      description="暂无文件，点击「批量上传」添加图片"
    />

    <div v-else class="media-grid">
      <div v-for="m in media" :key="m.id" class="media-cell">
        <div class="media-cell__thumb">
          <img :src="m.url" :alt="m.alt || m.filename" />
          <el-button
            class="media-cell__del"
            :icon="Delete"
            circle
            size="small"
            @click="remove(m)"
          />
        </div>
        <div class="media-cell__body">
          <div class="media-cell__name">
            <span>{{ m.filename }}</span>
            <el-tag size="small" effect="plain">{{ m.groupName }}</el-tag>
          </div>
          <el-input
            v-model="m.alt"
            size="small"
            placeholder="alt 描述文本（建议填写）"
            @change="saveAlt(m)"
          />
          <div class="media-cell__meta">{{ Math.round(m.size / 1024) }}KB</div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.upload-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 32px;
  padding: 0 16px;
  border-radius: 4px;
  background: var(--el-color-primary);
  color: #050a0f;
  font-size: 14px;
  cursor: pointer;
}
.upload-btn:hover {
  background: var(--el-color-primary-light-3);
}
.upload-btn.disabled {
  opacity: 0.6;
  pointer-events: none;
}
.media-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 14px;
}
.media-cell {
  border: 1px solid var(--zh-border);
  border-radius: 8px;
  overflow: hidden;
  background: var(--zh-bg-secondary);
}
.media-cell__thumb {
  position: relative;
  aspect-ratio: 16 / 10;
  background: rgba(255, 255, 255, 0.03);
}
.media-cell__thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.media-cell__del {
  position: absolute;
  top: 6px;
  right: 6px;
  background: rgba(0, 0, 0, 0.55);
  color: #fff;
  border: none;
  opacity: 0;
  transition: opacity 0.2s;
}
.media-cell:hover .media-cell__del {
  opacity: 1;
}
.media-cell__body {
  padding: 8px 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.media-cell__name {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-size: 12px;
}
.media-cell__name span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.media-cell__meta {
  font-size: 11px;
  color: var(--zh-text-muted);
}
</style>
