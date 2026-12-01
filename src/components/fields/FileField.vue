<template>
  <div>
    <v-file-input
      :model-value="files"
      :accept="accept"
      :multiple="multiple"
      :disabled="disabled"
      :placeholder="placeholder || 'Choose file(s)'"
      :error-messages="localError ? [localError] : []"
      variant="solo"
      flat
      prepend-icon=""
      prepend-inner-icon="mdi-paperclip"
      :density="density"
      hide-details="auto"
      show-size
      chips
      @update:model-value="onSelect"
    />
    <div v-if="!files.length && modelValue?.length" class="tw:flex tw:flex-wrap tw:gap-2 tw:mt-2">
      <v-chip v-for="f in modelValue" :key="f.name" size="small" closable :disabled="disabled" @click:close="remove(f)">
        <v-icon start icon="mdi-file-outline" /> {{ f.name }}
      </v-chip>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

export interface StoredFile {
  name: string
  size: number
  type: string
  dataUrl: string
}

const props = defineProps<{
  modelValue?: StoredFile[] | null
  accept?: string
  multiple?: boolean
  maxSizeKb?: number
  disabled?: boolean
  placeholder?: string
  density?: 'default' | 'comfortable' | 'compact'
}>()
const emit = defineEmits<{ 'update:modelValue': [value: StoredFile[]] }>()

const files = ref<File[]>([])
const localError = ref('')

function read(file: File): Promise<StoredFile> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve({ name: file.name, size: file.size, type: file.type, dataUrl: String(reader.result) })
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

async function onSelect(value: File | File[] | null) {
  const list = value ? (Array.isArray(value) ? value : [value]) : []
  localError.value = ''
  const max = props.maxSizeKb ? props.maxSizeKb * 1024 : 0
  const tooBig = max ? list.find((f) => f.size > max) : undefined
  if (tooBig) {
    localError.value = `"${tooBig.name}" exceeds ${props.maxSizeKb} KB`
    files.value = []
    emit('update:modelValue', [])
    return
  }
  files.value = list
  emit('update:modelValue', await Promise.all(list.map(read)))
}

function remove(f: StoredFile) {
  emit('update:modelValue', (props.modelValue || []).filter((x) => x !== f))
}
</script>
