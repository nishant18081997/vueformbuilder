<template>
  <div class="tw:pb-4">
    <div class="tw:flex tw:items-center tw:gap-2 tw:px-1 tw:mb-3">
      <div class="vfb-neu-sm tw:w-9 tw:h-9 tw:grid tw:place-items-center"><v-icon :icon="def.icon" size="18" class="vfb-primary-text" /></div>
      <div class="tw:min-w-0">
        <div class="tw:font-bold tw:truncate">{{ el.label || def.title }}</div>
        <div class="vfb-muted tw:text-xs">{{ def.title }}</div>
      </div>
    </div>

    <v-expansion-panels v-model="open" multiple variant="accordion" class="vfb-settings-panels">
      <!-- General -->
      <v-expansion-panel value="general" title="General">
        <v-expansion-panel-text>
          <SettingRow :label="el.type === 'heading' ? 'Text' : 'Label'"><v-text-field v-bind="field" v-model="el.label" /></SettingRow>
          <SettingRow v-if="def.hasValue" label="Field name (data key)" hint="Key used in submitted data and in conditions. Letters, digits and _ only.">
            <v-text-field v-bind="field" :model-value="el.name" @update:model-value="el.name = sanitize($event)" />
          </SettingRow>
          <SettingRow v-if="hasPlaceholder" label="Placeholder"><v-text-field v-bind="field" v-model="el.placeholder" /></SettingRow>
          <SettingRow v-if="el.type !== 'divider' && el.type !== 'heading' && el.type !== 'paragraph'" label="Help text">
            <v-textarea v-bind="field" v-model="el.help" rows="2" auto-grow />
          </SettingRow>
          <SettingRow v-if="def.hasValue && !def.isContainer && !noDefault.includes(el.type)" label="Default value">
            <v-switch v-if="el.type === 'checkbox' || el.type === 'switch'" v-model="el.defaultValue" inset hide-details density="compact" :color="primary" />
            <v-select
              v-else-if="def.hasOptions && el.options?.mode !== 'api'"
              v-bind="field"
              v-model="el.defaultValue"
              :items="staticItems"
              item-title="label"
              item-value="value"
              :multiple="isMulti"
              clearable
            />
            <v-text-field v-else-if="def.numeric" v-bind="field" type="number" :model-value="el.defaultValue as any" @update:model-value="el.defaultValue = toNumber($event)" />
            <v-text-field v-else v-bind="field" v-model="el.defaultValue as any" :type="dateType" />
          </SettingRow>
          <SettingRow label="Width (columns of 12)">
            <v-slider v-model="el.columns" :min="1" :max="12" :step="1" thumb-label hide-details :color="primary" show-ticks="always" />
          </SettingRow>
          <v-switch v-if="def.hasValue && !def.isContainer" v-model="el.readonly" label="Read only" inset hide-details density="compact" :color="primary" />
        </v-expansion-panel-text>
      </v-expansion-panel>

      <!-- Options -->
      <v-expansion-panel v-if="def.hasOptions && el.options" value="options" title="Options">
        <v-expansion-panel-text>
          <OptionsEditor :options="el.options" @save-to-library="optionsDialog = true" />
        </v-expansion-panel-text>
      </v-expansion-panel>

      <!-- Validation -->
      <v-expansion-panel v-if="def.hasValue && el.type !== 'hidden' && el.type !== 'subform'" value="validation" title="Validation">
        <v-expansion-panel-text>
          <v-switch v-model="v.required" label="Required" inset hide-details density="compact" :color="primary" />
          <SettingRow v-if="v.required" label="Required message"><v-text-field v-bind="field" v-model="v.requiredMessage" :placeholder="`${el.label} is required`" /></SettingRow>
          <template v-if="def.textual">
            <div class="tw:grid tw:grid-cols-2 tw:gap-2">
              <SettingRow label="Min length"><v-text-field v-bind="field" type="number" :model-value="v.minLength" @update:model-value="v.minLength = toNumber($event)" /></SettingRow>
              <SettingRow label="Max length"><v-text-field v-bind="field" type="number" :model-value="v.maxLength" @update:model-value="v.maxLength = toNumber($event)" /></SettingRow>
            </div>
            <SettingRow label="Pattern (RegExp)" hint="JavaScript regular expression, e.g. ^[A-Z]{3}\d{4}$">
              <v-text-field v-bind="field" v-model="v.pattern" placeholder="^[A-Z].*$" />
            </SettingRow>
            <SettingRow v-if="v.pattern" label="Pattern error message"><v-text-field v-bind="field" v-model="v.patternMessage" placeholder="Invalid format" /></SettingRow>
            <SettingRow label="Input mask" hint="# = digit, A = letter, * = letter or digit, \ escapes. e.g. (###) ###-#### or AA-####">
              <v-combobox v-bind="field" v-model="v.mask" :items="maskPresets" clearable placeholder="(###) ###-####" />
            </SettingRow>
          </template>
          <div v-if="def.numeric || isMulti || el.type === 'repeater'" class="tw:grid tw:grid-cols-2 tw:gap-2">
            <SettingRow :label="def.numeric ? 'Min value' : 'Min selected'"><v-text-field v-bind="field" type="number" :model-value="v.min" @update:model-value="v.min = toNumber($event)" /></SettingRow>
            <SettingRow :label="def.numeric ? 'Max value' : 'Max selected'"><v-text-field v-bind="field" type="number" :model-value="v.max" @update:model-value="v.max = toNumber($event)" /></SettingRow>
          </div>
          <SettingRow label="Custom validation script" hint="Function body with (value, data). Return true when valid, or an error message string.">
            <textarea v-model="v.custom" class="vfb-code-input" rows="4" :placeholder="customPlaceholder" spellcheck="false" />
          </SettingRow>
        </v-expansion-panel-text>
      </v-expansion-panel>

      <!-- Conditions -->
      <v-expansion-panel value="logic" title="Conditional logic">
        <v-expansion-panel-text>
          <ConditionEditor :group="conditions.visible!" title="Show this element when" :exclude-id="el.id" />
          <div v-if="def.hasValue || def.isContainer" class="tw:mt-5">
            <ConditionEditor :group="conditions.enabled!" title="Enable this element when" :exclude-id="el.id" />
          </div>
        </v-expansion-panel-text>
      </v-expansion-panel>

      <!-- Type props -->
      <v-expansion-panel v-if="def.props?.length" value="props" :title="`${def.title} properties`">
        <v-expansion-panel-text>
          <template v-for="p in def.props" :key="p.key">
            <v-switch v-if="p.type === 'boolean'" v-model="el.props![p.key]" :label="p.label" inset hide-details density="compact" :color="primary" />
            <SettingRow v-else :label="p.label" :hint="p.hint">
              <v-select v-if="p.type === 'select'" v-bind="field" v-model="el.props![p.key]" :items="p.items" />
              <v-textarea v-else-if="p.type === 'textarea'" v-bind="field" v-model="el.props![p.key]" rows="3" auto-grow />
              <v-text-field v-else-if="p.type === 'number'" v-bind="field" type="number" :model-value="el.props![p.key]" @update:model-value="el.props![p.key] = toNumber($event)" />
              <v-text-field v-else v-bind="field" v-model="el.props![p.key]" />
            </SettingRow>
          </template>
        </v-expansion-panel-text>
      </v-expansion-panel>

      <!-- Appearance -->
      <v-expansion-panel value="appearance" title="Appearance">
        <v-expansion-panel-text>
          <div class="tw:grid tw:grid-cols-2 tw:gap-2">
            <SettingRow label="Label colour"><ColorField :model-value="ap.labelColor" @update:model-value="ap.labelColor = $event" /></SettingRow>
            <SettingRow label="Text colour"><ColorField :model-value="ap.textColor" @update:model-value="ap.textColor = $event" /></SettingRow>
            <SettingRow label="Background"><ColorField :model-value="ap.backgroundColor" @update:model-value="ap.backgroundColor = $event" /></SettingRow>
            <SettingRow label="Font size (px)"><v-text-field v-bind="field" type="number" :model-value="ap.fontSize" @update:model-value="ap.fontSize = toNumber($event)" /></SettingRow>
          </div>
          <SettingRow label="CSS class"><v-text-field v-bind="field" v-model="ap.cssClass" /></SettingRow>
          <v-switch v-model="ap.hideLabel" label="Hide label" inset hide-details density="compact" :color="primary" />
          <button type="button" class="vfb-btn is-sm tw:mt-2" @click="el.appearance = {}"><v-icon icon="mdi-format-color-marker-cancel" size="14" /> Reset appearance</button>
        </v-expansion-panel-text>
      </v-expansion-panel>
    </v-expansion-panels>

    <div class="tw:grid tw:grid-cols-3 tw:gap-2 tw:mt-4">
      <button type="button" class="vfb-btn is-sm" @click="store.duplicateElement(el.id)"><v-icon icon="mdi-content-copy" size="14" /> Copy</button>
      <button type="button" class="vfb-btn is-sm" @click="libraryDialog = true"><v-icon icon="mdi-bookshelf" size="14" /> Library</button>
      <button type="button" class="vfb-btn is-sm is-danger" @click="store.removeElement(el.id)"><v-icon icon="mdi-trash-can-outline" size="14" /> Delete</button>
    </div>

    <PromptDialog v-model="libraryDialog" title="Save to Library" :initial="el.label" placeholder="Library item name" @confirm="store.saveToLibrary(el.id, $event)" />
    <PromptDialog v-model="optionsDialog" title="Save option list to Library" :initial="`${el.label} options`" placeholder="List name" @confirm="saveOptions" />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { FormElement } from '../../../types'
