<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";
import AdminLayout from "./layout/AdminLayout.vue";

const route = useRoute();
const isPublic = computed(() => route.meta.public === true);
</script>

<template>
  <router-view v-if="isPublic" />
  <AdminLayout v-else>
    <router-view />
  </AdminLayout>
</template>
