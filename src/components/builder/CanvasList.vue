<template>
  <draggable
    :list="list"
    group="vfb"
    item-key="id"
    tag="div"
    class="vfb-grid vfb-dropzone"
    :class="{ 'is-empty': !list.length }"
    :data-empty="emptyText"
    ghost-class="vfb-ghost"
    :animation="160"
    :swap-threshold="0.6"
    @add="onAdd"
    @end="store.commit()"
  >
    <template #item="{ element: el }">
      <div class="vfb-col" :style="{ '--vfb-span': el.columns || 12 }">
        <div
          class="vfb-canvas-item"
          :class="{ 'is-selected': store.selectedId.value === el.id, 'is-hidden-cond': !!el.conditions?.visible?.rules?.length }"
          @click.stop="store.select(el.id)"
        >
          <template v-if="store.selectedId.value === el.id">
            <span class="vfb-canvas-badge">{{ getDefinition(el.type).title }}<template v-if="getDefinition(el.type).hasValue"> · {{ el.name }}</template></span>
            <div class="vfb-canvas-toolbar">
              <button type="button" class="vfb-btn is-sm is-icon" title="Move up" @click.stop="store.moveElement(el.id, -1)"><v-icon icon="mdi-arrow-up" size="14" /></button>
              <button type="button" class="vfb-btn is-sm is-icon" title="Move down" @click.stop="store.moveElement(el.id, 1)"><v-icon icon="mdi-arrow-down" size="14" /></button>
              <button type="button" class="vfb-btn is-sm is-icon" title="Duplicate" @click.stop="store.duplicateElement(el.id)"><v-icon icon="mdi-content-copy" size="14" /></button>
              <button type="button" class="vfb-btn is-sm is-icon is-danger" title="Delete" @click.stop="store.removeElement(el.id)"><v-icon icon="mdi-trash-can-outline" size="14" /></button>
            </div>
          </template>
          <v-icon
            v-if="el.conditions?.visible?.rules?.length || el.conditions?.enabled?.rules?.length"
            icon="mdi-source-branch"
            size="14"
            class="tw:absolute tw:top-1.5 tw:right-2 vfb-muted"
            title="Conditional logic"
          />

          <!-- Containers -->
          <div v-if="getDefinition(el.type).isContainer" :class="el.type !== 'group' || el.props?.bordered ? 'vfb-neu-sm tw:p-4' : ''">
            <div class="tw:flex tw:items-center tw:gap-2 tw:mb-3">
              <v-icon :icon="getDefinition(el.type).icon" size="18" class="vfb-primary-text" />
              <span class="tw:font-bold">{{ el.label }}</span>
              <span class="vfb-muted tw:text-xs">
                {{ el.type === 'repeater' ? 'Repeating table — each child becomes a column' : el.type === 'subform' ? `Nested object “${el.name}”` : 'Group' }}
              </span>
            </div>
            <CanvasList :list="el.children" :empty-text="`Drop elements into this ${getDefinition(el.type).title.toLowerCase()}`" />
          </div>

          <!-- Leaf -->
          <div v-else class="vfb-no-pointer">
            <FieldControl
              :element="el"
              :model-value="previewValue(el)"
              :items="designItems(el)"
              :label-position="appearance.labelPosition"
              :density="appearance.density"
              :primary="appearance.primaryColor"
              :instance-key="'design'"
            />
            <div v-if="el.type === 'hidden'" class="vfb-muted tw:text-xs tw:flex tw:items-center tw:gap-1">
              <v-icon icon="mdi-eye-off-outline" size="14" /> Hidden field “{{ el.name }}”
            </div>
            <div v-if="el.options?.mode === 'api'" class="vfb-muted tw:text-xs tw:mt-1"><v-icon icon="mdi-api" size="14" /> Options loaded from API</div>
          </div>
        </div>
      </div>
    </template>
  </draggable>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import draggable from 'vuedraggable'
import type { FormElement, OptionItem } from '../../types'
import { getDefinition } from '../../core/registry'
import FieldControl from '../viewer/FieldControl.vue'
import { useBuilder } from './store'

defineOptions({ name: 'CanvasList' })
const props = withDefaults(defineProps<{ list: FormElement[]; emptyText?: string }>(), { emptyText: 'Drag elements here' })
const store = useBuilder()
const appearance = computed(() => store.schema.value.settings.appearance)

function onAdd(evt: { newIndex: number }) {
  const el = props.list[evt.newIndex]
  if (el) store.select(el.id)
}

function designItems(el: FormElement): OptionItem[] {
  const o = el.options
  if (!o) return []
  if (o.mode === 'library') return store.library.value.find((l) => l.id === o.libraryId)?.options || []
  if (o.mode === 'api') return []
  return o.items
}

function previewValue(el: FormElement) {
  if (el.defaultValue !== undefined && el.defaultValue !== '') return el.defaultValue
  if (el.type === 'slider') return Number(el.props?.minValue ?? 0)
  return null
}
</script>
