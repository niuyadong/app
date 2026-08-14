<script setup lang="ts">
import { onMounted, ref } from "vue";
import { ElMessage } from "element-plus";
import { Delete, Plus } from "@element-plus/icons-vue";
import { trpc } from "@/lib/trpc";
import {
  SECTION_LABELS,
  type SectionKey,
  type NavigationContent,
  type HeroContent,
  type AboutContent,
  type ServicesContent,
  type PhilosophyContent,
  type MediumsContent,
  type FooterContent,
  type ContactContent,
  type SiteConfigContent,
} from "@contracts/content";
import ImagePicker from "@/components/ImagePicker.vue";
import StringListEditor from "@/components/StringListEditor.vue";

type AnyRecord = Record<string, any>;

const loading = ref(true);
const savingKey = ref<string | null>(null);
const activeTab = ref<SectionKey>("site");
const drafts = ref<Record<string, AnyRecord>>({});

onMounted(async () => {
  try {
    drafts.value = (await trpc.content.getSections.query()) as Record<
      string,
      AnyRecord
    >;
  } catch (e) {
    ElMessage.error(e instanceof Error ? e.message : "加载失败");
  } finally {
    loading.value = false;
  }
});

const get = <T,>(key: SectionKey): T => {
  if (!drafts.value[key]) drafts.value[key] = {};
  return drafts.value[key] as T;
};

const save = async (key: SectionKey) => {
  savingKey.value = key;
  try {
    await trpc.content.updateSection.mutate({
      key,
      value: drafts.value[key] ?? {},
    });
    ElMessage.success(`「${SECTION_LABELS[key]}」已保存`);
  } catch (e) {
    ElMessage.error(e instanceof Error ? e.message : "保存失败");
  } finally {
    savingKey.value = null;
  }
};

const removeAt = (arr: any[], i: number) => arr.splice(i, 1);
</script>

