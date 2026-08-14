<script setup lang="ts">
import { ArrowUp, ArrowDown, Delete, Plus } from "@element-plus/icons-vue";

const props = withDefaults(
  defineProps<{
    modelValue?: string[];
    label?: string;
    placeholder?: string;
  }>(),
  { modelValue: () => [] }
);
const emit = defineEmits<{ "update:modelValue": [list: string[]] }>();

const update = (i: number, v: string) => {
  const next = [...props.modelValue];
  next[i] = v;
  emit("update:modelValue", next);
};
const move = (i: number, dir: -1 | 1) => {
  const j = i + dir;
  if (j < 0 || j >= props.modelValue.length) return;
  const next = [...props.modelValue];
  [next[i], next[j]] = [next[j], next[i]];
  emit("update:modelValue", next);
};
const remove = (i: number) =>
  emit(
    "update:modelValue",
    props.modelValue.filter((_, j) => j !== i)
  );
const add = () => emit("update:modelValue", [...props.modelValue, ""]);
</script>

<template>
  <div class="string-list">
    <span v-if="label" class="string-list__label">{{ label }}</span>
    <div v-for="(item, i) in modelValue" :key="i" class="string-list__row">
      <span class="string-list__no">{{ i + 1 }}</span>
      <el-input
        :model-value="item"
        size="small"
        :placeholder="placeholder"
        @update:model-value="(v: string) => update(i, v)"
      />
      <el-button
        :icon="ArrowUp"
        circle
        size="small"
        text
        :disabled="i === 0"
        @click="move(i, -1)"
      />
      <el-button
        :icon="ArrowDown"
        circle
        size="small"
        text
        :disabled="i === modelValue.length - 1"
        @click="move(i, 1)"
      />
      <el-button
        :icon="Delete"
        circle
        size="small"
        text
        type="danger"
        @click="remove(i)"
      />
    </div>
    <el-button size="small" :icon="Plus" @click="add">添加条目</el-button>
  </div>
</template>

<style scoped>
.string-list__label {
  display: block;
  font-size: 13px;
  color: var(--zh-text-secondary);
  margin-bottom: 8px;
}
.string-list__row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
}
.string-list__no {
  width: 20px;
  text-align: right;
  font-size: 12px;
  color: var(--zh-text-muted);
  flex-shrink: 0;
}
</style>