import { getDefinition } from '../../../core/registry'
import { useBuilder } from '../store'
import ColorField from '../../fields/ColorField.vue'
import PromptDialog from '../dialogs/PromptDialog.vue'
import SettingRow from './SettingRow.vue'
import ConditionEditor from './ConditionEditor.vue'
import OptionsEditor from './OptionsEditor.vue'
import { field, toNumber } from './fieldProps'

const props = defineProps<{ element: FormElement }>()
const store = useBuilder()
const el = computed(() => props.element)
const def = computed(() => getDefinition(el.value.type))
const primary = computed(() => store.schema.value.settings.appearance.primaryColor)

// Make sure nested settings objects exist so v-model can bind directly (also after undo/redo swaps objects).
watch(
  el,
  (e) => {
    e.validation ||= {}
    e.appearance ||= {}
    e.props ||= {}
    e.conditions ||= {}
    e.conditions.visible ||= { logic: 'and', rules: [] }
    e.conditions.enabled ||= { logic: 'and', rules: [] }
  },
  { immediate: true }
)

const v = computed(() => el.value.validation!)
const ap = computed(() => el.value.appearance || (el.value.appearance = {}))
const conditions = computed(() => el.value.conditions!)

const open = ref(['general'])
const libraryDialog = ref(false)
const optionsDialog = ref(false)

