<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ElMessage } from "element-plus";
import { ArrowLeft, Delete, Plus } from "@element-plus/icons-vue";
import { trpc } from "@/lib/trpc";
import ImagePicker from "@/components/ImagePicker.vue";
import KVListEditor from "@/components/KVListEditor.vue";

interface ImageItem {
  src: string;
  alt: string;
}

const route = useRoute();
const router = useRouter();
const isNew = computed(() => route.params.id === "new");
const loading = ref(!isNew.value);
const saving = ref(false);

const form = reactive({
  slug: "",
  title: "",
  location: "",
  year: "",
  coverImage: "",
  subtitle: "",
  meta: [] as { label: string; value: string }[],
  paragraphs: [""] as string[],
  images: [] as ImageItem[],
  featured: 1,
  status: "draft" as "draft" | "published" | "archived",
});

onMounted(async () => {
  if (isNew.value) return;
  try {
    const p = await trpc.project.byId.query({ id: Number(route.params.id) });
    if (!p) {
      ElMessage.error("案例不存在");
      router.push("/projects");
      return;
    }
    Object.assign(form, {
      slug: p.slug,
      title: p.title,
      location: p.location,
      year: p.year,
      coverImage: p.coverImage ?? "",
      subtitle: p.subtitle,
      meta: p.meta,
      paragraphs: p.paragraphs.length ? p.paragraphs : [""],
      images: p.images,
      featured: p.featured,
      status: p.status,
    });
  } catch (e) {
    ElMessage.error(e instanceof Error ? e.message : "加载失败");
  } finally {
    loading.value = false;
  }
});

const addImage = (url: string) => {
  form.images.push({ src: url, alt: "" });
};

const submit = async () => {
  if (!form.title.trim()) {
    ElMessage.error("请填写项目名称");
    return;
  }
  saving.value = true;
  const payload = {
    ...form,
    slug: form.slug.trim() || String(Date.now()).slice(-6),
    paragraphs: form.paragraphs.filter(p => p.trim()),
    meta: form.meta.filter(m => m.label.trim() || m.value.trim()),
    sortOrder: 0,
  };
  try {
    if (isNew.value) {
      await trpc.project.create.mutate(payload);
      ElMessage.success("案例已创建");
    } else {
      await trpc.project.update.mutate({
        id: Number(route.params.id),
        ...payload,
      });
      ElMessage.success("案例已保存");
    }
    router.push("/projects");
  } catch (e) {
    ElMessage.error(e instanceof Error ? e.message : "保存失败");
  } finally {
    saving.value = false;
  }
};
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <div style="display: flex; align-items: center; gap: 12px">
        <el-button
          :icon="ArrowLeft"
          circle
          text
          @click="router.push('/projects')"
        />
        <h1 class="page-title">
          {{ isNew ? "新增案例" : `编辑案例：${form.title || "…"}` }}
        </h1>
      </div>
    </div>

    <div v-if="loading" v-loading="true" style="height: 300px" />

    <template v-else>
      <el-card shadow="never" class="form-card">
        <template #header>基本信息</template>
        <el-form label-position="top">
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="项目名称 *">
                <el-input v-model="form.title" placeholder="如：书香私宅" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="项目编号（slug）">
                <el-input
                  v-model="form.slug"
                  placeholder="如：005（留空自动生成）"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="项目位置">
                <el-input
                  v-model="form.location"
                  placeholder="如：项城·如意湖"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="年份">
                <el-input v-model="form.year" placeholder="如：2026" />
              </el-form-item>
            </el-col>
            <el-col :span="24">
              <el-form-item label="一句话简介">
                <el-input
                  v-model="form.subtitle"
                  placeholder="如：宋式美学新中式，极简线条与原木基底重构东方禅意"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="状态">
                <el-select v-model="form.status" style="width: 100%">
                  <el-option label="草稿" value="draft" />
                  <el-option label="已发布" value="published" />
                  <el-option label="已下架" value="archived" />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="首页精选">
                <el-select v-model="form.featured" style="width: 100%">
                  <el-option label="展示在首页画廊" :value="1" />
                  <el-option label="不在首页展示" :value="0" />
                </el-select>
              </el-form-item>
            </el-col>
          </el-row>
        </el-form>
      </el-card>

      <el-card shadow="never" class="form-card">
        <template #header>封面图</template>
        <ImagePicker v-model="form.coverImage" group="案例图片" />
      </el-card>

      <el-card shadow="never" class="form-card">
        <template #header>项目属性（类型 / 面积 / 周期 / 主材）</template>
        <KVListEditor v-model="form.meta" />
      </el-card>

      <el-card shadow="never" class="form-card">
        <template #header>项目详情段落</template>
        <div v-for="(_, i) in form.paragraphs" :key="i" class="para-row">
          <el-input
            v-model="form.paragraphs[i]"
            type="textarea"
            :rows="3"
            :placeholder="`第 ${i + 1} 段`"
          />
          <el-button
            :icon="Delete"
            circle
            text
            type="danger"
            @click="form.paragraphs.splice(i, 1)"
          />
        </div>
        <el-button size="small" :icon="Plus" @click="form.paragraphs.push('')">
          添加段落
        </el-button>
      </el-card>

      <el-card shadow="never" class="form-card">
        <template #header>详情图集（{{ form.images.length }} 张）</template>
        <div class="img-grid">
          <div v-for="(img, i) in form.images" :key="i" class="img-cell">
            <div class="img-cell__wrap">
              <img :src="img.src" :alt="img.alt || `图集第 ${i + 1} 张`" />
              <el-button
                class="img-cell__del"
                :icon="Delete"
                circle
                size="small"
                @click="form.images.splice(i, 1)"
              />
            </div>
            <el-input
              v-model="img.alt"
              size="small"
              placeholder="图片描述（alt 文本）"
            />
          </div>
        </div>
        <ImagePicker
          :model-value="''"
          group="案例图片"
          label="添加图集图片"
          button-text="点击添加图集图片"
          @update:model-value="addImage"
        />
      </el-card>

      <div class="form-actions">
        <el-button @click="router.push('/projects')">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submit">
          {{ isNew ? "创建案例" : "保存修改" }}
        </el-button>
      </div>
    </template>
  </div>
</template>

<style scoped>
.form-card {
  --el-card-border-color: var(--zh-border);
  background: var(--zh-bg-secondary);
  margin-bottom: 20px;
}
.para-row {
  display: flex;
  gap: 8px;
  margin-bottom: 10px;
  align-items: flex-start;
}
.img-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 12px;
  margin-bottom: 16px;
}
.img-cell {
  border: 1px solid var(--zh-border);
  border-radius: 8px;
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.img-cell__wrap {
  position: relative;
}
.img-cell__wrap img {
  width: 100%;
  height: 128px;
  object-fit: cover;
  border-radius: 6px;
  display: block;
}
.img-cell__del {
  position: absolute;
  top: 6px;
  right: 6px;
  background: rgba(0, 0, 0, 0.55);
  color: #fff;
  border: none;
}
.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding-bottom: 24px;
}
</style>
