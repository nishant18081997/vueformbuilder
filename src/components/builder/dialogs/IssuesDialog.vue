<template>
  <v-dialog :model-value="modelValue" max-width="600" scrollable @update:model-value="$emit('update:modelValue', $event)">
    <div class="vfb-root vfb-neu vfb-dialog tw:p-6" :class="{ 'vfb-dark': dark }">
      <div class="tw:flex tw:items-center tw:gap-3 tw:mb-4">
        <div class="tw:font-bold tw:text-lg tw:flex-1">Schema issues</div>
        <button type="button" class="vfb-btn is-icon is-sm" aria-label="Close" @click="$emit('update:modelValue', false)"><v-icon icon="mdi-close" size="16" /></button>
      </div>
      <div class="vfb-scroll tw:flex tw:flex-col tw:gap-2">
        <div v-if="!store.issues.value.length" class="vfb-empty">
          <v-icon icon="mdi-check-decagram" size="36" color="success" />
          No issues found. The schema looks good.
        </div>
        <button
          v-for="(issue, i) in store.issues.value"
          :key="i"
          type="button"
          class="vfb-tree-node tw:text-left tw:w-full tw:gap-3"
          @click="go(issue)"
        >
          <v-icon :icon="issue.level === 'error' ? 'mdi-alert-circle' : 'mdi-alert'" :color="issue.level === 'error' ? 'error' : 'warning'" size="18" />
          <span class="tw:flex-1">{{ issue.message }}</span>
          <v-icon v-if="issue.elementId || issue.pageId" icon="mdi-arrow-right" size="16" class="vfb-muted" />
        </button>
      </div>
    </div>
  </v-dialog>
</template>

<script setup lang="ts">
import { inject } from 'vue'
import type { SchemaIssue } from '../../../types'
import { builderUiKey, useBuilder } from '../store'

defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [v: boolean] }>()
const store = useBuilder()
const dark = inject(builderUiKey)?.dark

function go(issue: SchemaIssue) {
  if (issue.elementId) store.select(issue.elementId)
  else if (issue.pageId) {
    store.currentPageId.value = issue.pageId
    store.select(null)
  } else return
  emit('update:modelValue', false)
}
</script>
