<template>
  <div class="tw:mb-3">
    <div class="tw:flex tw:items-center tw:gap-1 tw:text-xs tw:font-semibold tw:mb-1.5 vfb-muted">
      {{ label }}
      <v-tooltip v-if="hint" :text="hint" location="top" max-width="260">
        <template #activator="{ props: tp }"><v-icon v-bind="tp" icon="mdi-information-outline" size="13" /></template>
      </v-tooltip>
    </div>
    <slot />
  </div>
</template>

<script setup lang="ts">
defineProps<{ label: string; hint?: string }>()
</script>
