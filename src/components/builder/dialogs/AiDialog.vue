<template>
  <v-dialog :model-value="modelValue" max-width="640" scrollable @update:model-value="$emit('update:modelValue', $event)">
    <div class="vfb-root vfb-neu tw:p-6" :class="{ 'vfb-dark': dark }">
      <div class="tw:flex tw:items-center tw:gap-3 tw:mb-1">
        <v-icon icon="mdi-creation" class="vfb-primary-text" />
        <div class="tw:font-bold tw:text-lg tw:flex-1">Generate form with AI</div>
        <button v-if="!generate" type="button" class="vfb-btn is-sm" :class="{ 'is-active': showSettings }" @click="showSettings = !showSettings">
          <v-icon icon="mdi-cog-outline" size="14" /> AI settings
        </button>
        <button type="button" class="vfb-btn is-icon is-sm" aria-label="Close" @click="$emit('update:modelValue', false)"><v-icon icon="mdi-close" size="16" /></button>
      </div>

      <!-- Connection settings -->
      <div v-if="!generate && showSettings" class="vfb-inset tw:rounded-2xl tw:p-4 tw:my-3">
        <SettingRow label="Provider">
          <v-select v-bind="field" :model-value="aiSettings.provider" :items="aiProviders" item-title="name" item-value="id" @update:model-value="setProvider" />
        </SettingRow>
        <SettingRow label="API URL" hint="OpenAI-compatible base URL; the builder calls {url}/chat/completions.">
          <v-text-field v-bind="field" v-model="aiSettings.baseUrl" placeholder="https://api.example.com/v1" />
        </SettingRow>
        <SettingRow label="Model">
          <div class="tw:flex tw:gap-2 tw:items-center">
            <v-combobox v-bind="field" v-model="aiSettings.model" :items="modelItems" placeholder="Select or type a model" class="tw:flex-1" />
            <button type="button" class="vfb-btn is-sm is-icon" title="Load models from the API" :disabled="!aiSettings.baseUrl || loadingModels" @click="loadModels">
              <v-progress-circular v-if="loadingModels" indeterminate size="14" width="2" />
              <v-icon v-else icon="mdi-refresh" size="16" />
            </button>
          </div>
        </SettingRow>
        <SettingRow label="API key">
          <v-text-field
            v-bind="field"
            v-model="aiSettings.apiKey"
            :type="showKey ? 'text' : 'password'"
            :placeholder="preset?.keyOptional ? 'Optional' : 'Paste your API key'"
            :append-inner-icon="showKey ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
            autocomplete="off"
            @click:append-inner="showKey = !showKey"
          />
        </SettingRow>
        <div class="tw:flex tw:flex-wrap tw:items-center tw:gap-x-4 tw:gap-y-1">
          <v-checkbox v-model="aiSettings.rememberKey" label="Remember key on this device" hide-details density="compact" />
          <a v-if="preset?.keyUrl" :href="preset.keyUrl" target="_blank" rel="noopener" class="vfb-primary-text tw:text-sm tw:font-semibold">
            <v-icon icon="mdi-key-plus" size="14" /> Create an API key
          </a>
        </div>
        <p class="vfb-muted tw:text-xs tw:mt-2">The key is sent directly from this browser to the provider. Use a restricted key, or a backend proxy in production.</p>
        <div v-if="modelsMsg" class="tw:text-xs tw:mt-2" :class="modelsOk ? 'vfb-muted' : 'vfb-error'">{{ modelsMsg }}</div>
      </div>

      <div v-else-if="!generate" class="vfb-muted tw:text-xs tw:mb-3 tw:mt-1">
        Using <strong>{{ preset?.name || 'Custom' }}</strong> — {{ modelLabel }}
        <span v-if="!ready" class="vfb-error"> — complete the AI settings first</span>
      </div>

      <p class="vfb-muted tw:text-sm tw:mb-3">Describe the form you need. The result can replace the current form or be added as new pages.</p>
      <v-textarea
        v-model="prompt"
        variant="solo"
        flat
        rows="4"
        auto-grow
        hide-details
        placeholder="e.g. Job application with personal details, work experience (repeatable), CV upload and signature"
      />
      <div class="tw:flex tw:items-center tw:mt-3">
        <div class="vfb-segment">
          <button type="button" :class="{ 'is-active': mode === 'replace' }" @click="mode = 'replace'">Replace</button>
          <button type="button" :class="{ 'is-active': mode === 'append' }" @click="mode = 'append'">Append pages</button>
        </div>
      </div>
      <div v-if="error" class="vfb-error tw:mt-3">{{ error }}</div>
      <div class="tw:flex tw:justify-end tw:gap-2 tw:mt-5">
        <button type="button" class="vfb-btn" @click="$emit('update:modelValue', false)">Cancel</button>
        <button type="button" class="vfb-btn is-primary" :disabled="!prompt.trim() || loading || !ready" @click="run">
          <v-progress-circular v-if="loading" indeterminate size="16" width="2" />
          <v-icon v-else icon="mdi-creation" size="16" />
          Generate
        </button>
      </div>
    </div>
  </v-dialog>
