<template>
  <v-theme-provider :theme="isDark ? 'dark' : 'light'">
    <div class="vfb-root vfb-builder" :class="{ 'vfb-dark': isDark }" :style="rootStyle" tabindex="-1" @keydown="onKeydown">
      <!-- Toolbar -->
      <header class="vfb-toolbar">
        <div class="tw:flex tw:items-center tw:gap-3 tw:min-w-0 tw:flex-1">
          <div class="vfb-neu-sm tw:w-10 tw:h-10 tw:grid tw:place-items-center tw:shrink-0">
            <v-icon icon="mdi-form-select" class="vfb-primary-text" />
          </div>
          <input v-model="store.schema.value.title" class="vfb-title-input" aria-label="Form title" placeholder="Untitled form" />
          <span class="vfb-pill" :class="store.schema.value.settings.published ? 'is-on' : ''">
            {{ store.schema.value.settings.published ? 'Published' : 'Draft' }}
          </span>
        </div>

        <div class="tw:flex tw:items-center tw:gap-2 tw:flex-wrap">
          <template v-if="mode === 'editor'">
            <button type="button" class="vfb-btn is-icon" title="Undo (Ctrl+Z)" :disabled="!store.canUndo.value" @click="store.undo()"><v-icon icon="mdi-undo" size="18" /></button>
            <button type="button" class="vfb-btn is-icon" title="Redo (Ctrl+Shift+Z)" :disabled="!store.canRedo.value" @click="store.redo()"><v-icon icon="mdi-redo" size="18" /></button>
            <button type="button" class="vfb-btn is-icon" title="Schema issues" @click="dialogs.issues = true">
              <v-badge :model-value="errorCount + warningCount > 0" :content="errorCount + warningCount" :color="errorCount ? 'error' : 'warning'" floating>
                <v-icon icon="mdi-alert-decagram-outline" size="18" />
              </v-badge>
            </button>
            <button type="button" class="vfb-btn is-icon" title="JSON" @click="dialogs.json = true"><v-icon icon="mdi-code-json" size="18" /></button>
            <button type="button" class="vfb-btn is-icon" title="Translations" @click="dialogs.translations = true"><v-icon icon="mdi-translate" size="18" /></button>
            <button v-if="aiGenerate" type="button" class="vfb-btn is-icon" title="Generate with AI" @click="dialogs.ai = true"><v-icon icon="mdi-creation" size="18" /></button>
          </template>

          <div class="vfb-segment">
            <button type="button" :class="{ 'is-active': mode === 'editor' }" @click="mode = 'editor'"><v-icon icon="mdi-pencil-ruler" size="16" /> Editor</button>
            <button type="button" :class="{ 'is-active': mode === 'preview' }" @click="mode = 'preview'"><v-icon icon="mdi-eye-outline" size="16" /> Preview</button>
          </div>

          <button type="button" class="vfb-btn is-icon" :title="isDark ? 'Light mode' : 'Dark mode'" @click="isDark = !isDark">
            <v-icon :icon="isDark ? 'mdi-white-balance-sunny' : 'mdi-weather-night'" size="18" />
          </button>
          <button type="button" class="vfb-btn is-primary" @click="save"><v-icon icon="mdi-content-save-outline" size="18" /> {{ saveLabel }}</button>
        </div>
      </header>

      <!-- Editor -->
      <div v-if="mode === 'editor'" class="vfb-builder-body">
        <ElementsPanel />
        <BuilderCanvas />
        <SettingsPanel :embed-base-url="embedBaseUrl" />
      </div>

      <!-- Preview -->
      <div v-else class="vfb-preview-body">
        <section class="vfb-panel vfb-neu">
          <div class="tw:flex tw:items-center tw:gap-2 tw:p-3 tw:flex-wrap">
            <div class="vfb-segment">
              <button v-for="d in devices" :key="d.value" type="button" :title="d.title" :class="{ 'is-active': device === d.value }" @click="device = d.value">
                <v-icon :icon="d.icon" size="16" />
              </button>
            </div>
            <v-select
              v-if="store.schema.value.settings.locales.length > 1"
              v-model="previewLocale"
              :items="store.schema.value.settings.locales"
              variant="solo"
              flat
              density="compact"
              hide-details
              prepend-inner-icon="mdi-translate"
              class="tw:max-w-[160px]"
            />
            <div class="tw:flex-1" />
            <button type="button" class="vfb-btn is-sm" @click="resetPreview"><v-icon icon="mdi-restart" size="14" /> Reset</button>
          </div>
          <div class="vfb-scroll tw:flex-1">
            <div class="tw:mx-auto tw:transition-all" :style="{ maxWidth: deviceWidth }">
              <FormViewer
                :key="previewKey"
                v-model="previewData"
                :schema="store.schema.value"
                :locale="previewLocale"
                :dark="isDark"
                :library="libraryItems"
                :fetcher="fetcher"
                embedded
                @submit="onPreviewSubmit"
              />
            </div>
          </div>
        </section>
        <aside class="vfb-panel vfb-neu">
          <div class="tw:p-3 tw:font-bold">Live data</div>
          <div class="vfb-scroll tw:flex-1 tw:px-3 tw:pb-3">
            <pre class="vfb-code">{{ JSON.stringify(previewData, null, 2) }}</pre>
            <template v-if="lastSubmit">
              <div class="tw:font-bold tw:mt-4 tw:mb-2">Last submit payload</div>
              <pre class="vfb-code">{{ JSON.stringify(lastSubmit, null, 2) }}</pre>
            </template>
          </div>
        </aside>
      </div>

      <JsonDialog v-model="dialogs.json" />
      <IssuesDialog v-model="dialogs.issues" />
      <TranslationsDialog v-model="dialogs.translations" />
      <AiDialog v-if="aiGenerate" v-model="dialogs.ai" :generate="aiGenerate" @workflow="emit('ai-workflow', $event)" />
      <v-snackbar v-model="toast.show" :timeout="2200" location="bottom right" :color="toast.color">{{ toast.text }}</v-snackbar>
    </div>
  </v-theme-provider>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, provide, reactive, ref, watch } from 'vue'
