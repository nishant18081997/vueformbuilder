<template>
  <!-- Static elements -->
  <component
    :is="`h${element.props?.level || 2}`"
    v-if="element.type === 'heading'"
    class="tw:font-bold tw:m-0"
    :class="headingSize"
    :style="{ textAlign: element.props?.align || 'left', color: ap.textColor || ap.labelColor || undefined, fontSize: ap.fontSize ? `${ap.fontSize}px` : undefined }"
  >
    {{ label }}
  </component>
  <p
    v-else-if="element.type === 'paragraph'"
    class="tw:m-0 tw:leading-relaxed tw:whitespace-pre-line"
    :style="{ color: ap.textColor || 'var(--vfb-muted)', fontSize: ap.fontSize ? `${ap.fontSize}px` : undefined }"
  >
    {{ t(`${element.id}.text`, element.props?.text || '') }}
  </p>
  <div v-else-if="element.type === 'divider'" class="tw:py-2"><div class="vfb-inset" style="height: 4px; border-radius: 4px" /></div>
  <input v-else-if="element.type === 'hidden'" type="hidden" :name="element.name" :value="modelValue ?? ''" />

  <!-- Input fields -->
  <div
    v-else
    class="vfb-field"
    :class="[{ 'is-left': labelPosition === 'left', 'is-disabled': disabled }, ap.cssClass]"
    :style="fieldStyle"
  >
    <label v-if="!ap.hideLabel && element.type !== 'checkbox'" class="vfb-label" :for="inputId">
      {{ label }}<span v-if="element.validation?.required" class="vfb-required">*</span>
    </label>
    <div>
      <v-textarea
        v-if="element.type === 'textarea'"
        v-bind="common"
        :rows="element.props?.rows || 3"
        :auto-grow="!!element.props?.autoGrow"
        :counter="element.props?.counter ? element.validation?.maxLength || true : undefined"
        @update:model-value="update"
      />
      <v-text-field
        v-else-if="textTypes.includes(element.type)"
        v-bind="common"
        :type="htmlType"
        :prefix="element.props?.prefix"
        :suffix="element.props?.suffix"
        :clearable="!!element.props?.clearable"
        :step="element.props?.step"
        :min="element.type === 'date' ? element.props?.minDate : undefined"
        :max="element.type === 'date' ? element.props?.maxDate : undefined"
        :prepend-inner-icon="innerIcon"
        @update:model-value="onText"
      />
      <v-select
        v-else-if="element.type === 'select' || element.type === 'multiselect'"
        v-bind="common"
        :items="items"
        item-title="label"
        item-value="value"
        :multiple="element.type === 'multiselect'"
        :chips="element.type === 'multiselect' && element.props?.chips !== false"
        :closable-chips="element.type === 'multiselect'"
        :clearable="!!element.props?.clearable"
        :loading="loading"
        :no-data-text="loading ? 'Loading…' : 'No options'"
        @update:model-value="update"
      />
      <v-autocomplete
        v-else-if="element.type === 'autocomplete'"
        v-bind="common"
        :items="items"
        item-title="label"
        item-value="value"
        :multiple="!!element.props?.multiple"
        :chips="!!element.props?.multiple"
        :loading="loading"
        clearable
        @update:model-value="update"
      />
      <v-radio-group
        v-else-if="element.type === 'radio'"
        :model-value="modelValue"
        :inline="!!element.props?.inline"
        :disabled="disabled"
        :readonly="readonly"
        :density="density"
        hide-details
        :color="primary"
        @update:model-value="update"
      >
        <v-radio v-for="o in items" :key="String(o.value)" :label="o.label" :value="o.value" />
      </v-radio-group>
      <v-checkbox
        v-else-if="element.type === 'checkbox'"
        :model-value="!!modelValue"
        :disabled="disabled"
        :readonly="readonly"
        :density="density"
        :color="primary"
        hide-details
        @update:model-value="update"
      >
        <template #label>
          <span :style="{ color: ap.labelColor || undefined }">{{ label }}<span v-if="element.validation?.required" class="vfb-required">*</span></span>
        </template>
      </v-checkbox>
      <div v-else-if="element.type === 'checkboxgroup'" :class="element.props?.inline ? 'tw:flex tw:flex-wrap tw:gap-x-4' : ''">
        <v-checkbox
          v-for="o in items"
          :key="String(o.value)"
          :model-value="Array.isArray(modelValue) ? modelValue : []"
          :value="o.value"
          :label="o.label"
          :disabled="disabled"
          :readonly="readonly"
          :color="primary"
          density="compact"
          hide-details
          multiple
          @update:model-value="update"
        />
      </div>
      <v-switch
        v-else-if="element.type === 'switch'"
        :model-value="!!modelValue"
        :disabled="disabled"
        :readonly="readonly"
        :color="primary"
        inset
        hide-details
        :density="density"
        @update:model-value="update"
      />
      <FileField
        v-else-if="element.type === 'file'"
        :model-value="modelValue as any"
        :accept="element.props?.accept"
        :multiple="!!element.props?.multiple"
        :max-size-kb="element.props?.maxSizeKb"
        :disabled="disabled || readonly"
        :placeholder="placeholder"
        :density="density"
        @update:model-value="update"
      />
      <SignaturePad
        v-else-if="element.type === 'signature'"
        :model-value="modelValue as any"
        :height="Number(element.props?.height) || 180"
        :pen-color="element.props?.penColor"
        :placeholder="placeholder"
        :disabled="disabled || readonly"
        @update:model-value="update"
      />
      <div v-else-if="element.type === 'rating'" class="vfb-inset tw:inline-flex tw:px-3 tw:py-1">
        <v-rating
          :model-value="Number(modelValue) || 0"
          :length="Number(element.props?.length) || 5"
          :half-increments="!!element.props?.halfIncrements"
          :color="element.props?.color || '#f59e0b'"
          :readonly="disabled || readonly"
          hover
          clearable
          density="comfortable"
          @update:model-value="update"
        />
      </div>
      <v-slider
        v-else-if="element.type === 'slider'"
        :model-value="Number(modelValue ?? element.props?.minValue ?? 0)"
        :min="Number(element.props?.minValue ?? 0)"
        :max="Number(element.props?.maxValue ?? 100)"
        :step="Number(element.props?.step) || 1"
        :thumb-label="element.props?.thumbLabel ? 'always' : false"
        :disabled="disabled"
        :readonly="readonly"
        :color="primary"
        hide-details
        class="tw:pt-6"
        @update:model-value="update"
      />
      <ColorField
        v-else-if="element.type === 'color'"
        :model-value="modelValue as any"
        :disabled="disabled || readonly"
        :placeholder="placeholder"
        :density="density"
        @update:model-value="update"
      />
      <div v-if="help" class="vfb-help">{{ help }}</div>
      <div v-if="error" class="vfb-error" role="alert">{{ error }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick } from 'vue'
