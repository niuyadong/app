<script setup lang="ts">
import { reactive, ref } from "vue";
import { ElMessage } from "element-plus";
import { User, Lock } from "@element-plus/icons-vue";
import { useAuth } from "@/composables/useAuth";

const emit = defineEmits<{ success: [] }>();

const { login } = useAuth();
const form = reactive({ username: "", password: "" });
const submitting = ref(false);

const submit = async () => {
  if (!form.username.trim() || !form.password) {
    ElMessage.warning("请输入用户名和密码");
    return;
  }
  submitting.value = true;
  try {
    await login(form.username.trim(), form.password);
    emit("success");
  } catch (err) {
    const message =
      err instanceof Error && err.message ? err.message : "登录失败，请重试";
    ElMessage.error(message);
  } finally {
    submitting.value = false;
  }
};
</script>

<template>
  <el-form class="login-form" size="large" @submit.prevent="submit">
    <el-form-item>
      <el-input
        v-model="form.username"
        placeholder="用户名"
        :prefix-icon="User"
        autocomplete="username"
      />
    </el-form-item>
    <el-form-item>
      <el-input
        v-model="form.password"
        type="password"
        placeholder="密码"
        :prefix-icon="Lock"
        show-password
        autocomplete="current-password"
        @keyup.enter="submit"
      />
    </el-form-item>
    <el-button
      type="primary"
      style="width: 100%"
      native-type="submit"
      :loading="submitting"
    >
      登 录
    </el-button>
  </el-form>
</template>

<style scoped>
.login-form {
  text-align: left;
}
.login-form :deep(.el-form-item) {
  margin-bottom: 18px;
}
</style>
