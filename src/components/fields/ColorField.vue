<template>
  <v-menu :close-on-content-click="false" :disabled="disabled" location="bottom start">
    <template #activator="{ props: act }">
      <v-text-field
        v-bind="act"
        :model-value="modelValue || ''"
        :placeholder="placeholder || '#000000'"
        :disabled="disabled"
        :error-messages="errorMessages"
        :density="density"
        variant="solo"
        flat
        readonly
        hide-details="auto"
      >
        <template #prepend-inner>
          <span class="tw:inline-block tw:w-5 tw:h-5 tw:rounded-md" :style="{ background: modelValue || 'transparent', boxShadow: 'var(--vfb-raise-sm)' }" />
        </template>
      </v-text-field>
    </template>
    <v-color-picker :model-value="modelValue || '#6366F1'" mode="hex" :modes="['hex', 'rgb']" @update:model-value="emit('update:modelValue', $event)" />
  </v-menu>
</template>

<script setup lang="ts">
defineProps<{
  modelValue?: string | null
  disabled?: boolean
  placeholder?: string
  errorMessages?: string[]
  density?: 'default' | 'comfortable' | 'compact'
}>()
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
</script>
