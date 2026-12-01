<template>
  <section class="vfb-panel vfb-neu" aria-label="Form canvas" @click="store.select(null)">
    <!-- Page tabs -->
    <div class="tw:flex tw:items-center tw:gap-2 tw:px-6 tw:py-3 tw:flex-wrap" @click.stop>
      <div class="vfb-segment tw:max-w-full tw:overflow-x-auto">
        <button
          v-for="(page, i) in store.schema.value.pages"
          :key="page.id"
          type="button"
          class="vfb-page-tab"
          :class="{ 'is-active': page.id === store.currentPageId.value }"
          @click="openPage(page.id)"
        >
          <span class="tw:opacity-60">{{ i + 1 }}.</span> {{ page.title || 'Untitled' }}
          <v-icon v-if="page.conditions?.visible?.rules?.length" icon="mdi-source-branch" size="13" />
        </button>
      </div>
      <button type="button" class="vfb-btn is-sm" title="Add page" @click="store.addPage()"><v-icon icon="mdi-plus" size="16" /> Page</button>
      <div class="tw:ml-auto tw:flex tw:gap-1.5">
        <button type="button" class="vfb-btn is-sm is-icon" title="Move page left" :disabled="pageIndex === 0" @click="store.movePage(page.id, -1)">
          <v-icon icon="mdi-chevron-left" size="16" />
        </button>
        <button
          type="button"
          class="vfb-btn is-sm is-icon"
          title="Move page right"
          :disabled="pageIndex === store.schema.value.pages.length - 1"
          @click="store.movePage(page.id, 1)"
        >
          <v-icon icon="mdi-chevron-right" size="16" />
        </button>
        <button type="button" class="vfb-btn is-sm is-icon" title="Duplicate page" @click="store.duplicatePage(page.id)"><v-icon icon="mdi-content-copy" size="14" /></button>
        <button
          type="button"
          class="vfb-btn is-sm is-icon is-danger"
          title="Delete page"
          :disabled="store.schema.value.pages.length <= 1"
          @click="store.removePage(page.id)"
        >
          <v-icon icon="mdi-trash-can-outline" size="14" />
        </button>
      </div>
    </div>

    <div class="vfb-scroll tw:flex-1 tw:px-6 tw:pb-8 tw:pt-1 vfb-form-container" :style="{ '--vfb-primary': appearance.primaryColor, fontFamily: appearance.fontFamily }">
      <div class="vfb-neu tw:mx-auto tw:p-6" :style="{ maxWidth: appearance.maxWidth ? `${appearance.maxWidth}px` : undefined }">
        <div class="tw:mb-5 tw:px-1">
          <input
            v-model="page.title"
            class="tw:w-full tw:bg-transparent tw:border-0 tw:outline-none tw:text-xl tw:font-bold"
            style="color: inherit"
            placeholder="Page title"
            @click.stop
          />
          <input
            v-model="page.description"
            class="tw:w-full tw:bg-transparent tw:border-0 tw:outline-none tw:text-sm vfb-muted tw:mt-1"
            placeholder="Page description (optional)"
            @click.stop
          />
        </div>
        <CanvasList :key="page.id" :list="page.elements" empty-text="Drag elements here from the left panel, or click an element to add it" />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useBuilder } from './store'
import CanvasList from './CanvasList.vue'

const store = useBuilder()
const page = computed(() => store.currentPage.value)
const pageIndex = computed(() => store.schema.value.pages.indexOf(page.value))
const appearance = computed(() => store.schema.value.settings.appearance)

function openPage(id: string) {
  store.currentPageId.value = id
  store.select(null)
}
</script>
