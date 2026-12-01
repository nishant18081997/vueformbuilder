<template>
  <draggable :list="list" group="vfb-tree" item-key="id" handle=".vfb-drag-handle" :animation="150" class="tw:min-h-1" @end="store.commit()">
    <template #item="{ element: el }">
      <div>
        <div
          class="vfb-tree-node"
          :class="{ 'is-selected': store.selectedId.value === el.id }"
          :style="{ paddingLeft: `${depth * 14 + 8}px` }"
          @click="store.select(el.id)"
        >
          <v-icon icon="mdi-drag-vertical" size="16" class="vfb-drag-handle vfb-muted" />
          <v-icon :icon="getDefinition(el.type).icon" size="16" />
          <span class="tw:truncate">{{ el.label || el.name }}</span>
          <v-icon v-if="el.conditions?.visible?.rules?.length" icon="mdi-eye-settings-outline" size="14" class="vfb-muted" title="Has conditions" />
          <span v-if="getDefinition(el.type).hasValue" class="vfb-muted tw:ml-auto tw:text-[10px] tw:truncate tw:max-w-[40%]">{{ el.name }}</span>
        </div>
        <TreeList v-if="el.children" :list="el.children" :depth="depth + 1" />
      </div>
    </template>
  </draggable>
</template>

<script setup lang="ts">
import draggable from 'vuedraggable'
import type { FormElement } from '../../types'
import { getDefinition } from '../../core/registry'
import { useBuilder } from './store'

defineOptions({ name: 'TreeList' })
defineProps<{ list: FormElement[]; depth: number }>()
const store = useBuilder()
</script>
