<template>
  <v-dialog :model-value="modelValue" max-width="860" scrollable @update:model-value="$emit('update:modelValue', $event)">
    <div class="vfb-root vfb-neu vfb-dialog tw:p-6" :class="{ 'vfb-dark': dark }">
      <div class="tw:flex tw:items-center tw:gap-3 tw:mb-4">
        <div class="tw:font-bold tw:text-lg tw:flex-1">Form JSON</div>
        <button type="button" class="vfb-btn is-sm" @click="copy"><v-icon :icon="copied ? 'mdi-check' : 'mdi-content-copy'" size="14" /> Copy</button>
        <button type="button" class="vfb-btn is-sm" @click="download"><v-icon icon="mdi-download" size="14" /> Export</button>
        <label class="vfb-btn is-sm">
          <v-icon icon="mdi-upload" size="14" /> Import
          <input type="file" accept="application/json,.json" hidden @change="importFile" />
        </label>
        <button type="button" class="vfb-btn is-icon is-sm" aria-label="Close" @click="$emit('update:modelValue', false)"><v-icon icon="mdi-close" size="16" /></button>
      </div>
      <textarea v-model="text" class="vfb-code-input tw:flex-1" rows="22" spellcheck="false" />
      <div v-if="error" class="vfb-error tw:mt-2">{{ error }}</div>
      <div class="tw:flex tw:justify-end tw:gap-2 tw:mt-4">
        <button type="button" class="vfb-btn" @click="$emit('update:modelValue', false)">Cancel</button>
        <button type="button" class="vfb-btn is-primary" @click="apply"><v-icon icon="mdi-check" size="16" /> Apply</button>
      </div>
    </div>
  </v-dialog>
</template>

<script setup lang="ts">
import { inject, ref, watch } from 'vue'
import { builderUiKey, useBuilder } from '../store'
import type { FormSchema } from '../../../types'

const props = defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [v: boolean] }>()
const store = useBuilder()
const dark = inject(builderUiKey)?.dark
const text = ref('')
const error = ref('')
const copied = ref(false)

watch(
  () => props.modelValue,
  (open) => {
    if (!open) return
    text.value = JSON.stringify(store.schema.value, null, 2)
    error.value = ''
  }
)

function parse(): FormSchema | null {
  try {
    const parsed = JSON.parse(text.value)
    if (!parsed || !Array.isArray(parsed.pages)) throw new Error('Schema must contain a "pages" array.')
    error.value = ''
    return parsed
  } catch (e: any) {
    error.value = e.message
    return null
  }
}

function apply() {
  const parsed = parse()
  if (!parsed) return
  store.setSchema(parsed)
  emit('update:modelValue', false)
}

async function copy() {
  await navigator.clipboard?.writeText(text.value)
  copied.value = true
  setTimeout(() => (copied.value = false), 1500)
}

function download() {
  const blob = new Blob([text.value], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `${(store.schema.value.title || 'form').replace(/[^\w-]+/g, '-').toLowerCase()}.json`
  a.click()
  URL.revokeObjectURL(a.href)
}

async function importFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  text.value = await file.text()
  input.value = ''
  parse()
}
</script>
