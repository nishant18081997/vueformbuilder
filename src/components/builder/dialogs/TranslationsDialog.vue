<template>
  <v-dialog :model-value="modelValue" max-width="1000" scrollable @update:model-value="$emit('update:modelValue', $event)">
    <div class="vfb-root vfb-neu vfb-dialog tw:p-6" :class="{ 'vfb-dark': dark }">
      <div class="tw:flex tw:items-center tw:gap-3 tw:mb-4">
        <div class="tw:font-bold tw:text-lg tw:flex-1">Translations</div>
        <button type="button" class="vfb-btn is-icon is-sm" aria-label="Close" @click="$emit('update:modelValue', false)"><v-icon icon="mdi-close" size="16" /></button>
      </div>
      <div v-if="!otherLocales.length" class="vfb-empty">
        <v-icon icon="mdi-translate" size="36" />
        Add more languages under Form → Languages to translate this form.
      </div>
      <template v-else>
        <v-text-field v-model="search" v-bind="field" prepend-inner-icon="mdi-magnify" placeholder="Filter texts" clearable class="tw:mb-3" />
        <div class="vfb-scroll">
          <table class="vfb-table">
            <thead>
              <tr>
                <th>{{ settings.defaultLocale }} (default)</th>
                <th v-for="l in otherLocales" :key="l">{{ l }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="entry in filtered" :key="entry.key">
                <td class="tw:min-w-[200px]">
                  <div>{{ entry.source }}</div>
                  <div class="vfb-muted tw:text-xs">{{ entry.context }}</div>
                </td>
                <td v-for="l in otherLocales" :key="l" class="tw:min-w-[200px]">
                  <v-text-field
                    v-bind="field"
                    :model-value="store.schema.value.translations[l]?.[entry.key] || ''"
                    :placeholder="entry.source"
                    @update:model-value="setText(l, entry.key, $event)"
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </div>
  </v-dialog>
</template>

<script setup lang="ts">
import { computed, inject, ref } from 'vue'
import { translatableEntries } from '../../../core/i18n'
import { builderUiKey, useBuilder } from '../store'
import { field } from '../settings/fieldProps'

defineProps<{ modelValue: boolean }>()
defineEmits<{ 'update:modelValue': [v: boolean] }>()
const store = useBuilder()
const dark = inject(builderUiKey)?.dark
const search = ref('')
const settings = computed(() => store.schema.value.settings)
const otherLocales = computed(() => settings.value.locales.filter((l) => l !== settings.value.defaultLocale))
const entries = computed(() => translatableEntries(store.schema.value))
const filtered = computed(() => {
  const q = (search.value || '').toLowerCase()
  return q ? entries.value.filter((e) => `${e.source} ${e.context}`.toLowerCase().includes(q)) : entries.value
})

function setText(locale: string, key: string, value: string) {
  const tr = store.schema.value.translations
  tr[locale] ||= {}
  if (value) tr[locale][key] = value
  else delete tr[locale][key]
}
</script>
