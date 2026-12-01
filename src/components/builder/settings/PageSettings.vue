<template>
  <div class="tw:flex tw:flex-col tw:gap-1 tw:pb-4">
    <SettingRow label="Page title"><v-text-field v-bind="field" v-model="page.title" /></SettingRow>
    <SettingRow label="Description"><v-textarea v-bind="field" v-model="page.description" rows="2" auto-grow /></SettingRow>
    <div class="tw:mt-3">
      <ConditionEditor :group="page.conditions!.visible!" title="Show this page when" />
    </div>
    <div class="tw:grid tw:grid-cols-2 tw:gap-2 tw:mt-5">
      <button type="button" class="vfb-btn is-sm" @click="store.duplicatePage(page.id)"><v-icon icon="mdi-content-copy" size="14" /> Duplicate</button>
      <button type="button" class="vfb-btn is-sm is-danger" :disabled="store.schema.value.pages.length <= 1" @click="store.removePage(page.id)">
        <v-icon icon="mdi-trash-can-outline" size="14" /> Delete page
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, watch } from 'vue'
import { useBuilder } from '../store'
import SettingRow from './SettingRow.vue'
import ConditionEditor from './ConditionEditor.vue'
import { field } from './fieldProps'

const store = useBuilder()
const page = computed(() => store.currentPage.value)
watch(
  page,
  (p) => {
    p.conditions ||= {}
    p.conditions.visible ||= { logic: 'and', rules: [] }
  },
  { immediate: true }
)
</script>
