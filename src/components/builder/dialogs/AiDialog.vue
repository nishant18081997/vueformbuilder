<template>
  <v-dialog :model-value="modelValue" max-width="620" @update:model-value="$emit('update:modelValue', $event)">
    <div class="vfb-root vfb-neu tw:p-6" :class="{ 'vfb-dark': dark }">
      <div class="tw:flex tw:items-center tw:gap-3 tw:mb-1">
        <v-icon icon="mdi-creation" class="vfb-primary-text" />
        <div class="tw:font-bold tw:text-lg tw:flex-1">Generate with AI</div>
        <button type="button" class="vfb-btn is-icon is-sm" aria-label="Close" @click="$emit('update:modelValue', false)"><v-icon icon="mdi-close" size="16" /></button>
      </div>
      <p class="vfb-muted tw:text-sm tw:mb-4">Describe the form you need. The generated form can replace the current one or be appended as new pages.</p>
      <v-textarea
        v-model="prompt"
        variant="solo"
        flat
        rows="4"
        auto-grow
        hide-details
        placeholder="e.g. Job application with personal details, work experience (repeatable), CV upload and signature"
      />
      <div class="tw:flex tw:flex-wrap tw:items-center tw:gap-4 tw:mt-3">
        <v-checkbox v-model="withWorkflow" label="Also generate a workflow" hide-details density="compact" />
        <div class="vfb-segment">
          <button type="button" :class="{ 'is-active': mode === 'replace' }" @click="mode = 'replace'">Replace</button>
          <button type="button" :class="{ 'is-active': mode === 'append' }" @click="mode = 'append'">Append pages</button>
        </div>
      </div>
      <div v-if="error" class="vfb-error tw:mt-3">{{ error }}</div>
      <div class="tw:flex tw:justify-end tw:gap-2 tw:mt-5">
        <button type="button" class="vfb-btn" @click="$emit('update:modelValue', false)">Cancel</button>
        <button type="button" class="vfb-btn is-primary" :disabled="!prompt.trim() || loading" @click="run">
          <v-progress-circular v-if="loading" indeterminate size="16" width="2" />
          <v-icon v-else icon="mdi-creation" size="16" />
          Generate
        </button>
      </div>
    </div>
  </v-dialog>
</template>

<script setup lang="ts">
import { inject, ref } from 'vue'
import type { AiGenerateFn, FormPage, FormSchema } from '../../../types'
import { cloneElement, createPage, deepClone, normalizeSchema } from '../../../core/schema'
import { builderUiKey, useBuilder } from '../store'

const props = defineProps<{ modelValue: boolean; generate: AiGenerateFn }>()
const emit = defineEmits<{ 'update:modelValue': [v: boolean]; workflow: [workflow: unknown] }>()
const store = useBuilder()
const dark = inject(builderUiKey)?.dark
const prompt = ref('')
const withWorkflow = ref(false)
const mode = ref<'replace' | 'append'>('replace')
const loading = ref(false)
const error = ref('')

async function run() {
  loading.value = true
  error.value = ''
  try {
    const result = await props.generate(prompt.value.trim(), { withWorkflow: withWorkflow.value })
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
    if (result.workflow) emit('workflow', result.workflow)
    emit('update:modelValue', false)
    prompt.value = ''
  } catch (e: any) {
    error.value = e?.message || String(e)
  } finally {
    loading.value = false
  }
}
</script>
