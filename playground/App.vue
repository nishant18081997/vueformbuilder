<template>
  <v-app :theme="dark ? 'dark' : 'light'" class="pg-app">
    <nav class="pg-nav" :class="{ 'is-dark': dark }">
      <strong>@er-nishant/vue-form-builder</strong>
      <div class="pg-tabs">
        <button :class="{ active: view === 'builder' }" @click="view = 'builder'">Builder</button>
        <button :class="{ active: view === 'viewer' }" @click="view = 'viewer'">Viewer (host app)</button>
      </div>
      <div class="pg-tabs">
        <span>Sample:</span>
        <button :class="{ active: sample === 'simple' }" @click="loadSample('simple')">Simple</button>
        <button :class="{ active: sample === 'dev' }" @click="loadSample('dev')">Dev</button>
        <button @click="loadSample('blank')">Blank</button>
      </div>
    </nav>

    <FormBuilder
      v-if="view === 'builder'"
      v-model="schema"
      v-model:library="library"
      v-model:dark="dark"
      :workflows="sampleWorkflows"
      :ai-generate="mockAi"
      embed-base-url="https://forms.example.com/embed"
      height="calc(100vh - 52px)"
      @save="onSave"
      @ai-workflow="(w: unknown) => console.info('AI workflow', w)"
    />

    <div v-else class="pg-viewer">
      <FormViewer
        v-model="data"
        :schema="saved || schema"
        :dark="dark"
        :locale="locale"
        :library="library"
        :submit-handler="fakeSubmit"
        @submit="(p) => submissions.unshift(p)"
        @start-workflow="(w) => console.info('start workflow', w)"
      />
      <aside class="pg-side" :class="{ 'is-dark': dark }">
        <div class="pg-row">
          <label>Locale</label>
          <select v-model="locale">
            <option v-for="l in (saved || schema).settings.locales" :key="l" :value="l">{{ l }}</option>
          </select>
          <label><input v-model="dark" type="checkbox" /> Dark</label>
        </div>
        <h4>Submissions ({{ submissions.length }})</h4>
        <pre v-for="(s, i) in submissions" :key="i">{{ pretty(s) }}</pre>
      </aside>
    </div>
  </v-app>
</template>

<script setup lang="ts">
const pretty = (v: unknown) =>
  JSON.stringify(v, (_k, x) => (typeof x === 'string' && x.startsWith('data:') && x.length > 80 ? `${x.slice(0, 60)}… (${x.length} chars)` : x), 2)

import { ref, watch } from 'vue'
import type { FormSchema, LibraryItem, SchemaIssue, SubmitPayload } from '../src'
import { createEmptySchema, FormBuilder, FormViewer } from '../src'
import { devSchema, mockAi, sampleLibrary, sampleWorkflows, simpleSchema } from './samples'

const STORE = 'vfb-playground'
const stored = JSON.parse(localStorage.getItem(STORE) || 'null') as { schema: FormSchema; library: LibraryItem[] } | null

const view = ref<'builder' | 'viewer'>('builder')
const sample = ref<'simple' | 'dev' | 'blank' | ''>(stored ? '' : 'dev')
const schema = ref<FormSchema>(stored?.schema || devSchema())
const saved = ref<FormSchema | null>(stored?.schema || null)
const library = ref<LibraryItem[]>(stored?.library || sampleLibrary)
const dark = ref(false)
const locale = ref('en')
const data = ref<Record<string, any>>({})
const submissions = ref<SubmitPayload[]>([])
const console = window.console

watch(dark, (d) => document.documentElement.classList.toggle('dark', d), { immediate: true })
watch(library, (l) => localStorage.setItem(STORE, JSON.stringify({ schema: saved.value || schema.value, library: l })), { deep: true })

function loadSample(name: 'simple' | 'dev' | 'blank') {
  sample.value = name
  schema.value = name === 'simple' ? simpleSchema() : name === 'dev' ? devSchema() : createEmptySchema()
  saved.value = null
  data.value = {}
}

function onSave(s: FormSchema, issues: SchemaIssue[]) {
  saved.value = s
  localStorage.setItem(STORE, JSON.stringify({ schema: s, library: library.value }))
  console.info('saved', s, issues)
}

async function fakeSubmit(payload: SubmitPayload) {
  await new Promise((r) => setTimeout(r, 500))
  console.info('POST /api/submissions', payload)
}
</script>

<style>
.pg-app { background: transparent !important; }
.pg-nav {
  height: 52px;
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 0 18px;
  color: #2f3a4b;
  font-size: 14px;
}
.pg-nav.is-dark { color: #e3e8f0; }
.pg-tabs { display: flex; align-items: center; gap: 6px; }
.pg-tabs button {
  padding: 6px 12px;
  border-radius: 10px;
  color: inherit;
  opacity: 0.75;
}
.pg-tabs button.active { opacity: 1; font-weight: 700; box-shadow: inset 3px 3px 6px rgba(0,0,0,.12), inset -3px -3px 6px rgba(255,255,255,.6); }
.pg-nav.is-dark .pg-tabs button.active { box-shadow: inset 3px 3px 6px rgba(0,0,0,.4), inset -3px -3px 6px rgba(255,255,255,.05); }
.pg-viewer { display: grid; grid-template-columns: minmax(0, 1fr) 380px; gap: 18px; padding: 0 18px 18px; }
.pg-side { padding: 16px; font-size: 13px; color: #2f3a4b; }
.pg-side.is-dark { color: #e3e8f0; }
.pg-side pre { white-space: pre-wrap; word-break: break-all; font-size: 11px; margin: 8px 0; padding: 10px; border-radius: 10px; background: rgba(127,127,127,.08); }
.pg-row { display: flex; gap: 10px; align-items: center; margin-bottom: 12px; }
.pg-row select { border: 1px solid rgba(127,127,127,.4); border-radius: 6px; padding: 2px 6px; color: inherit; }
@media (max-width: 900px) { .pg-viewer { grid-template-columns: 1fr; } .pg-nav { flex-wrap: wrap; height: auto; padding: 8px 18px; gap: 8px; } }
</style>
