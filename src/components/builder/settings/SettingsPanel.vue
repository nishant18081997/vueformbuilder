<template>
  <aside class="vfb-panel vfb-neu" aria-label="Settings">
    <div class="tw:p-3">
      <div class="vfb-segment tw:w-full">
        <button v-for="t in tabs" :key="t.value" type="button" class="tw:flex-1 tw:justify-center" :class="{ 'is-active': tab === t.value }" @click="tab = t.value">
          <v-icon :icon="t.icon" size="16" /> {{ t.title }}
        </button>
      </div>
    </div>
    <div class="vfb-scroll tw:flex-1 tw:px-3">
      <template v-if="tab === 'element'">
        <ElementSettings v-if="store.selected.value" :key="store.selected.value.element.id" :element="store.selected.value.element" />
        <div v-else class="vfb-empty">
          <v-icon icon="mdi-cursor-default-click-outline" size="36" />
          <div>Select an element on the canvas to edit its settings.</div>
        </div>
      </template>
      <PageSettings v-else-if="tab === 'page'" :key="store.currentPageId.value" />
      <FormSettingsPanel v-else :embed-base-url="embedBaseUrl" />
    </div>
  </aside>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useBuilder } from '../store'
import ElementSettings from './ElementSettings.vue'
import PageSettings from './PageSettings.vue'
import FormSettingsPanel from './FormSettingsPanel.vue'

defineProps<{ embedBaseUrl?: string }>()
const store = useBuilder()
const tabs = [
  { value: 'element', title: 'Element', icon: 'mdi-tune-variant' },
  { value: 'page', title: 'Page', icon: 'mdi-file-document-outline' },
  { value: 'form', title: 'Form', icon: 'mdi-cog-outline' }
] as const
const tab = ref<'element' | 'page' | 'form'>('form')
watch(
  () => store.selectedId.value,
  (id) => id && (tab.value = 'element')
)
</script>
