<template>
  <v-expansion-panels v-model="open" multiple variant="accordion" class="vfb-settings-panels tw:pb-4">
    <v-expansion-panel value="general" title="General">
      <v-expansion-panel-text>
        <SettingRow label="Form title"><v-text-field v-bind="field" v-model="schema.title" /></SettingRow>
        <SettingRow label="Description"><v-textarea v-bind="field" v-model="schema.description" rows="2" auto-grow /></SettingRow>
        <SettingRow label="Submit button label"><v-text-field v-bind="field" v-model="s.submitLabel" /></SettingRow>
        <SettingRow label="Success message"><v-textarea v-bind="field" v-model="s.successMessage" rows="2" auto-grow /></SettingRow>
      </v-expansion-panel-text>
    </v-expansion-panel>

    <v-expansion-panel value="publish" title="Publishing & sharing">
      <v-expansion-panel-text>
        <v-switch v-model="s.published" label="Published" inset hide-details density="compact" :color="primary" />
        <v-switch v-model="s.guestAccess" label="Allow guest access (no login)" inset hide-details density="compact" :color="primary" />
        <v-switch v-model="s.embed.enabled" label="Enable website embedding" inset hide-details density="compact" :color="primary" />
        <template v-if="s.embed.enabled">
          <SettingRow label="Allowed domains" hint="Leave empty to allow any domain.">
            <v-combobox v-bind="field" v-model="s.embed.allowedDomains" multiple chips closable-chips placeholder="example.com" />
          </SettingRow>
          <SettingRow label="Embed snippet">
            <textarea class="vfb-code-input" rows="3" readonly :value="embedSnippet" @focus="($event.target as HTMLTextAreaElement).select()" />
          </SettingRow>
        </template>
      </v-expansion-panel-text>
    </v-expansion-panel>

    <v-expansion-panel value="workflow" title="Workflow">
      <v-expansion-panel-text>
        <v-switch v-model="s.startWorkflowOnSubmit" label="Start workflow on submit" inset hide-details density="compact" :color="primary" />
        <SettingRow v-if="s.startWorkflowOnSubmit" label="BPMN process" hint="Deployed process started with the submitted data.">
          <v-select v-if="workflows.length" v-bind="field" v-model="s.workflowProcessKey" :items="workflows" item-title="name" item-value="key" />
          <v-text-field v-else v-bind="field" v-model="s.workflowProcessKey" placeholder="process-key" />
        </SettingRow>
      </v-expansion-panel-text>
    </v-expansion-panel>

    <v-expansion-panel value="appearance" title="Appearance">
      <v-expansion-panel-text>
        <SettingRow label="Primary colour"><ColorField v-model="ap.primaryColor" /></SettingRow>
        <SettingRow label="Font family"><v-combobox v-bind="field" v-model="ap.fontFamily" :items="fonts" /></SettingRow>
        <SettingRow label="Label position"><v-select v-bind="field" v-model="ap.labelPosition" :items="['top', 'left']" /></SettingRow>
        <SettingRow label="Density"><v-select v-bind="field" v-model="ap.density" :items="['default', 'comfortable', 'compact']" /></SettingRow>
        <SettingRow label="Page navigation"><v-select v-bind="field" v-model="ap.pageNavigation" :items="['steps', 'tabs', 'none']" /></SettingRow>
        <SettingRow label="Max width (px)" hint="Empty = full width">
          <v-text-field v-bind="field" type="number" :model-value="ap.maxWidth" @update:model-value="ap.maxWidth = toNumber($event)" />
        </SettingRow>
      </v-expansion-panel-text>
    </v-expansion-panel>

    <v-expansion-panel value="locales" title="Languages">
      <v-expansion-panel-text>
        <SettingRow label="Languages" hint="Locale codes, e.g. en, de, hi. Edit texts in the Translations dialog.">
          <v-combobox v-bind="field" v-model="s.locales" multiple chips closable-chips />
        </SettingRow>
        <SettingRow label="Default language"><v-select v-bind="field" v-model="s.defaultLocale" :items="s.locales" /></SettingRow>
      </v-expansion-panel-text>
    </v-expansion-panel>
  </v-expansion-panels>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useBuilder } from '../store'
import ColorField from '../../fields/ColorField.vue'
import SettingRow from './SettingRow.vue'
import { field, toNumber } from './fieldProps'

const props = defineProps<{ embedBaseUrl?: string }>()
const store = useBuilder()
const schema = computed(() => store.schema.value)
const s = computed(() => store.schema.value.settings)
const ap = computed(() => s.value.appearance)
const primary = computed(() => ap.value.primaryColor)
const workflows = computed(() => store.workflows.value)
const open = ref(['general'])
const fonts = ['Inter, system-ui, sans-serif', 'Roboto, sans-serif', 'Poppins, sans-serif', 'Georgia, serif', 'system-ui, sans-serif']

watch(
  () => s.value.locales,
  (l) => {
    if (!l.length) s.value.locales = ['en']
    else if (!l.includes(s.value.defaultLocale)) s.value.defaultLocale = l[0]
  }
)

const embedSnippet = computed(() => {
  const base = (props.embedBaseUrl || 'https://your-app.example.com/forms').replace(/\/$/, '')
  return `<iframe src="${base}/${schema.value.id}" style="width:100%;min-height:600px;border:0" loading="lazy"></iframe>`
})
</script>
