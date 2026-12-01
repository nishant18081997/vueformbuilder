<template>
  <aside class="vfb-panel vfb-neu" aria-label="Elements">
    <div class="tw:p-3">
      <div class="vfb-segment tw:w-full">
        <button v-for="tab in tabs" :key="tab.id" type="button" class="tw:flex-1 tw:justify-center" :class="{ 'is-active': active === tab.id }" @click="active = tab.id">
          <v-icon :icon="tab.icon" size="16" /> {{ tab.title }}
        </button>
      </div>
    </div>

    <div class="vfb-scroll tw:flex-1 tw:px-3 tw:pb-4">
      <!-- Elements palette -->
      <template v-if="active === 'elements'">
        <v-text-field v-model="search" placeholder="Search elements" prepend-inner-icon="mdi-magnify" variant="solo" flat density="compact" hide-details clearable class="tw:mb-1" />
        <template v-for="cat in categories" :key="cat.name">
          <div class="vfb-section-title">{{ cat.name }}</div>
          <draggable
            :list="cat.items"
            :group="{ name: 'vfb', pull: 'clone', put: false }"
            :clone="(d: ElementDefinition) => store.createElement(d.type)"
            :sort="false"
            item-key="type"
            class="tw:grid tw:grid-cols-2 tw:gap-2.5"
          >
            <template #item="{ element: d }">
              <div class="vfb-palette-item" :title="`Drag or click to add ${d.title}`" @click="store.addElement(d.type)">
                <v-icon :icon="d.icon" size="18" class="vfb-primary-text" />
                <span class="tw:truncate">{{ d.title }}</span>
              </div>
            </template>
          </draggable>
        </template>
        <p v-if="!categories.length" class="vfb-muted tw:text-sm tw:text-center tw:mt-6">No elements match “{{ search }}”.</p>
      </template>

      <!-- Tree -->
      <template v-else>
        <draggable :list="store.schema.value.pages" item-key="id" handle=".vfb-drag-handle" :animation="150" @end="store.commit()">
          <template #item="{ element: page }">
            <div class="tw:mb-2">
              <div
                class="vfb-tree-node"
                :class="{ 'is-selected': page.id === store.currentPageId.value && !store.selectedId.value }"
                @click="selectPage(page.id)"
              >
                <v-icon icon="mdi-drag-vertical" size="16" class="vfb-drag-handle vfb-muted" />
                <v-icon icon="mdi-file-document-outline" size="16" />
                <span class="tw:font-semibold tw:truncate">{{ page.title || 'Untitled page' }}</span>
                <span class="vfb-muted tw:ml-auto tw:text-xs">{{ page.elements.length }}</span>
              </div>
              <TreeList :list="page.elements" :depth="1" />
            </div>
          </template>
        </draggable>
      </template>

    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import draggable from 'vuedraggable'
import { elementCategories, elementDefinitions, type ElementDefinition } from '../../core/registry'
import { useBuilder } from './store'
import TreeList from './TreeList.vue'

const store = useBuilder()
const tabs = [
  { id: 'elements', title: 'Elements', icon: 'mdi-shape-plus-outline' },
  { id: 'tree', title: 'Tree', icon: 'mdi-file-tree' }
] as const
const active = ref<(typeof tabs)[number]['id']>('elements')
const search = ref('')

const categories = computed(() => {
  const q = (search.value || '').toLowerCase()
  return elementCategories
    .map((name) => ({ name, items: elementDefinitions.filter((d) => d.category === name && (!q || d.title.toLowerCase().includes(q))) }))
    .filter((c) => c.items.length)
})

function selectPage(id: string) {
  store.currentPageId.value = id
  store.select(null)
}
</script>
