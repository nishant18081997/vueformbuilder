import type { ComputedRef, InjectionKey, Ref } from 'vue'
import type { FormAppearance, LibraryItem, OptionsFetcher } from '../../types'
import type { ErrorMap } from '../../core/form'

export interface ViewerContext {
  root: Record<string, any>
  t: ComputedRef<(key: string, fallback: string) => string>
  library: Ref<LibraryItem[]>
  fetcher?: OptionsFetcher
  errors: ComputedRef<ErrorMap>
  isErrorVisible: (path: string) => boolean
  touch: (path: string) => void
  readonly: Ref<boolean>
  appearance: ComputedRef<FormAppearance>
}

export const viewerKey: InjectionKey<ViewerContext> = Symbol('vfb-viewer')
