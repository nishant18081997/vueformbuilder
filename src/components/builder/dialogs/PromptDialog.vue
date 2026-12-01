<template>
  <v-dialog :model-value="modelValue" max-width="420" @update:model-value="$emit('update:modelValue', $event)">
    <div class="vfb-root vfb-neu tw:p-6" :class="{ 'vfb-dark': dark }">
      <div class="tw:font-bold tw:text-lg tw:mb-4">{{ title }}</div>
      <v-text-field v-model="value" variant="solo" flat density="comfortable" hide-details autofocus :placeholder="placeholder" @keydown.enter="confirm" />
      <div class="tw:flex tw:justify-end tw:gap-2 tw:mt-5">
        <button type="button" class="vfb-btn" @click="$emit('update:modelValue', false)">Cancel</button>
        <button type="button" class="vfb-btn is-primary" :disabled="!value.trim()" @click="confirm">{{ confirmLabel }}</button>
      </div>
    </div>
  </v-dialog>
</template>

<script setup lang="ts">
import { inject, ref, watch } from 'vue'
import { builderUiKey } from '../store'

const props = withDefaults(defineProps<{ modelValue: boolean; title: string; initial?: string; placeholder?: string; confirmLabel?: string }>(), {
  confirmLabel: 'Save'
})
const emit = defineEmits<{ 'update:modelValue': [v: boolean]; confirm: [value: string] }>()
const dark = inject(builderUiKey)?.dark
const value = ref('')
watch(
  () => props.modelValue,
  (open) => open && (value.value = props.initial || ''),
  { immediate: true }
)
function confirm() {
  if (!value.value.trim()) return
  emit('confirm', value.value.trim())
  emit('update:modelValue', false)
}
</script>
