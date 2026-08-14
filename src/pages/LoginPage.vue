<script setup lang="ts">
import { useRouter } from "vue-router";
import LoginForm from "@/components/LoginForm.vue";

const router = useRouter();
const onSuccess = () => router.push("/");
</script>

<template>
  <div class="login-page">
    <div class="login-page__card">
      <h1 class="font-serif-display login-page__title">至禾装饰后台管理系统</h1>
      <p class="login-page__desc">一人统筹 · 全案落地 — 官网内容管理平台</p>
      <LoginForm @success="onSuccess" />
    </div>
  </div>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
}
.login-page__card {
  width: 380px;
  padding: 40px 36px;
  background: var(--zh-bg-secondary);
  border: 1px solid var(--zh-border);
  border-radius: 12px;
  text-align: center;
}
.login-page__title {
  font-size: 22px;
  letter-spacing: 0.2em;
  font-weight: 300;
  margin: 0 0 12px;
}
.login-page__desc {
  font-size: 13px;
  color: var(--zh-text-muted);
  margin: 0 0 24px;
}
</style>