const noDefault = ['file', 'signature', 'color']
const hasPlaceholder = computed(() => ['text', 'textarea', 'number', 'email', 'phone', 'url', 'password', 'select', 'multiselect', 'autocomplete', 'file', 'signature'].includes(el.value.type))
const isMulti = computed(() => ['multiselect', 'checkboxgroup'].includes(el.value.type) || (el.value.type === 'autocomplete' && !!el.value.props?.multiple))
const dateType = computed(() => ({ date: 'date', time: 'time', datetime: 'datetime-local' } as Record<string, string>)[el.value.type] || 'text')
const staticItems = computed(() =>
  el.value.options?.mode === 'library'
    ? store.library.value.find((l) => l.id === el.value.options?.libraryId)?.options || []
    : el.value.options?.items || []
)
const maskPresets = ['(###) ###-####', '+## ##### #####', '####-####-####-####', '##/##/####', 'AA-####', '*****-*****']
const customPlaceholder = "// return true or an error message\nif (value && value.length < 3) return 'Too short'\nreturn true"

function sanitize(name: string) {
  return name.replace(/\s+/g, '_').replace(/[^a-zA-Z0-9_]/g, '')
}

function saveOptions(name: string) {
  const item = store.saveOptionsToLibrary(el.value.id, name)
  if (item && el.value.options) {
    el.value.options.mode = 'library'
    el.value.options.libraryId = item.id
  }
}
</script>
