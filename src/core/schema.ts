import type { ElementType, FormElement, FormPage, FormSchema, FormSettings } from '../types'
import { getDefinition } from './registry'

export function uid(prefix = 'el'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`
}

export function deepClone<T>(value: T): T {
  return value === undefined ? value : JSON.parse(JSON.stringify(value))
}

export function defaultSettings(): FormSettings {
  return {
    published: false,
    submitLabel: 'Submit',
    successMessage: 'Thank you! Your response has been recorded.',
    defaultLocale: 'en',
    locales: ['en'],
    embed: { enabled: false, allowedDomains: [] },
    guestAccess: false,
    startWorkflowOnSubmit: false,
    workflowProcessKey: '',
    appearance: {
      primaryColor: '#6366f1',
      fontFamily: 'Inter, system-ui, sans-serif',
      labelPosition: 'top',
      density: 'comfortable',
      pageNavigation: 'steps',
      maxWidth: 860
    }
  }
}

export function createPage(title = 'Page 1'): FormPage {
  return { id: uid('page'), title, elements: [] }
}

export function createEmptySchema(title = 'Untitled form'): FormSchema {
  return {
    id: uid('form'),
    schemaVersion: 1,
    title,
    description: '',
    settings: defaultSettings(),
    pages: [createPage()],
    translations: {}
  }
}

/** Fills missing fields so partially-defined / older schemas are safe to use. */
export function normalizeSchema(input: Partial<FormSchema> | null | undefined): FormSchema {
  const base = createEmptySchema()
  if (!input) return base
  const defaults = defaultSettings()
  const settings = { ...defaults, ...(input.settings || {}) } as FormSettings
  settings.appearance = { ...defaults.appearance, ...(input.settings?.appearance || {}) }
  settings.embed = { ...defaults.embed, ...(input.settings?.embed || {}) }
  const pages = (input.pages?.length ? input.pages : base.pages).map((p) => ({
    ...p,
    id: p.id || uid('page'),
    title: p.title ?? '',
    elements: (p.elements || []).map(normalizeElement)
  }))
  return {
    ...base,
    ...input,
    schemaVersion: 1,
    id: input.id || base.id,
    settings,
    pages,
    translations: input.translations || {}
  } as FormSchema
}

function normalizeElement(el: FormElement): FormElement {
  const out: FormElement = { ...el, id: el.id || uid(), props: el.props || {} }
  if (el.children) out.children = el.children.map(normalizeElement)
  else if (getDefinition(el.type).isContainer) out.children = []
  return out
}

export function walkElements(
  elements: FormElement[],
  cb: (el: FormElement, parent: FormElement | null, list: FormElement[]) => void,
  parent: FormElement | null = null
): void {
  for (const el of elements) {
    cb(el, parent, elements)
    if (el.children) walkElements(el.children, cb, el)
  }
}

export function allElements(schema: FormSchema): FormElement[] {
  const out: FormElement[] = []
  for (const page of schema.pages) walkElements(page.elements, (el) => out.push(el))
  return out
}

export function findElement(
  schema: FormSchema,
  id: string
): { element: FormElement; list: FormElement[]; index: number; page: FormPage; parent: FormElement | null } | null {
  for (const page of schema.pages) {
    let found: ReturnType<typeof findElement> = null
    walkElements(page.elements, (el, parent, list) => {
      if (!found && el.id === id) found = { element: el, list, index: list.indexOf(el), page, parent }
    })
    if (found) return found
  }
  return null
}

export function uniqueName(schema: FormSchema, base: string): string {
  const names = new Set(allElements(schema).map((e) => e.name))
  const clean = base.replace(/[^a-zA-Z0-9_]/g, '_')
  let i = 1
  while (names.has(`${clean}_${i}`)) i++
  return `${clean}_${i}`
}

export function createElement(type: ElementType, schema?: FormSchema): FormElement {
  const def = getDefinition(type)
  const defaults = deepClone(def.defaults || {})
  const el: FormElement = {
    id: uid(),
    type,
    name: schema ? uniqueName(schema, type) : uid(type),
    label: def.title,
    columns: 12,
    ...defaults,
    props: { ...(defaults.props || {}) },
    validation: { ...(defaults.validation || {}) }
  }
  if (def.hasOptions) {
    el.options = {
      mode: 'static',
      items: [
        { label: 'Option 1', value: 'option_1' },
        { label: 'Option 2', value: 'option_2' },
        { label: 'Option 3', value: 'option_3' }
      ]
    }
  }
  if (def.isContainer) el.children = []
  if (type === 'heading') el.label = 'Heading'
  return el
}

/** Deep copies an element giving it (and all children) new ids and unique names. */
export function cloneElement(el: FormElement, schema?: FormSchema): FormElement {
  const copy = deepClone(el)
  const taken = new Set(schema ? allElements(schema).map((e) => e.name) : [])
  const reassign = (e: FormElement) => {
    e.id = uid()
    if (schema && taken.has(e.name)) {
      const base = e.name.replace(/_\d+$/, '')
      let i = 1
      while (taken.has(`${base}_${i}`)) i++
      e.name = `${base}_${i}`
    }
    taken.add(e.name)
    e.children?.forEach(reassign)
  }
  reassign(copy)
  return copy
}

/** Builds the initial data object from element default values. */
export function buildInitialData(elements: FormElement[], target: Record<string, any> = {}): Record<string, any> {
  for (const el of elements) {
    const def = getDefinition(el.type)
    if (el.type === 'group') {
      buildInitialData(el.children || [], target)
    } else if (el.type === 'subform') {
      target[el.name] = buildInitialData(el.children || [], { ...(target[el.name] || {}) })
    } else if (el.type === 'repeater') {
      if (!Array.isArray(target[el.name])) {
        const min = Number(el.props?.minRows ?? 1)
        target[el.name] = Array.from({ length: Math.max(0, min) }, () => buildInitialData(el.children || []))
      }
    } else if (def.hasValue && target[el.name] === undefined) {
      target[el.name] = emptyValue(el)
    }
  }
  return target
}

export function emptyValue(el: FormElement): unknown {
  if (el.defaultValue !== undefined && el.defaultValue !== '') return deepClone(el.defaultValue)
  switch (el.type) {
    case 'multiselect':
    case 'checkboxgroup':
      return []
    case 'autocomplete':
      return el.props?.multiple ? [] : null
    case 'checkbox':
    case 'switch':
      return false
    case 'number':
    case 'rating':
    case 'slider':
      return el.type === 'slider' ? Number(el.props?.minValue ?? 0) : null
    case 'file':
      return []
    default:
      return null
  }
}

export function getByPath(obj: any, path: string): any {
  if (!path) return obj
  return path.split('.').reduce((acc, key) => (acc == null ? undefined : acc[key]), obj)
}