import type { AiGenerateFn, FormSchema, LibraryItem, OptionsFetcher, SchemaIssue, SubmitPayload, WorkflowDefinition } from '../../types'
import { createEmptySchema, deepClone } from '../../core/schema'
import FormViewer from '../viewer/FormViewer.vue'
import ElementsPanel from './ElementsPanel.vue'
import BuilderCanvas from './BuilderCanvas.vue'
import SettingsPanel from './settings/SettingsPanel.vue'
import JsonDialog from './dialogs/JsonDialog.vue'
import IssuesDialog from './dialogs/IssuesDialog.vue'
import TranslationsDialog from './dialogs/TranslationsDialog.vue'
import AiDialog from './dialogs/AiDialog.vue'
import { builderKey, builderUiKey, createBuilderStore } from './store'

const props = withDefaults(
  defineProps<{
    /** The form schema (v-model). */
    modelValue?: FormSchema | Partial<FormSchema> | null
    /** Reusable Library items (v-model:library). When omitted, the library is kept in localStorage. */
    library?: LibraryItem[]
    /** localStorage key used when `library` is not bound. Set to '' to disable. */
    libraryStorageKey?: string
    /** Deployed BPMN processes selectable for "Start workflow on submit". */
    workflows?: WorkflowDefinition[]
    /** Enables the AI button. Return a generated schema (and optional workflow). */
    aiGenerate?: AiGenerateFn
    /** Dark theme (v-model:dark). */
    dark?: boolean
    /** CSS height of the builder, e.g. '100vh' or '800px'. */
    height?: string
    /** Base URL used to build the embed snippet. */
    embedBaseUrl?: string
    /** Custom fetch for API-driven options in preview. */
    fetcher?: OptionsFetcher
    saveLabel?: string
  }>(),
  { libraryStorageKey: 'vfb-library', workflows: () => [], dark: undefined, height: '100vh', saveLabel: 'Save' }
)

const emit = defineEmits<{
  'update:modelValue': [schema: FormSchema]
  'update:library': [library: LibraryItem[]]
  'update:dark': [dark: boolean]
  save: [schema: FormSchema, issues: SchemaIssue[]]
  'preview-submit': [payload: SubmitPayload]
  'ai-workflow': [workflow: unknown]
}>()

// ---------- library (controlled or localStorage) ----------
function readStoredLibrary(): LibraryItem[] {
  if (!props.libraryStorageKey || typeof localStorage === 'undefined') return []
  try {
    return JSON.parse(localStorage.getItem(props.libraryStorageKey) || '[]')
  } catch {
    return []
  }
}
const libraryItems = ref<LibraryItem[]>(props.library ? deepClone(props.library) : readStoredLibrary())
watch(
  () => props.library,
  (l) => l && JSON.stringify(l) !== JSON.stringify(libraryItems.value) && (libraryItems.value = deepClone(l)),
  { deep: true }
)
watch(
  libraryItems,
  (l) => {
    emit('update:library', deepClone(l))
    if (!props.library && props.libraryStorageKey && typeof localStorage !== 'undefined')
      localStorage.setItem(props.libraryStorageKey, JSON.stringify(l))
  },
  { deep: true }
)

