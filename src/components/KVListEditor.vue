<script setup lang="ts">
import { Delete, Plus } from "@element-plus/icons-vue";

interface KV {
  label: string;
  value: string;
}

const props = defineProps<{
  modelValue: KV[];
  label?: string;
}>();
const emit = defineEmits<{ "update:modelValue": [list: KV[]] }>();

const update = (i: number, field: keyof KV, v: string) => {
  const next = props.modelValue.map((item, j) =>
    j === i ? { ...item, [field]: v } : item
  );
  emit("update:modelValue", next);
};
const remove = (i: number) =>
  emit(
    "update:modelValue",
    props.modelValue.filter((_, j) => j !== i)
  );
const add = () =>
  emit("update:modelValue", [...props.modelValue, { label: "", value: "" }]);
</script>

<template>
  <div class="kv-list">
    <span v-if="label" class="kv-list__label">{{ label }}</span>
    <div v-for="(item, i) in modelValue" :key="i" class="kv-list__row">
      <el-input
        :model-value="item.label"
        size="small"
        placeholder="标签（如：类型）"
        style="width: 130px; flex-shrink: 0"
        @update:model-value="(v: string) => update(i, 'label', v)"
      />
      <el-input
        :model-value="item.value"
        size="small"
        placeholder="内容（如：宋式私宅）"
        @update:model-value="(v: string) => update(i, 'value', v)"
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
    <el-button size="small" :icon="Plus" @click="add">添加属性</el-button>
  </div>
</template>

<style scoped>
.kv-list__label {
  display: block;
  font-size: 13px;
  color: var(--zh-text-secondary);
  margin-bottom: 8px;
}
.kv-list__row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
}
</style>