import type { FormElement, OptionItem } from '../../types'
import { applyMask } from '../../core/mask'
import SignaturePad from '../fields/SignaturePad.vue'
import FileField from '../fields/FileField.vue'
import ColorField from '../fields/ColorField.vue'

const props = withDefaults(
  defineProps<{
    element: FormElement
    modelValue?: unknown
    items?: OptionItem[]
    error?: string | null
    disabled?: boolean
    readonly?: boolean
    loading?: boolean
    labelPosition?: 'top' | 'left'
    density?: 'default' | 'comfortable' | 'compact'
    primary?: string
    t?: (key: string, fallback: string) => string
    /** Disambiguates DOM ids when the same element renders several times (repeater rows). */
    instanceKey?: string
  }>(),
  { items: () => [], labelPosition: 'top', density: 'comfortable', t: (_k: string, f: string) => f }
)
const emit = defineEmits<{ 'update:modelValue': [value: unknown]; blur: [] }>()

const textTypes = ['text', 'number', 'email', 'phone', 'url', 'password', 'date', 'time', 'datetime']
const ap = computed(() => props.element.appearance || {})
const inputId = computed(() => `vfb-${props.element.id}${props.instanceKey ? `-${props.instanceKey}` : ''}`)
const label = computed(() => props.t(`${props.element.id}.label`, props.element.label))
const placeholder = computed(() => props.t(`${props.element.id}.placeholder`, props.element.placeholder || ''))
const help = computed(() => props.t(`${props.element.id}.help`, props.element.help || ''))

const htmlType = computed(
  () =>
    ({ number: 'number', email: 'email', phone: 'tel', url: 'url', password: 'password', date: 'date', time: 'time', datetime: 'datetime-local' } as Record<string, string>)[
      props.element.type
    ] || 'text'
)
const innerIcon = computed(
  () => ({ email: 'mdi-email-outline', phone: 'mdi-phone-outline', url: 'mdi-link-variant' } as Record<string, string>)[props.element.type]
)

const headingSize = computed(
  () => (({ 1: 'tw:text-3xl', 2: 'tw:text-2xl', 3: 'tw:text-xl', 4: 'tw:text-lg' } as Record<number, string>)[Number(props.element.props?.level) || 2])
)

const fieldStyle = computed(() => ({
  '--vfb-label-color': ap.value.labelColor || undefined,
  color: ap.value.textColor || undefined,
  fontSize: ap.value.fontSize ? `${ap.value.fontSize}px` : undefined,
  background: ap.value.backgroundColor || undefined,
  padding: ap.value.backgroundColor ? '12px' : undefined,
  borderRadius: ap.value.backgroundColor ? 'var(--vfb-radius-sm)' : undefined
}))

const common = computed(() => ({
  id: inputId.value,
  modelValue: props.modelValue as any,
  placeholder: placeholder.value,
  disabled: props.disabled,
  readonly: props.readonly || props.element.readonly,
  errorMessages: [] as string[],
  error: !!props.error,
  variant: 'solo' as const,
  flat: true,
  density: props.density,
  hideDetails: true,
  color: props.primary,
  onBlur: () => emit('blur')
}))

function update(v: unknown) {
  emit('update:modelValue', v)
}

function onText(v: string | null) {
  if (props.element.type === 'number') {
    emit('update:modelValue', v === '' || v === null ? null : Number(v))
    return
  }
  const mask = props.element.validation?.mask
  if (!mask) return emit('update:modelValue', v)
  const masked = applyMask(v, mask)
  emit('update:modelValue', masked)
  // When masking rejects a keystroke the prop doesn't change, so sync the DOM input manually.
  nextTick(() => {
    const input = document.getElementById(inputId.value) as HTMLInputElement | null
    if (input && input.value !== masked) input.value = masked
  })
}
</script>
