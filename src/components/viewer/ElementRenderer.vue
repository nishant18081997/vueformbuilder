<template>
  <div v-if="visible" class="vfb-col" :style="{ '--vfb-span': element.columns || 12 }">
    <!-- Group: children share the parent data object -->
    <fieldset
      v-if="element.type === 'group'"
      class="tw:m-0 tw:min-w-0"
      :class="element.props?.bordered ? 'vfb-neu-sm tw:p-5' : 'tw:p-0 tw:border-0'"
      :disabled="!enabled"
    >
      <legend v-if="element.label && !element.appearance?.hideLabel" class="tw:font-bold tw:text-base tw:mb-3 tw:float-left tw:w-full" :style="{ color: element.appearance?.labelColor }">
        {{ t(`${element.id}.label`, element.label) }}
      </legend>
      <div v-if="element.help" class="vfb-help tw:mb-3 tw:clear-both">{{ t(`${element.id}.help`, element.help) }}</div>
      <div class="vfb-grid tw:clear-both">
        <ElementRenderer v-for="child in element.children" :key="child.id" :element="child" :model="model" :prefix="prefix" :scope="scope" :disabled="!enabled" />
      </div>
    </fieldset>

    <!-- Subform: nested object -->
    <div v-else-if="element.type === 'subform'" class="vfb-neu-sm tw:p-5">
      <div v-if="!element.appearance?.hideLabel" class="tw:font-bold tw:text-base tw:mb-1" :style="{ color: element.appearance?.labelColor }">
        {{ t(`${element.id}.label`, element.label) }}
      </div>
      <div v-if="element.help" class="vfb-help tw:mb-3">{{ t(`${element.id}.help`, element.help) }}</div>
      <div class="vfb-grid tw:mt-3">
        <ElementRenderer
          v-for="child in element.children"
          :key="child.id"
          :element="child"
          :model="subModel"
          :prefix="`${prefix}${element.name}.`"
          :scope="subModel"
          :disabled="!enabled"
        />
      </div>
    </div>

    <!-- Repeater: array of rows rendered as a table -->
    <div v-else-if="element.type === 'repeater'" class="vfb-neu-sm tw:p-5">
      <div class="tw:flex tw:items-center tw:justify-between tw:gap-3 tw:mb-1">
        <div v-if="!element.appearance?.hideLabel" class="tw:font-bold tw:text-base" :style="{ color: element.appearance?.labelColor }">
          {{ t(`${element.id}.label`, element.label) }}<span v-if="element.validation?.required" class="vfb-required">*</span>
        </div>
        <span class="vfb-muted tw:text-xs">{{ rows.length }} / {{ maxRows || '∞' }}</span>
      </div>
      <div v-if="element.help" class="vfb-help">{{ t(`${element.id}.help`, element.help) }}</div>
      <div class="vfb-scroll tw:mt-2">
        <table class="vfb-table">
          <thead>
            <tr>
              <th style="width: 36px">#</th>
              <th v-for="child in valueChildren" :key="child.id" :style="{ minWidth: '160px' }">
                {{ t(`${child.id}.label`, child.label) }}<span v-if="child.validation?.required" class="vfb-required">*</span>
              </th>
              <th style="width: 48px" />
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, i) in rows" :key="i">
              <td class="vfb-muted tw:text-sm tw:pt-3">{{ i + 1 }}</td>
              <td v-for="child in valueChildren" :key="child.id">
                <RowCell :element="child" :row="row" :prefix="`${prefix}${element.name}.${i}.`" :instance-key="`${element.name}-${i}`" :disabled="!enabled" />
              </td>
              <td>
                <button
                  type="button"
                  class="vfb-btn is-sm is-icon is-danger tw:mt-1"
                  :disabled="!enabled || ctx.readonly.value || rows.length <= minRows"
                  :aria-label="`Remove row ${i + 1}`"
                  @click="removeRow(i)"
                >
                  <v-icon icon="mdi-trash-can-outline" size="16" />
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <button type="button" class="vfb-btn is-sm tw:mt-2" :disabled="!enabled || ctx.readonly.value || (maxRows > 0 && rows.length >= maxRows)" @click="addRow">
        <v-icon icon="mdi-plus" size="16" /> {{ element.props?.addLabel || 'Add row' }}
      </button>
      <div v-if="error" class="vfb-error">{{ error }}</div>
    </div>

    <!-- Leaf -->
    <FieldControl
      v-else
      :element="element"
      :model-value="model[element.name]"
      :items="options.items.value"
      :loading="options.loading.value"
      :error="error || (options.error.value ? `Could not load options: ${options.error.value}` : null)"
      :disabled="!enabled"
      :readonly="ctx.readonly.value"
      :label-position="ctx.appearance.value.labelPosition"
      :density="ctx.appearance.value.density"
      :primary="ctx.appearance.value.primaryColor"
      :t="t"
      :instance-key="instanceKey"
      @update:model-value="setValue"
      @blur="ctx.touch(path)"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, defineComponent, h, inject, watch } from 'vue'
