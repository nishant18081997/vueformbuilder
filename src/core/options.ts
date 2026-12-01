import type { ApiOptionsSource, LibraryItem, OptionItem, OptionsFetcher, OptionsSource } from '../types'
import { getByPath } from './schema'
import type { ValueResolver } from './conditions'

const PLACEHOLDER = /\{\{\s*([\w.]+)\s*\}\}/g

/** Field names referenced in an API url template ({{country}}) — these make the dropdown dependent. */
export function apiDependencies(api?: ApiOptionsSource): string[] {
  if (!api?.url) return []
  return [...api.url.matchAll(PLACEHOLDER)].map((m) => m[1])
}

export function resolveUrl(url: string, resolve: ValueResolver): { url: string; ready: boolean } {
  let ready = true
  const out = url.replace(PLACEHOLDER, (_m, field) => {
    const v = resolve(field)
    if (v === null || v === undefined || v === '') ready = false
    return encodeURIComponent(String(v ?? ''))
  })
  return { url: out, ready }
}

export const defaultFetcher: OptionsFetcher = async ({ url, method, headers, body }) => {
  const res = await fetch(url, {
    method,
    headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
    body: body ? JSON.stringify(body) : undefined
  })
  if (!res.ok) throw new Error(`Request failed (${res.status})`)
  return res.json()
}

export function mapApiItems(response: unknown, api: ApiOptionsSource): OptionItem[] {
  const list = getByPath(response, api.itemsPath || '')
  if (!Array.isArray(list)) return []
  const labelKey = api.labelKey || 'label'
  const valueKey = api.valueKey || 'value'
  return list.map((item) =>
    typeof item === 'object' && item !== null
      ? { label: String(getByPath(item, labelKey) ?? ''), value: getByPath(item, valueKey) }
      : { label: String(item), value: item }
  )
}

export async function loadOptions(
  source: OptionsSource | undefined,
  ctx: { resolve: ValueResolver; library?: LibraryItem[]; fetcher?: OptionsFetcher }
): Promise<OptionItem[]> {
  if (!source) return []
  if (source.mode === 'static') return source.items || []
  if (source.mode === 'library') return ctx.library?.find((l) => l.id === source.libraryId)?.options || []
  if (!source.api?.url) return []
  const { url, ready } = resolveUrl(source.api.url, ctx.resolve)
  if (!ready) return []
  const response = await (ctx.fetcher || defaultFetcher)({ url, method: source.api.method || 'GET', headers: source.api.headers })
  return mapApiItems(response, source.api)
}
