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
      <template v-else-if="active === 'tree'">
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

      <!-- Library -->
      <template v-else>
        <p class="vfb-muted tw:text-xs tw:mt-1">Reusable questions, groups and option lists. Drag or click to add.</p>
        <div class="vfb-section-title">Questions &amp; groups</div>
        <draggable
          :list="libraryElements"
          :group="{ name: 'vfb', pull: 'clone', put: false }"
          :clone="(item: LibraryItem) => store.cloneLibraryElement(item)"
          :sort="false"
          item-key="id"
          class="tw:flex tw:flex-col tw:gap-2.5"
        >
          <template #item="{ element: item }">
            <div class="vfb-palette-item" @click="store.addLibraryItem(item)">
              <v-icon :icon="iconFor(item)" size="18" class="vfb-primary-text" />
              <span class="tw:truncate tw:flex-1">{{ item.name }}</span>
              <button type="button" class="vfb-btn is-sm is-icon is-danger" aria-label="Delete from library" @click.stop="store.removeLibraryItem(item.id)">
                <v-icon icon="mdi-close" size="14" />
              </button>
            </div>
          </template>
        </draggable>
        <p v-if="!libraryElements.length" class="vfb-muted tw:text-xs">Select an element and use “Save to Library”.</p>

        <div class="vfb-section-title">Option lists</div>
        <div v-for="item in libraryOptions" :key="item.id" class="vfb-palette-item tw:mb-2.5 tw:cursor-default!">
          <v-icon icon="mdi-format-list-bulleted" size="18" class="vfb-primary-text" />
          <span class="tw:truncate tw:flex-1">{{ item.name }} <span class="vfb-muted">({{ item.options?.length || 0 }})</span></span>
          <button type="button" class="vfb-btn is-sm is-icon is-danger" aria-label="Delete option list" @click="store.removeLibraryItem(item.id)">
            <v-icon icon="mdi-close" size="14" />
          </button>
        </div>
        <p v-if="!libraryOptions.length" class="vfb-muted tw:text-xs">Save a dropdown’s options as a reusable list from its Options settings.</p>
      </template>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import draggable from 'vuedraggable'
import type { LibraryItem } from '../../types'
import { elementCategories, elementDefinitions, getDefinition, type ElementDefinition } from '../../core/registry'
import { useBuilder } from './store'
import TreeList from './TreeList.vue'

const store = useBuilder()
const tabs = [
  { id: 'elements', title: 'Elements', icon: 'mdi-shape-plus-outline' },
  { id: 'tree', title: 'Tree', icon: 'mdi-file-tree' },
  { id: 'library', title: 'Library', icon: 'mdi-bookshelf' }
] as const
const active = ref<(typeof tabs)[number]['id']>('elements')
const search = ref('')

const categories = computed(() => {
  const q = (search.value || '').toLowerCase()
  return elementCategories
    .map((name) => ({ name, items: elementDefinitions.filter((d) => d.category === name && (!q || d.title.toLowerCase().includes(q))) }))
    .filter((c) => c.items.length)
})

const libraryElements = computed(() => store.library.value.filter((l) => l.kind === 'element'))
const libraryOptions = computed(() => store.library.value.filter((l) => l.kind === 'options'))

function iconFor(item: LibraryItem) {
  return item.element ? getDefinition(item.element.type).icon : 'mdi-bookmark-outline'
}

function selectPage(id: string) {
  store.currentPageId.value = id
  store.select(null)
}
</script>
