<template>
  <div>
    <div class="tw:flex tw:items-center tw:gap-2 tw:mb-2">
      <span class="tw:text-xs tw:font-semibold vfb-muted">{{ title }}</span>
      <div v-if="group.rules.length > 1" class="vfb-segment tw:ml-auto">
        <button type="button" :class="{ 'is-active': group.logic === 'and' }" @click="group.logic = 'and'">ALL</button>
        <button type="button" :class="{ 'is-active': group.logic === 'or' }" @click="group.logic = 'or'">ANY</button>
      </div>
    </div>
    <div v-for="(rule, i) in group.rules" :key="i" class="vfb-inset tw:p-2.5 tw:mb-2.5">
      <div class="tw:flex tw:gap-1.5 tw:items-start">
        <v-autocomplete v-bind="field" v-model="rule.field" :items="fieldItems" placeholder="Field" class="tw:flex-1" no-data-text="No fields" />
        <button type="button" class="vfb-btn is-sm is-icon is-danger" aria-label="Remove condition" @click="remove(i)"><v-icon icon="mdi-close" size="14" /></button>
      </div>
      <div class="tw:flex tw:gap-1.5 tw:mt-1.5">
        <v-select v-bind="field" v-model="rule.operator" :items="operatorItems" class="tw:flex-1" />
        <template v-if="!valuelessOperators.includes(rule.operator)">
          <v-select
            v-if="optionsFor(rule.field).length && rule.operator !== 'in'"
            v-bind="field"
            v-model="rule.value"
            :items="optionsFor(rule.field)"
            item-title="label"
            item-value="value"
            placeholder="Value"
            class="tw:flex-1"
          />
          <v-text-field v-else v-bind="field" v-model="rule.value" placeholder="Value" class="tw:flex-1" />
        </template>
      </div>
    </div>
    <button type="button" class="vfb-btn is-sm" @click="add"><v-icon icon="mdi-plus" size="14" /> Add condition</button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { ConditionGroup, OptionItem } from '../../../types'
import { operatorLabels, valuelessOperators } from '../../../core/conditions'
import { useBuilder } from '../store'
import { field } from './fieldProps'

const props = defineProps<{ group: ConditionGroup; title: string; excludeId?: string }>()
const store = useBuilder()

const fieldItems = computed(() => store.fieldRefs.value.filter((f) => f.element.id !== props.excludeId).map((f) => ({ title: f.title, value: f.value })))
const operatorItems = Object.entries(operatorLabels).map(([value, title]) => ({ value, title }))

function optionsFor(path: string): OptionItem[] {
  const el = store.fieldRefs.value.find((f) => f.value === path)?.element
  if (!el) return []
  if (el.type === 'checkbox' || el.type === 'switch')
    return [
      { label: 'Checked / On', value: true },
      { label: 'Unchecked / Off', value: false }
    ]
  if (el.options?.mode === 'static') return el.options.items
  if (el.options?.mode === 'library') return store.library.value.find((l) => l.id === el.options?.libraryId)?.options || []
  return []
}

function add() {
  props.group.rules.push({ field: '', operator: 'equals', value: '' })
}
function remove(i: number) {
  props.group.rules.splice(i, 1)
}
</script>
