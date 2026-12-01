<template>
  <div class="vfb-signature">
    <div class="vfb-inset tw:relative tw:overflow-hidden" :style="{ height: `${height}px` }">
      <canvas
        ref="canvas"
        class="tw:block tw:w-full tw:h-full"
        :class="disabled ? 'tw:cursor-not-allowed' : 'tw:cursor-crosshair'"
        style="touch-action: none"
        @pointerdown="start"
        @pointermove="move"
        @pointerup="end"
        @pointerleave="end"
      />
      <span
        v-if="!modelValue && !drawing"
        class="vfb-muted tw:absolute tw:inset-0 tw:grid tw:place-items-center tw:text-sm tw:pointer-events-none"
      >
        <span><v-icon icon="mdi-draw" size="18" class="tw:mr-1" />{{ placeholder || 'Sign here' }}</span>
      </span>
      <div class="tw:absolute tw:left-4 tw:right-4 tw:bottom-6 tw:border-b tw:border-dashed tw:opacity-30 tw:pointer-events-none" style="border-color: var(--vfb-muted)" />
    </div>
    <div class="tw:flex tw:justify-end tw:mt-2">
      <button type="button" class="vfb-btn is-sm" :disabled="disabled || !modelValue" @click="clear">
        <v-icon icon="mdi-eraser" size="16" /> Clear
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = withDefaults(
  defineProps<{ modelValue?: string | null; height?: number; penColor?: string; disabled?: boolean; placeholder?: string }>(),
  { height: 180, penColor: '#1e293b' }
)
const emit = defineEmits<{ 'update:modelValue': [value: string | null] }>()

const canvas = ref<HTMLCanvasElement>()
const drawing = ref(false)
let ctx: CanvasRenderingContext2D | null = null
let last: { x: number; y: number } | null = null
let observer: ResizeObserver | null = null
let lastEmitted: string | null = null

function setup() {
  const c = canvas.value
  if (!c) return
  const ratio = window.devicePixelRatio || 1
  const rect = c.getBoundingClientRect()
  c.width = Math.max(1, rect.width * ratio)
  c.height = Math.max(1, rect.height * ratio)
  ctx = c.getContext('2d')
  if (!ctx) return
  ctx.scale(ratio, ratio)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.lineWidth = 2.2
  ctx.strokeStyle = props.penColor
  restore(props.modelValue)
}

function restore(data?: string | null) {
  if (!ctx || !canvas.value) return
  const rect = canvas.value.getBoundingClientRect()
  ctx.clearRect(0, 0, rect.width, rect.height)
  if (!data) return
  const img = new Image()
  img.onload = () => ctx?.drawImage(img, 0, 0, rect.width, rect.height)
  img.src = data
}

function point(e: PointerEvent) {
  const rect = canvas.value!.getBoundingClientRect()
  return { x: e.clientX - rect.left, y: e.clientY - rect.top }
}

function start(e: PointerEvent) {
  if (props.disabled || !ctx) return
  drawing.value = true
  canvas.value?.setPointerCapture?.(e.pointerId)
  last = point(e)
  ctx.beginPath()
  ctx.arc(last.x, last.y, 1, 0, Math.PI * 2)
  ctx.fillStyle = props.penColor
  ctx.fill()
}

function move(e: PointerEvent) {
  if (!drawing.value || !ctx || !last) return
  const p = point(e)
  ctx.beginPath()
  ctx.moveTo(last.x, last.y)
  ctx.lineTo(p.x, p.y)
  ctx.stroke()
  last = p
}

function end() {
  if (!drawing.value) return
  drawing.value = false
  last = null
  lastEmitted = canvas.value!.toDataURL('image/png')
  emit('update:modelValue', lastEmitted)
}

function clear() {
  restore(null)
  lastEmitted = null
  emit('update:modelValue', null)
}

watch(
  () => props.modelValue,
  (v) => {
    if (v !== lastEmitted) restore(v)
  }
)
watch(() => props.penColor, (c) => ctx && (ctx.strokeStyle = c))

onMounted(() => {
  setup()
  observer = new ResizeObserver(() => setup())
  if (canvas.value) observer.observe(canvas.value)
})
onBeforeUnmount(() => observer?.disconnect())
</script>
