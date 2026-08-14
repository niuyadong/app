<template>
  <div class="not-found">
    <p class="font-serif-display not-found__code">404</p>
    <p class="not-found__text">页面不存在</p>
    <el-button @click="$router.push('/')">返回首页</el-button>
  </div>
</template>

<style scoped>
.not-found {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
}
.not-found__code {
  font-size: 64px;
  letter-spacing: 0.2em;
  margin: 0;
}
.not-found__text {
  color: var(--zh-text-muted);
  margin: 0;
}
</style>