import type { FormElement } from '../../types'
import { createResolver, evaluateConditions } from '../../core/conditions'
import { buildInitialData, emptyValue } from '../../core/schema'
import { getDefinition } from '../../core/registry'
import { useOptions } from '../../composables/useOptions'
import FieldControl from './FieldControl.vue'
import { viewerKey } from './context'

defineOptions({ name: 'ElementRenderer' })

const props = defineProps<{
  element: FormElement
  model: Record<string, any>
  prefix: string
  scope?: Record<string, any>
  disabled?: boolean
  instanceKey?: string
}>()

const ctx = inject(viewerKey)!
const t = (k: string, f: string) => ctx.t.value(k, f)
const resolver = computed(() => createResolver(ctx.root, props.scope))
const path = computed(() => `${props.prefix}${props.element.name}`)
const visible = computed(() => evaluateConditions(props.element.conditions?.visible, resolver.value))
const enabled = computed(() => !props.disabled && evaluateConditions(props.element.conditions?.enabled, resolver.value))
const error = computed(() => (ctx.isErrorVisible(path.value) ? ctx.errors.value[path.value] : null))

const options = useOptions(
  () => props.element,
  () => resolver.value,
  ctx.library,
  ctx.fetcher,
  () => t
)

// Dependent dropdowns: drop values that no longer exist after API options reload.
watch([options.items, options.loading], () => {
  const el = props.element
  if (el.options?.mode !== 'api' || options.loading.value) return
  const current = props.model[el.name]
  const allowed = new Set(options.items.value.map((o) => String(o.value)))
  if (Array.isArray(current)) {
    const next = current.filter((v) => allowed.has(String(v)))
    if (next.length !== current.length) props.model[el.name] = next
  } else if (current !== null && current !== undefined && current !== '' && !allowed.has(String(current))) {
    props.model[el.name] = emptyValue(el)
  }
})

function setValue(v: unknown) {
  props.model[props.element.name] = v
  ctx.touch(path.value)
}

/* ---- subform / repeater: make sure the nested container value exists ---- */
watch(
  () => props.model[props.element.name],
  (v) => {
    const el = props.element
    if (el.type === 'subform' && (!v || typeof v !== 'object' || Array.isArray(v))) props.model[el.name] = buildInitialData(el.children || [])
    if (el.type === 'repeater' && !Array.isArray(v)) props.model[el.name] = []
  },
  { immediate: true }
)
const subModel = computed<Record<string, any>>(() => props.model[props.element.name] || {})
const minRows = computed(() => Number(props.element.props?.minRows || 0))
const maxRows = computed(() => Number(props.element.props?.maxRows || 0))
const rows = computed<Record<string, any>[]>(() => (Array.isArray(props.model[props.element.name]) ? props.model[props.element.name] : []))
const valueChildren = computed(() => (props.element.children || []).filter((c) => getDefinition(c.type).hasValue && !getDefinition(c.type).isContainer))

function addRow() {
  rows.value.push(buildInitialData(props.element.children || []))
  ctx.touch(path.value)
}
function removeRow(i: number) {
  rows.value.splice(i, 1)
  ctx.touch(path.value)
}

/** A single repeater cell: field without its own label. */
const RowCell = defineComponent({
  props: { element: { type: Object as () => FormElement, required: true }, row: { type: Object, required: true }, prefix: String, instanceKey: String, disabled: Boolean },
  setup(p) {
    const cellResolver = computed(() => createResolver(ctx.root, p.row as Record<string, any>))
    const opts = useOptions(
      () => p.element,
      () => cellResolver.value,
      ctx.library,
      ctx.fetcher,
      () => t
    )
    return () => {
      const el = { ...p.element, appearance: { ...(p.element.appearance || {}), hideLabel: true } }
      const cellPath = `${p.prefix}${p.element.name}`
      const show = evaluateConditions(p.element.conditions?.visible, cellResolver.value)
      if (!show) return h('span', { class: 'vfb-muted tw:text-xs' }, '—')
      return h(FieldControl, {
        element: el,
        modelValue: (p.row as any)[p.element.name],
        items: opts.items.value,
        loading: opts.loading.value,
        error: ctx.isErrorVisible(cellPath) ? ctx.errors.value[cellPath] : null,
        disabled: p.disabled || !evaluateConditions(p.element.conditions?.enabled, cellResolver.value),
        readonly: ctx.readonly.value,
        density: 'compact',
        primary: ctx.appearance.value.primaryColor,
        t,
        instanceKey: p.instanceKey,
        'onUpdate:modelValue': (v: unknown) => {
          ;(p.row as any)[p.element.name] = v
          ctx.touch(cellPath)
        },
        onBlur: () => ctx.touch(cellPath)
      })
    }
  }
})
</script>