<template>
  <div class="page-container">
    <div class="page-header">
      <div>
        <h1 class="page-title">内容区块</h1>
        <p class="page-desc">
          按官网区块逐块编辑文案与图片。每个区块独立保存，保存后可在「发布与版本」创建快照。
        </p>
      </div>
    </div>

    <div v-if="loading" v-loading="true" style="height: 300px" />

    <el-tabs v-else v-model="activeTab" type="border-card" class="section-tabs">
      <!-- ── 站点设置 ── -->
      <el-tab-pane :label="SECTION_LABELS.site" name="site">
        <el-form label-position="top" class="section-form">
          <el-form-item label="站点标题">
            <el-input v-model="get<SiteConfigContent>('site').siteTitle" />
          </el-form-item>
          <el-form-item label="站点描述（SEO）">
            <el-input
              v-model="get<SiteConfigContent>('site').siteDescription"
              type="textarea"
              :rows="3"
            />
          </el-form-item>
        </el-form>
        <div class="save-bar">
          <el-button
            type="primary"
            :loading="savingKey === 'site'"
            @click="save('site')"
          >
            保存「{{ SECTION_LABELS.site }}」
          </el-button>
        </div>
      </el-tab-pane>

      <!-- ── 导航 ── -->
      <el-tab-pane :label="SECTION_LABELS.navigation" name="navigation">
        <el-form label-position="top" class="section-form">
          <el-form-item label="品牌文字">
            <el-input
              v-model="get<NavigationContent>('navigation').brandMark"
            />
          </el-form-item>
          <el-form-item label="导航 Logo（高度 44px，最大宽度 220px）">
            <ImagePicker
              v-model="get<NavigationContent>('navigation').brandLogo"
              group="品牌标识"
            />
          </el-form-item>
          <el-form-item label="导航链接名称（锚点目标由前台固定，仅可改名）">
            <div
              v-for="(l, i) in get<NavigationContent>('navigation').links ?? []"
              :key="i"
              class="nav-link-row"
            >
              <el-input v-model="l.label" size="small" style="width: 180px" />
              <span class="nav-target">→ #{{ l.targetId }}</span>
            </div>
          </el-form-item>
        </el-form>
        <div class="save-bar">
          <el-button
            type="primary"
            :loading="savingKey === 'navigation'"
            @click="save('navigation')"
          >
            保存「{{ SECTION_LABELS.navigation }}」
          </el-button>
        </div>
      </el-tab-pane>

      <!-- ── Hero ── -->
      <el-tab-pane :label="SECTION_LABELS.hero" name="hero">
        <el-form label-position="top" class="section-form">
          <el-form-item label="中央 Logo">
            <ImagePicker
              v-model="get<HeroContent>('hero').wordmarkLogo"
              group="品牌标识"
            />
          </el-form-item>
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="品牌字">
                <el-input v-model="get<HeroContent>('hero').wordmarkText" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="英文标签（全大写）">
                <el-input
                  :model-value="get<HeroContent>('hero').eyebrow"
                  placeholder="KISSH HOME DESIGN"
                  @update:model-value="
                    (v: string) =>
                      (get<HeroContent>('hero').eyebrow = v.toUpperCase())
                  "
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="主标题第一行">
                <el-input v-model="get<HeroContent>('hero').titleLine1" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="主标题第二行">
                <el-input v-model="get<HeroContent>('hero').titleLine2" />
              </el-form-item>
            </el-col>
          </el-row>
          <el-form-item label="描述第一行">
            <el-input v-model="get<HeroContent>('hero').descriptionLine1" />
          </el-form-item>
          <el-form-item label="描述第二行">
            <el-input v-model="get<HeroContent>('hero').descriptionLine2" />
          </el-form-item>
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="CTA 按钮文案">
                <el-input v-model="get<HeroContent>('hero').ctaText" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="CTA 跳转锚点">
                <el-input
                  v-model="get<HeroContent>('hero').ctaTargetId"
                  placeholder="gallery"
                />
              </el-form-item>
            </el-col>
          </el-row>
        </el-form>
        <div class="save-bar">
          <el-button
            type="primary"
            :loading="savingKey === 'hero'"
            @click="save('hero')"
          >
            保存「{{ SECTION_LABELS.hero }}」
          </el-button>
        </div>
      </el-tab-pane>

      <!-- ── 关于我们 ── -->
      <el-tab-pane :label="SECTION_LABELS.about" name="about">
        <el-form label-position="top" class="section-form">
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="区块标签">
                <el-input v-model="get<AboutContent>('about').sectionLabel" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="标题">
                <el-input v-model="get<AboutContent>('about').title" />
              </el-form-item>
            </el-col>
          </el-row>
          <el-form-item label="介绍文案">
            <el-input
              v-model="get<AboutContent>('about').intro"
              type="textarea"
              :rows="3"
            />
          </el-form-item>
          <el-form-item>
            <StringListEditor
              v-model="get<AboutContent>('about').keywords"
              label="关键词"
            />
          </el-form-item>
        </el-form>

        <el-card
          v-for="(step, i) in get<AboutContent>('about').steps ?? []"
          :key="i"
          shadow="never"
          class="sub-card"
        >
          <template #header>
            <div class="sub-card__head">
              <span>时间轴阶段 {{ String(i + 1).padStart(2, "0") }}</span>
              <el-button
                :icon="Delete"
                circle
                text
                type="danger"
                @click="removeAt(get<AboutContent>('about').steps, i)"
              />
            </div>
          </template>
          <el-form label-position="top">
            <el-form-item label="阶段标题">
              <el-input v-model="step.phase" />
            </el-form-item>
            <StringListEditor
              v-model="step.items"
              label="服务条目（保持条目化，便于客户快速扫描）"
            />
          </el-form>
        </el-card>
        <el-button
          :icon="Plus"
          @click="
            (get<AboutContent>('about').steps ??= []).push({
              phase: '',
              items: [],
            })
          "
        >
          添加阶段
        </el-button>

        <div class="save-bar">
          <el-button
            type="primary"
            :loading="savingKey === 'about'"
            @click="save('about')"
          >
            保存「{{ SECTION_LABELS.about }}」
          </el-button>
        </div>
      </el-tab-pane>

      <!-- ── 服务体系 ── -->
      <el-tab-pane :label="SECTION_LABELS.services" name="services">
        <el-form label-position="top" class="section-form">
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="区块标签">
                <el-input
                  v-model="get<ServicesContent>('services').sectionLabel"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="标题">
                <el-input v-model="get<ServicesContent>('services').title" />
              </el-form-item>
            </el-col>
          </el-row>
        </el-form>

        <el-card
          v-for="(cat, i) in get<ServicesContent>('services').categories ?? []"
          :key="i"
          shadow="never"
          class="sub-card"
        >
          <template #header>
            <div class="sub-card__head">
              <span>类目 {{ i + 1 }}：{{ cat.title || "（未命名）" }}</span>
              <el-button
                :icon="Delete"
                circle
                text
                type="danger"
                @click="
                  removeAt(get<ServicesContent>('services').categories, i)
                "
              />
            </div>
          </template>
          <el-form label-position="top">
            <el-form-item label="类目标题">
              <el-input v-model="cat.title" />
            </el-form-item>
            <StringListEditor v-model="cat.items" label="服务条目" />
          </el-form>
        </el-card>
        <el-button
          :icon="Plus"
          @click="
            (get<ServicesContent>('services').categories ??= []).push({
              title: '',
              items: [],
            })
          "
        >
          添加类目
        </el-button>

        <div class="save-bar">
          <el-button
            type="primary"
            :loading="savingKey === 'services'"
            @click="save('services')"
          >
            保存「{{ SECTION_LABELS.services }}」
          </el-button>
        </div>
      </el-tab-pane>

      <!-- ── 设计哲学 ── -->
      <el-tab-pane :label="SECTION_LABELS.philosophy" name="philosophy">
        <el-form label-position="top" class="section-form">
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="英文标签（全大写）">
                <el-input
                  :model-value="get<PhilosophyContent>('philosophy').eyebrow"
                  @update:model-value="
                    (v: string) =>
                      (get<PhilosophyContent>('philosophy').eyebrow =
                        v.toUpperCase())
                  "
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="标题">
                <el-input
                  v-model="get<PhilosophyContent>('philosophy').title"
                />
              </el-form-item>
            </el-col>
          </el-row>
          <el-form-item label="正文">
            <el-input
              v-model="get<PhilosophyContent>('philosophy').body"
              type="textarea"
              :rows="3"
            />
          </el-form-item>
          <el-form-item>
            <StringListEditor
              v-model="get<PhilosophyContent>('philosophy').rollingWords"
              label="旋转文字环用词"
              placeholder="如：光影"
            />
          </el-form-item>
        </el-form>
        <div class="save-bar">
          <el-button
            type="primary"
            :loading="savingKey === 'philosophy'"
            @click="save('philosophy')"
          >
            保存「{{ SECTION_LABELS.philosophy }}」
          </el-button>
        </div>
      </el-tab-pane>

      <!-- ── 材质词汇表 ── -->
      <el-tab-pane :label="SECTION_LABELS.mediums" name="mediums">
        <el-form label-position="top" class="section-form">
          <el-form-item label="区块标签（全大写）">
            <el-input
              :model-value="get<MediumsContent>('mediums').sectionLabel"
              @update:model-value="
                (v: string) =>
                  (get<MediumsContent>('mediums').sectionLabel =
                    v.toUpperCase())
              "
            />
          </el-form-item>
        </el-form>

        <el-card
          v-for="(item, i) in get<MediumsContent>('mediums').items ?? []"
          :key="i"
          shadow="never"
          class="sub-card"
        >
          <template #header>
            <div class="sub-card__head">
              <span>{{ item.cn || `条目 ${i + 1}` }}</span>
              <el-button
                :icon="Delete"
                circle
                text
                type="danger"
                @click="removeAt(get<MediumsContent>('mediums').items, i)"
              />
            </div>
          </template>
          <el-form label-position="top">
            <el-row :gutter="16">
              <el-col :span="12">
                <el-form-item label="中文名">
                  <el-input v-model="item.cn" />
                </el-form-item>
              </el-col>
              <el-col :span="12">
                <el-form-item label="英文标签（全大写）">
                  <el-input
                    :model-value="item.en"
                    @update:model-value="
                      (v: string) => (item.en = v.toUpperCase())
                    "
                  />
                </el-form-item>
              </el-col>
            </el-row>
            <el-form-item label="悬停描述">
              <el-input v-model="item.description" type="textarea" :rows="2" />
            </el-form-item>
          </el-form>
        </el-card>
        <el-button
          :icon="Plus"
          @click="
            (get<MediumsContent>('mediums').items ??= []).push({
              cn: '',
              en: '',
              description: '',
            })
          "
        >
          添加条目
        </el-button>

        <div class="save-bar">
          <el-button
            type="primary"
            :loading="savingKey === 'mediums'"
            @click="save('mediums')"
          >
            保存「{{ SECTION_LABELS.mediums }}」
          </el-button>
        </div>
      </el-tab-pane>

      <!-- ── 页脚 ── -->
      <el-tab-pane :label="SECTION_LABELS.footer" name="footer">
        <el-form label-position="top" class="section-form">
          <el-form-item label="品牌理念文案">
            <el-input
              v-model="get<FooterContent>('footer').visionText"
              type="textarea"
              :rows="3"
            />
          </el-form-item>
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item label="合作区标题">
                <el-input
                  v-model="get<FooterContent>('footer').brandName"
                  placeholder="合作伙伴"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="版权信息">
                <el-input v-model="get<FooterContent>('footer').copyright" />
              </el-form-item>
            </el-col>
          </el-row>
          <el-form-item label="微信二维码">
            <ImagePicker
              v-model="get<FooterContent>('footer').qrImage"
              group="二维码"
            />
          </el-form-item>
          <el-alert type="info" :closable="false" show-icon>
            页脚栏目链接如需调整地址、电话、邮箱，请在「联系信息」标签页维护。
          </el-alert>
        </el-form>
        <div class="save-bar">
          <el-button
            type="primary"
            :loading="savingKey === 'footer'"
            @click="save('footer')"
          >
            保存「{{ SECTION_LABELS.footer }}」
          </el-button>
        </div>
      </el-tab-pane>

      <!-- ── 联系信息 ── -->
      <el-tab-pane :label="SECTION_LABELS.contact" name="contact">
        <el-form label-position="top" class="section-form">
          <el-form-item label="地址">
            <el-input v-model="get<ContactContent>('contact').address" />
          </el-form-item>
          <el-row :gutter="16">
            <el-col :span="12">
              <el-form-item
                label="电话"
                :error="
                  /^[\d\s+\-()]*$/.test(
                    get<ContactContent>('contact').phone ?? ''
                  )
                    ? ''
                    : '电话仅允许数字、空格、+ - ( )'
                "
              >
                <el-input v-model="get<ContactContent>('contact').phone" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item
                label="邮箱"
                :error="
                  !get<ContactContent>('contact').email ||
                  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
                    get<ContactContent>('contact').email
                  )
                    ? ''
                    : '邮箱格式不正确'
                "
              >
                <el-input v-model="get<ContactContent>('contact').email" />
              </el-form-item>
            </el-col>
          </el-row>
          <el-alert type="info" :closable="false" show-icon>
            联系信息真实可触达，是客户信任的关键（PRODUCT.md 核心原则）。
          </el-alert>
        </el-form>
        <div class="save-bar">
          <el-button
            type="primary"
            :loading="savingKey === 'contact'"
            @click="save('contact')"
          >
            保存「{{ SECTION_LABELS.contact }}」
          </el-button>
        </div>
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<style scoped>
.section-tabs {
  --el-tabs-border-color: var(--zh-border);
  background: var(--zh-bg-secondary);
  border: 1px solid var(--zh-border);
  border-radius: 10px;
  overflow: hidden;
}
.section-tabs :deep(.el-tabs__header) {
  background: rgba(255, 255, 255, 0.02);
}
.section-tabs :deep(.el-tabs__item) {
  color: var(--zh-text-secondary);
}
.section-tabs :deep(.el-tabs__item.is-active) {
  color: var(--zh-accent);
}
.section-form {
  max-width: 760px;
}
.sub-card {
  --el-card-border-color: var(--zh-border);
  background: rgba(255, 255, 255, 0.02);
  margin: 16px 0;
  max-width: 760px;
}
.sub-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.nav-link-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 6px;
}
.nav-target {
  font-size: 12px;
  color: var(--zh-text-muted);
}
.save-bar {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}
</style>
