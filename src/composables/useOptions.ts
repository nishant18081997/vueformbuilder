import { computed, ref, watch, type Ref } from 'vue'
import type { FormElement, LibraryItem, OptionItem, OptionsFetcher } from '../types'
import { apiDependencies, loadOptions } from '../core/options'
import type { ValueResolver } from '../core/conditions'

/** Loads (and reloads when dependencies change) option items for a choice element. */
export function useOptions(
  element: () => FormElement,
  resolve: () => ValueResolver,
  library: Ref<LibraryItem[]>,
  fetcher?: OptionsFetcher,
  t?: () => (key: string, fallback: string) => string
) {
  const items = ref<OptionItem[]>([])
  const loading = ref(false)
  const error = ref('')
  let requestId = 0

  const depKey = computed(() => {
    const el = element()
    const src = el.options
    if (!src) return ''
    const deps = src.mode === 'api' ? apiDependencies(src.api).map((d) => JSON.stringify(resolve()(d))) : []
    const lib = src.mode === 'library' ? JSON.stringify(library.value.find((l) => l.id === src.libraryId)?.options || []) : ''
    return JSON.stringify(src) + deps.join('|') + lib
  })

  async function load() {
    const id = ++requestId
    const el = element()
    if (!el.options) {
      items.value = []
      return
    }
    loading.value = el.options.mode === 'api'
    error.value = ''
    try {
      const result = await loadOptions(el.options, { resolve: resolve(), library: library.value, fetcher })
      if (id === requestId) items.value = result
    } catch (e) {
      if (id === requestId) {
        items.value = []
        error.value = (e as Error).message
      }
    } finally {
      if (id === requestId) loading.value = false
    }
  }

  watch(depKey, load, { immediate: true })

  const translated = computed(() => {
    const tr = t?.()
    const el = element()
    return tr ? items.value.map((o) => ({ ...o, label: tr(`${el.id}.option.${o.value}`, o.label) })) : items.value
  })

  return { items: translated, loading, error, reload: load }
}
