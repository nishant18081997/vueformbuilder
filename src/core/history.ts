import { computed, ref } from 'vue'

/** Snapshot based undo/redo history. */
export function createHistory<T>(initial: T, limit = 100) {
  const stack = ref<string[]>([JSON.stringify(initial)])
  const index = ref(0)

  function push(state: T) {
    const snap = JSON.stringify(state)
    if (snap === stack.value[index.value]) return
    stack.value = stack.value.slice(0, index.value + 1)
    stack.value.push(snap)
    if (stack.value.length > limit) stack.value.shift()
    index.value = stack.value.length - 1
  }

  function undo(): T | null {
    if (index.value <= 0) return null
    index.value--
    return JSON.parse(stack.value[index.value])
  }

  function redo(): T | null {
    if (index.value >= stack.value.length - 1) return null
    index.value++
    return JSON.parse(stack.value[index.value])
  }

  function reset(state: T) {
    stack.value = [JSON.stringify(state)]
    index.value = 0
  }

  return {
    push,
    undo,
    redo,
    reset,
    canUndo: computed(() => index.value > 0),
    canRedo: computed(() => index.value < stack.value.length - 1)
  }
}
