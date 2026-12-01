<template>
  <div>
    <div class="vfb-segment tw:w-full tw:mb-3">
      <button v-for="m in modes" :key="m.value" type="button" class="tw:flex-1 tw:justify-center" :class="{ 'is-active': options.mode === m.value }" @click="options.mode = m.value">
        <v-icon :icon="m.icon" size="14" /> {{ m.title }}
      </button>
    </div>

    <!-- Static list -->
    <template v-if="options.mode === 'static'">
      <draggable :list="options.items" :item-key="(o: OptionItem) => options.items.indexOf(o)" handle=".vfb-drag-handle" :animation="150">
        <template #item="{ element: o, index: i }">
          <div class="tw:flex tw:gap-1.5 tw:items-center tw:mb-2">
            <v-icon icon="mdi-drag-vertical" size="16" class="vfb-drag-handle vfb-muted" />
            <v-text-field v-bind="field" :model-value="o.label" placeholder="Label" class="tw:flex-1" @update:model-value="setLabel(o, $event)" />
            <v-text-field v-bind="field" v-model="o.value" placeholder="Value" class="tw:flex-1" />
            <button type="button" class="vfb-btn is-sm is-icon is-danger" aria-label="Remove option" @click="options.items.splice(i, 1)">
              <v-icon icon="mdi-close" size="14" />
            </button>
          </div>
        </template>
      </draggable>
      <div class="tw:flex tw:gap-2 tw:flex-wrap">
        <button type="button" class="vfb-btn is-sm" @click="addOption"><v-icon icon="mdi-plus" size="14" /> Option</button>
        <button type="button" class="vfb-btn is-sm" @click="openBulk"><v-icon icon="mdi-text-box-edit-outline" size="14" /> Bulk edit</button>
        <button type="button" class="vfb-btn is-sm" @click="$emit('save-to-library')"><v-icon icon="mdi-bookshelf" size="14" /> Save list</button>
      </div>
      <div v-if="bulkOpen" class="tw:mt-3">
        <textarea v-model="bulkText" class="vfb-code-input" rows="6" placeholder="One per line: label  — or —  value|label" />
        <button type="button" class="vfb-btn is-sm tw:mt-2" @click="applyBulk">Apply</button>
      </div>
    </template>

    <!-- API -->
    <template v-else-if="options.mode === 'api'">
      <SettingRow label="URL" :hint="urlHint">
        <v-text-field v-bind="field" v-model="api.url" placeholder="https://api.example.com/items" />
      </SettingRow>
      <div class="tw:grid tw:grid-cols-2 tw:gap-2">
        <SettingRow label="Method"><v-select v-bind="field" v-model="api.method" :items="['GET', 'POST']" /></SettingRow>
        <SettingRow label="Items path" hint="Dot path of the array in the response (empty = root)."><v-text-field v-bind="field" v-model="api.itemsPath" placeholder="data.items" /></SettingRow>
        <SettingRow label="Label key"><v-text-field v-bind="field" v-model="api.labelKey" placeholder="name" /></SettingRow>
        <SettingRow label="Value key"><v-text-field v-bind="field" v-model="api.valueKey" placeholder="id" /></SettingRow>
      </div>
      <div v-if="deps.length" class="vfb-muted tw:text-xs tw:mb-2">
        <v-icon icon="mdi-link-variant" size="13" /> Dependent on: <strong>{{ deps.join(', ') }}</strong>
      </div>
      <button type="button" class="vfb-btn is-sm" :disabled="!api.url || testing" @click="test">
        <v-progress-circular v-if="testing" indeterminate size="12" width="2" />
        <v-icon v-else icon="mdi-play-outline" size="14" /> Test request
      </button>
      <div v-if="testResult" class="tw:text-xs tw:mt-2" :class="testOk ? 'vfb-muted' : 'vfb-error'">{{ testResult }}</div>
    </template>

    <!-- Library -->
    <template v-else>
      <SettingRow label="Option list">
        <v-select
          v-bind="field"
          v-model="options.libraryId"
          :items="libraryLists"
          item-title="name"
          item-value="id"
          placeholder="Select a Library list"
          no-data-text="No option lists in the Library yet"
        />
      </SettingRow>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import draggable from 'vuedraggable'
import type { ApiOptionsSource, OptionItem, OptionsSource } from '../../../types'
import { apiDependencies, defaultFetcher, mapApiItems, resolveUrl } from '../../../core/options'
import { useBuilder } from '../store'
import SettingRow from './SettingRow.vue'
import { field } from './fieldProps'

const props = defineProps<{ options: OptionsSource }>()
defineEmits<{ 'save-to-library': [] }>()
const store = useBuilder()

const urlHint = 'Use {{fieldName}} placeholders for dependent dropdowns, e.g. https://api.example.com/cities?country={{country}}'
const modes = [
  { value: 'static', title: 'Static', icon: 'mdi-format-list-bulleted' },
  { value: 'api', title: 'API', icon: 'mdi-api' },
  { value: 'library', title: 'Library', icon: 'mdi-bookshelf' }
] as const

watch(
  () => props.options,
  (o) => {
    if (!o.api) o.api = { url: '', method: 'GET', itemsPath: '', labelKey: 'label', valueKey: 'value' }
  },
  { immediate: true }
)
const api = computed<ApiOptionsSource>(() => props.options.api || { url: '' })
const deps = computed(() => apiDependencies(props.options.api))
const libraryLists = computed(() => store.library.value.filter((l) => l.kind === 'options'))

function slug(s: string) {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
}

function setLabel(o: OptionItem, label: string) {
  const autoValue = o.value === slug(o.label) || o.value === '' || /^option_\d+$/.test(String(o.value))
  o.label = label
  if (autoValue) o.value = slug(label)
}

function addOption() {
  const n = props.options.items.length + 1
  props.options.items.push({ label: `Option ${n}`, value: `option_${n}` })
}

const bulkOpen = ref(false)
const bulkText = ref('')
function openBulk() {
  bulkText.value = props.options.items.map((o) => (o.value === slug(o.label) ? o.label : `${o.value}|${o.label}`)).join('\n')
  bulkOpen.value = !bulkOpen.value
}
function applyBulk() {
  props.options.items = bulkText.value
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const [a, b] = l.split('|')
      return b !== undefined ? { value: a.trim(), label: b.trim() } : { label: a, value: slug(a) }
    })
  bulkOpen.value = false
}

const testing = ref(false)
const testResult = ref('')
const testOk = ref(true)
async function test() {
  testing.value = true
  testResult.value = ''
  try {
    const { url } = resolveUrl(api.value.url, () => 'test')
    const res = await defaultFetcher({ url, method: api.value.method || 'GET', headers: api.value.headers })
    const items = mapApiItems(res, api.value)
    testOk.value = items.length > 0
    testResult.value = items.length
      ? `Loaded ${items.length} options, e.g. ${items
          .slice(0, 3)
          .map((i) => i.label)
          .join(', ')}`
      : 'Response contained no items — check the items path.'
  } catch (e) {
    testOk.value = false
    testResult.value = (e as Error).message
  } finally {
    testing.value = false
  }
}
</script>