// ---------- store ----------
const workflowsRef = computed(() => props.workflows)
const store = createBuilderStore((props.modelValue as FormSchema) || createEmptySchema(), libraryItems, workflowsRef)
provide(builderKey, store)

// ---------- theme ----------
const innerDark = ref(props.dark ?? false)
const isDark = computed({
  get: () => props.dark ?? innerDark.value,
  set: (v) => {
    innerDark.value = v
    emit('update:dark', v)
  }
})
provide(builderUiKey, { dark: isDark })

// ---------- schema sync + history ----------
let lastEmitted = ''
let timer: ReturnType<typeof setTimeout> | undefined
watch(
  () => store.schema.value,
  () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      store.commit()
      const json = JSON.stringify(store.schema.value)
      if (json !== lastEmitted) {
        lastEmitted = json
        emit('update:modelValue', JSON.parse(json))
      }
    }, 350)
  },
  { deep: true }
)
watch(
  () => props.modelValue,
  (v) => {
    if (!v) return
    const json = JSON.stringify(v)
    if (json === lastEmitted || json === JSON.stringify(store.schema.value)) return
    lastEmitted = json
    store.setSchema(v as FormSchema, true)
  },
  { deep: true }
)
onBeforeUnmount(() => clearTimeout(timer))

// ---------- toolbar ----------
const mode = ref<'editor' | 'preview'>('editor')
const dialogs = reactive({ json: false, issues: false, translations: false, ai: false })
const toast = reactive({ show: false, text: '', color: 'success' })
const errorCount = computed(() => store.issues.value.filter((i) => i.level === 'error').length)
const warningCount = computed(() => store.issues.value.length - errorCount.value)

function save() {
  store.commit()
  const schema = deepClone(store.schema.value)
  schema.updatedAt = new Date().toISOString()
  const issues = store.issues.value
  emit('save', schema, issues)
  const errors = issues.filter((i) => i.level === 'error').length
  Object.assign(toast, errors
    ? { show: true, text: `Saved with ${errors} schema error(s)`, color: 'warning' }
    : { show: true, text: 'Form saved', color: 'success' })
}

// ---------- preview ----------
const devices = [
  { value: 'desktop', title: 'Desktop', icon: 'mdi-monitor', width: '100%' },
  { value: 'tablet', title: 'Tablet', icon: 'mdi-tablet', width: '768px' },
  { value: 'mobile', title: 'Mobile', icon: 'mdi-cellphone', width: '390px' }
] as const
const device = ref<(typeof devices)[number]['value']>('desktop')
const deviceWidth = computed(() => devices.find((d) => d.value === device.value)!.width)
const previewLocale = ref(store.schema.value.settings.defaultLocale)
const previewData = ref<Record<string, any>>({})
const previewKey = ref(0)
const lastSubmit = ref<SubmitPayload | null>(null)
watch(mode, (m) => {
  if (m !== 'preview') return
  const s = store.schema.value.settings
  if (!s.locales.includes(previewLocale.value)) previewLocale.value = s.defaultLocale
  resetPreview()
})
function resetPreview() {
  previewData.value = {}
  lastSubmit.value = null
  previewKey.value++
}
function onPreviewSubmit(payload: SubmitPayload) {
  lastSubmit.value = payload
  emit('preview-submit', payload)
}

// ---------- keyboard ----------
function onKeydown(e: KeyboardEvent) {
  if (mode.value !== 'editor') return
  const target = e.target as HTMLElement
  const typing = target.closest('input, textarea, select, [contenteditable="true"]')
  const mod = e.ctrlKey || e.metaKey
  if (mod && !typing && e.key.toLowerCase() === 'z') {
    e.preventDefault()
    if (e.shiftKey) store.redo()
    else store.undo()
  } else if (mod && !typing && e.key.toLowerCase() === 'y') {
    e.preventDefault()
    store.redo()
  } else if ((e.key === 'Delete' || e.key === 'Backspace') && !typing && store.selectedId.value) {
    e.preventDefault()
    store.removeElement(store.selectedId.value)
  } else if (e.key === 'Escape' && !typing) {
    store.select(null)
  }
}

const rootStyle = computed(() => ({
  '--vfb-height': props.height,
  '--vfb-primary': store.schema.value.settings.appearance.primaryColor
}))

defineExpose({
  store,
  getSchema: () => deepClone(store.schema.value),
  setSchema: (s: FormSchema) => store.setSchema(s, true),
  save
})
</script>
