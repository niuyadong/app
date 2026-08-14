<script setup lang="ts">
import { ref, watch } from "vue";
import { ElMessage } from "element-plus";
import { Picture, UploadFilled } from "@element-plus/icons-vue";
import { trpc } from "@/lib/trpc";
import { uploadImage } from "@/lib/upload";
import type { MediaAsset } from "@db/schema";

const props = withDefaults(
  defineProps<{
    modelValue?: string;
    group?: string;
    label?: string;
    buttonText?: string;
  }>(),
  { group: "其他", buttonText: "" }
);
const emit = defineEmits<{ "update:modelValue": [url: string] }>();

const open = ref(false);
const tab = ref("library");
const media = ref<MediaAsset[]>([]);
const loadingMedia = ref(false);
const uploading = ref(false);
const alt = ref("");

watch(open, async v => {
  if (!v) return;
  loadingMedia.value = true;
  try {
    media.value = await trpc.media.list.query();
  } catch (e) {
    ElMessage.error(e instanceof Error ? e.message : "媒体库加载失败");
  } finally {
    loadingMedia.value = false;
  }
});

const pick = (url: string) => {
  emit("update:modelValue", url);
  open.value = false;
};

const onFileChange = async (e: Event) => {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = "";
  if (!file) return;
  uploading.value = true;
  try {
    const result = await uploadImage(file, props.group, alt.value);
    emit("update:modelValue", result.url);
    ElMessage.success("图片已上传");
    open.value = false;
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : "上传失败");
  } finally {
    uploading.value = false;
  }
};
</script>

<template>
  <div class="image-picker">
    <span v-if="label" class="image-picker__label">{{ label }}</span>
    <button type="button" class="image-picker__preview" @click="open = true">
      <img v-if="modelValue" :src="modelValue" alt="已选图片" />
      <span v-else class="image-picker__empty">
        <el-icon :size="20"><Picture /></el-icon>
        {{ buttonText || "点击选择或上传图片" }}
      </span>
    </button>
    <p v-if="modelValue" class="image-picker__path">{{ modelValue }}</p>

    <el-dialog v-model="open" title="选择图片" width="640px">
      <el-tabs v-model="tab">
        <el-tab-pane label="媒体库" name="library">
          <div v-if="loadingMedia" v-loading="true" style="height: 200px" />
          <el-empty
            v-else-if="!media.length"
            description="媒体库为空，请先上传图片"
          />
          <div v-else class="image-picker__grid">
            <button
              v-for="m in media"
              :key="m.id"
              type="button"
              class="image-picker__cell"
              :title="m.filename"
              @click="pick(m.url)"
            >
              <img :src="m.url" :alt="m.alt || m.filename" />
              <span class="image-picker__cell-name">{{ m.filename }}</span>
            </button>
          </div>
        </el-tab-pane>
        <el-tab-pane label="上传新图" name="upload">
          <el-form label-position="top">
            <el-form-item label="图片描述（alt 文本，建议填写）">
              <el-input v-model="alt" placeholder="例如：书香私宅客厅实景" />
            </el-form-item>
            <label
              class="image-picker__upload-btn"
              :class="{ disabled: uploading }"
            >
              <el-icon><UploadFilled /></el-icon>
              {{
                uploading
                  ? "上传中…"
                  : "选择文件上传（≤10MB，支持 JPG/PNG/WebP/SVG/BMP/GIF）"
              }}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/svg+xml,image/bmp,image/gif"
                style="display: none"
                :disabled="uploading"
                @change="onFileChange"
              />
            </label>
          </el-form>
        </el-tab-pane>
      </el-tabs>
    </el-dialog>
  </div>
</template>

<style scoped>
.image-picker__label {
  display: block;
  font-size: 13px;
  color: var(--zh-text-secondary);
  margin-bottom: 6px;
}
.image-picker__preview {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 112px;
  border: 1px dashed var(--zh-border-light);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.03);
  cursor: pointer;
  overflow: hidden;
  transition: border-color 0.2s;
}
.image-picker__preview:hover {
  border-color: var(--zh-accent);
}
.image-picker__preview img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
}
.image-picker__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--zh-text-muted);
}
.image-picker__path {
  margin: 4px 0 0;
  font-size: 11px;
  color: var(--zh-text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.image-picker__grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  max-height: 320px;
  overflow-y: auto;
}
.image-picker__cell {
  position: relative;
  aspect-ratio: 1;
  border: 1px solid var(--zh-border);
  border-radius: 6px;
  overflow: hidden;
  cursor: pointer;
  background: none;
  padding: 0;
  transition: border-color 0.2s;
}
.image-picker__cell:hover {
  border-color: var(--zh-accent);
}
.image-picker__cell img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.image-picker__cell-name {
  position: absolute;
  inset-inline: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  font-size: 10px;
  padding: 2px 4px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: left;
}
.image-picker__upload-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  height: 88px;
  border: 1px dashed var(--zh-border-light);
  border-radius: 8px;
  font-size: 13px;
  color: var(--zh-text-secondary);
  cursor: pointer;
  transition: border-color 0.2s;
  box-sizing: border-box;
}
.image-picker__upload-btn:hover {
  border-color: var(--zh-accent);
  color: var(--zh-accent);
}
.image-picker__upload-btn.disabled {
  opacity: 0.6;
  pointer-events: none;
}
</style>