</template>

<script setup lang="ts">
import { computed, inject, reactive, ref, watch } from 'vue'
import type { AiConfig, AiGenerateFn, FormPage, FormSchema } from '../../../types'
import { aiProviders, createAiGenerator, defaultAiConfig, listAiModels } from '../../../core/ai'
import { cloneElement, createPage, deepClone, normalizeSchema } from '../../../core/schema'
import { builderUiKey, useBuilder } from '../store'
import SettingRow from '../settings/SettingRow.vue'
import { field } from '../settings/fieldProps'

const props = defineProps<{ modelValue: boolean; generate?: AiGenerateFn; config?: Partial<AiConfig>; storageKey?: string }>()
const emit = defineEmits<{ 'update:modelValue': [v: boolean] }>()
const store = useBuilder()
const dark = inject(builderUiKey)?.dark

// ---------- settings (persisted; the key only when "remember" is on, otherwise for this browser session) ----------
const hasStorage = typeof localStorage !== 'undefined'
function readStored(): Partial<AiConfig> {
  if (!props.storageKey || !hasStorage) return {}
  try {
    const saved = JSON.parse(localStorage.getItem(props.storageKey) || '{}')
    const sessionKey = sessionStorage.getItem(`${props.storageKey}:key`)
    return sessionKey && !saved.apiKey ? { ...saved, apiKey: sessionKey } : saved
  } catch {
    return {}
  }
}
const aiSettings = reactive<AiConfig>({ ...defaultAiConfig(), ...props.config, ...readStored() })
watch(
  aiSettings,
  (c) => {
    if (!props.storageKey || !hasStorage) return
    localStorage.setItem(props.storageKey, JSON.stringify({ ...c, apiKey: c.rememberKey ? c.apiKey : '' }))
    if (c.rememberKey || !c.apiKey) sessionStorage.removeItem(`${props.storageKey}:key`)
    else sessionStorage.setItem(`${props.storageKey}:key`, c.apiKey)
  },
  { deep: true }
)

const preset = computed(() => aiProviders.find((p) => p.id === aiSettings.provider))
const fetchedModels = ref<string[]>([])
const modelItems = computed(() => (fetchedModels.value.length ? fetchedModels.value : preset.value?.models || []))
const ready = computed(() => !!props.generate || (!!aiSettings.baseUrl.trim() && !!aiSettings.model && (!!aiSettings.apiKey || !!preset.value?.keyOptional)))
const showSettings = ref(!ready.value)
const showKey = ref(false)
const modelLabel = computed(() => aiSettings.model || 'no model selected')

function setProvider(id: string) {
  const p = aiProviders.find((x) => x.id === id)
  aiSettings.provider = id
  fetchedModels.value = []
  modelsMsg.value = ''
  if (p && p.id !== 'custom') {
    aiSettings.baseUrl = p.baseUrl
    aiSettings.model = p.models[0] || ''
  }
}

const loadingModels = ref(false)
const modelsMsg = ref('')
const modelsOk = ref(true)
async function loadModels() {
  loadingModels.value = true
  modelsMsg.value = ''
  try {
    fetchedModels.value = await listAiModels(aiSettings)
    modelsOk.value = true
    modelsMsg.value = `${fetchedModels.value.length} models loaded — connection works.`
    if (fetchedModels.value.length && !fetchedModels.value.includes(aiSettings.model)) aiSettings.model = fetchedModels.value[0]
  } catch (e: any) {
    modelsOk.value = false
    modelsMsg.value = e?.message || String(e)
  } finally {
    loadingModels.value = false
  }
}

// ---------- generation ----------
const prompt = ref('')
const mode = ref<'replace' | 'append'>('replace')
const loading = ref(false)
const error = ref('')

async function run() {
  loading.value = true
  error.value = ''
  try {
    const generate = props.generate || createAiGenerator({ ...aiSettings })
    const result = await generate(prompt.value.trim())
    if (!result?.schema?.pages?.length) throw new Error('The generator returned no pages.')
    const current = store.schema.value
    if (mode.value === 'replace') {
      store.setSchema({ ...current, ...result.schema, id: current.id, settings: { ...current.settings, ...(result.schema.settings || {}) } } as FormSchema)
    } else {
      const generated = normalizeSchema({ ...current, pages: result.schema.pages } as FormSchema)
      const next = deepClone(current)
      for (const page of generated.pages) {
        const copy: FormPage = { ...createPage(page.title), description: page.description, conditions: page.conditions }
        next.pages.push(copy)
        // cloneElement assigns fresh ids and names unique within `next`.
        for (const e of page.elements) copy.elements.push(cloneElement(e, next))
      }
      store.setSchema(next)
    }
    emit('update:modelValue', false)
    prompt.value = ''
  } catch (e: any) {
    error.value = e?.message || String(e)
  } finally {
    loading.value = false
  }
}
</script>
