<script setup lang="ts">
import { computed, reactive, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ElMessage } from "element-plus";
import { useAuth } from "@/composables/useAuth";
import { trpc } from "@/lib/trpc";
import LoginForm from "@/components/LoginForm.vue";
import {
  Odometer,
  FolderOpened,
  Connection,
  Grid,
  Picture,
  Promotion,
  Document,
  SwitchButton,
  Key,
} from "@element-plus/icons-vue";

const { user, loading, logout } = useAuth();
const route = useRoute();
const router = useRouter();

// ── 修改密码 ─────────────────────────────────────────────
const pwDialog = ref(false);
const pwSubmitting = ref(false);
const pwForm = reactive({ oldPassword: "", newPassword: "", confirm: "" });

const openPasswordDialog = () => {
  pwForm.oldPassword = "";
  pwForm.newPassword = "";
  pwForm.confirm = "";
  pwDialog.value = true;
};

const submitPassword = async () => {
  if (!pwForm.oldPassword || !pwForm.newPassword) {
    ElMessage.warning("请填写原密码和新密码");
    return;
  }
  if (pwForm.newPassword.length < 8) {
    ElMessage.warning("新密码至少 8 位");
    return;
  }
  if (pwForm.newPassword !== pwForm.confirm) {
    ElMessage.warning("两次输入的新密码不一致");
    return;
  }
  pwSubmitting.value = true;
  try {
    await trpc.auth.changePassword.mutate({
      oldPassword: pwForm.oldPassword,
      newPassword: pwForm.newPassword,
    });
    ElMessage.success("密码已更新");
    pwDialog.value = false;
  } catch (err) {
    const message =
      err instanceof Error && err.message ? err.message : "修改失败，请重试";
    ElMessage.error(message);
  } finally {
    pwSubmitting.value = false;
  }
};

const menus = [
  { path: "/", label: "仪表盘", icon: Odometer },
  { path: "/projects", label: "案例管理", icon: FolderOpened },
  { path: "/partners", label: "合作商管理", icon: Connection },
  { path: "/sections", label: "内容区块", icon: Grid },
  { path: "/media", label: "媒体库", icon: Picture },
  { path: "/publish", label: "发布与版本", icon: Promotion },
  { path: "/logs", label: "操作日志", icon: Document },
];

const activePath = computed(() => {
  if (route.path.startsWith("/projects")) return "/projects";
  return route.path;
});
</script>

<template>
  <div v-if="loading" class="boot-loading">
    <span class="font-serif-display">至禾装饰</span>
  </div>

  <div v-else-if="!user" class="login-gate">
    <div class="login-gate__card">
      <h1 class="font-serif-display login-gate__title">至禾装饰后台管理系统</h1>
      <p class="login-gate__desc">
        请登录后管理官网内容、案例、合作商与媒体资源。
      </p>
      <LoginForm />
    </div>
  </div>

  <el-container v-else class="admin-shell">
    <el-aside width="216px" class="admin-aside">
      <div class="admin-brand">
        <span class="font-serif-display admin-brand__name">至禾装饰</span>
        <span class="admin-brand__tag">CMS</span>
      </div>
      <el-menu
        :default-active="activePath"
        class="admin-menu"
        @select="(p: string) => router.push(p)"
      >
        <el-menu-item v-for="m in menus" :key="m.path" :index="m.path">
          <el-icon><component :is="m.icon" /></el-icon>
          <span>{{ m.label }}</span>
        </el-menu-item>
      </el-menu>
      <div class="admin-user">
        <el-dropdown trigger="click">
          <div class="admin-user__info">
            <span class="admin-user__avatar">{{ (user.name || "·")[0] }}</span>
            <div class="admin-user__meta">
              <span class="admin-user__name">{{ user.name || "管理员" }}</span>
              <span class="admin-user__email">{{ user.email || "" }}</span>
            </div>
          </div>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item @click="openPasswordDialog">
                <el-icon><Key /></el-icon>修改密码
              </el-dropdown-item>
              <el-dropdown-item @click="logout">
                <el-icon><SwitchButton /></el-icon>退出登录
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </el-aside>
    <el-main class="admin-main">
      <slot />
    </el-main>

    <el-dialog
      v-model="pwDialog"
      title="修改密码"
      width="420px"
      :close-on-click-modal="false"
    >
      <el-form label-position="top" @submit.prevent="submitPassword">
        <el-form-item label="原密码">
          <el-input
            v-model="pwForm.oldPassword"
            type="password"
            show-password
            autocomplete="current-password"
          />
        </el-form-item>
        <el-form-item label="新密码（至少 8 位）">
          <el-input
            v-model="pwForm.newPassword"
            type="password"
            show-password
            autocomplete="new-password"
          />
        </el-form-item>
        <el-form-item label="确认新密码">
          <el-input
            v-model="pwForm.confirm"
            type="password"
            show-password
            autocomplete="new-password"
            @keyup.enter="submitPassword"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="pwDialog = false">取消</el-button>
        <el-button
          type="primary"
          :loading="pwSubmitting"
          @click="submitPassword"
        >
          确认修改
        </el-button>
      </template>
    </el-dialog>
  </el-container>
</template>

<style scoped>
.boot-loading {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  letter-spacing: 0.3em;
  color: var(--zh-text-muted);
}

.login-gate {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
}
.login-gate__card {
  width: 380px;
  padding: 40px 36px;
  background: var(--zh-bg-secondary);
  border: 1px solid var(--zh-border);
  border-radius: 12px;
  text-align: center;
}
.login-gate__title {
  font-size: 22px;
  letter-spacing: 0.2em;
  font-weight: 300;
  margin: 0 0 12px;
}
.login-gate__desc {
  font-size: 13px;
  color: var(--zh-text-muted);
  margin: 0 0 24px;
}

.admin-shell {
  min-height: 100vh;
}
.admin-aside {
  background: var(--zh-bg-secondary);
  border-right: 1px solid var(--zh-border);
  display: flex;
  flex-direction: column;
  position: sticky;
  top: 0;
  height: 100vh;
}
.admin-brand {
  display: flex;
  align-items: baseline;
  gap: 8px;
  padding: 20px 20px 16px;
  border-bottom: 1px solid var(--zh-border);
}
.admin-brand__name {
  font-size: 18px;
  letter-spacing: 0.25em;
}
.admin-brand__tag {
  font-size: 10px;
  letter-spacing: 0.2em;
  color: var(--zh-accent);
}
.admin-menu {
  flex: 1;
  border-right: none;
  background: transparent;
  --el-menu-bg-color: transparent;
  --el-menu-text-color: var(--zh-text-secondary);
  --el-menu-hover-bg-color: rgba(255, 255, 255, 0.04);
  --el-menu-active-color: var(--zh-accent);
}
.admin-menu :deep(.el-menu-item.is-active) {
  background: rgba(48, 176, 208, 0.08);
  border-right: 2px solid var(--zh-accent);
}
.admin-user {
  padding: 12px;
  border-top: 1px solid var(--zh-border);
}
.admin-user__info {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 8px;
  border-radius: 8px;
  cursor: pointer;
}
.admin-user__info:hover {
  background: rgba(255, 255, 255, 0.04);
}
.admin-user__avatar {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: rgba(48, 176, 208, 0.15);
  color: var(--zh-accent);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  flex-shrink: 0;
}
.admin-user__meta {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.admin-user__name {
  font-size: 13px;
  color: var(--zh-text-primary);
}
.admin-user__email {
  font-size: 11px;
  color: var(--zh-text-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.admin-main {
  padding: 0;
  background: var(--zh-bg-primary);
}
</style>
