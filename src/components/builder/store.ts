import { computed, inject, ref, type InjectionKey, type Ref } from 'vue'
import type { ElementType, FormElement, FormPage, FormSchema, LibraryItem, WorkflowDefinition } from '../../types'
import { allElements, cloneElement, createElement, createPage, deepClone, findElement, normalizeSchema, uid } from '../../core/schema'
import { createHistory } from '../../core/history'
import { getDefinition } from '../../core/registry'
import { inspectSchema } from '../../core/inspect'

export interface FieldRef {
  title: string
  value: string
  element: FormElement
}

export function createBuilderStore(initial: FormSchema, library: Ref<LibraryItem[]>, workflows: Readonly<Ref<WorkflowDefinition[]>>) {
  const schema = ref<FormSchema>(normalizeSchema(initial))
  const selectedId = ref<string | null>(null)
  const currentPageId = ref<string>(schema.value.pages[0].id)
  const history = createHistory(schema.value)

  const currentPage = computed<FormPage>(() => schema.value.pages.find((p) => p.id === currentPageId.value) || schema.value.pages[0])
  const selected = computed(() => (selectedId.value ? findElement(schema.value, selectedId.value) : null))
  const issues = computed(() => inspectSchema(schema.value))

  /** Fields that can be referenced in conditions, with dot paths for subform children. */
  const fieldRefs = computed<FieldRef[]>(() => {
    const out: FieldRef[] = []
    const collect = (list: FormElement[], prefix: string, inRepeater: string) => {
      for (const el of list) {
        const def = getDefinition(el.type)
        if (el.type === 'group') collect(el.children || [], prefix, inRepeater)
        else if (el.type === 'subform') collect(el.children || [], `${prefix}${el.name}.`, inRepeater)
        else if (el.type === 'repeater') collect(el.children || [], '', el.label || el.name)
        else if (def.hasValue)
          out.push({ title: `${el.label || el.name} (${prefix}${el.name})${inRepeater ? ` · row of ${inRepeater}` : ''}`, value: `${prefix}${el.name}`, element: el })
      }
    }
    for (const page of schema.value.pages) collect(page.elements, '', '')
    return out
  })

  function setSchema(next: FormSchema, resetHistory = false) {
    schema.value = normalizeSchema(next)
    if (!schema.value.pages.some((p) => p.id === currentPageId.value)) currentPageId.value = schema.value.pages[0].id
    if (selectedId.value && !findElement(schema.value, selectedId.value)) selectedId.value = null
    if (resetHistory) history.reset(schema.value)
    else history.push(schema.value)
  }

  function commit() {
    history.push(schema.value)
  }

  function undo() {
    const s = history.undo()
    if (s) setSchemaSilently(s)
  }
  function redo() {
    const s = history.redo()
    if (s) setSchemaSilently(s)
  }
  function setSchemaSilently(s: FormSchema) {
    schema.value = s
    if (!s.pages.some((p) => p.id === currentPageId.value)) currentPageId.value = s.pages[0].id
    if (selectedId.value && !findElement(s, selectedId.value)) selectedId.value = null
  }

  /** Target list for click-to-add: inside the selected container, otherwise the current page. */
  function insertTarget(): { list: FormElement[]; index: number } {
    const sel = selected.value
    if (sel && getDefinition(sel.element.type).isContainer) {
      sel.element.children ||= []
      return { list: sel.element.children, index: sel.element.children.length }
    }
    if (sel && sel.page.id === currentPage.value.id) return { list: sel.list, index: sel.index + 1 }
    return { list: currentPage.value.elements, index: currentPage.value.elements.length }
  }

  function addElement(type: ElementType) {
    const el = createElement(type, schema.value)
    const { list, index } = insertTarget()
    list.splice(index, 0, el)
    selectedId.value = el.id
    commit()
    return el
  }

  function addLibraryItem(item: LibraryItem) {
    if (!item.element) return
    const el = cloneElement(item.element, schema.value)
    const { list, index } = insertTarget()
    list.splice(index, 0, el)
    selectedId.value = el.id
    commit()
  }

  function removeElement(id: string) {
    const found = findElement(schema.value, id)
    if (!found) return
    found.list.splice(found.index, 1)
    if (selectedId.value === id) selectedId.value = null
    commit()
  }

  function duplicateElement(id: string) {
    const found = findElement(schema.value, id)
    if (!found) return
    const copy = cloneElement(found.element, schema.value)
    copy.label = `${copy.label} (copy)`
    found.list.splice(found.index + 1, 0, copy)
    selectedId.value = copy.id
    commit()
  }

  function moveElement(id: string, delta: -1 | 1) {
    const found = findElement(schema.value, id)
    if (!found) return
    const to = found.index + delta
    if (to < 0 || to >= found.list.length) return
    const [el] = found.list.splice(found.index, 1)
    found.list.splice(to, 0, el)
    commit()
  }

  function select(id: string | null) {
    selectedId.value = id
    if (id) {
      const found = findElement(schema.value, id)
      if (found) currentPageId.value = found.page.id
    }
  }

  function addPage() {
    const page = createPage(`Page ${schema.value.pages.length + 1}`)
    schema.value.pages.push(page)
    currentPageId.value = page.id
    selectedId.value = null
    commit()
  }

  function removePage(id: string) {
    if (schema.value.pages.length <= 1) return
    const i = schema.value.pages.findIndex((p) => p.id === id)
    schema.value.pages.splice(i, 1)
    if (currentPageId.value === id) currentPageId.value = schema.value.pages[Math.max(0, i - 1)].id
    selectedId.value = null
    commit()
  }

  function movePage(id: string, delta: -1 | 1) {
    const pages = schema.value.pages
    const i = pages.findIndex((p) => p.id === id)
    const to = i + delta
    if (to < 0 || to >= pages.length) return
    const [p] = pages.splice(i, 1)
    pages.splice(to, 0, p)
    commit()
  }

  function duplicatePage(id: string) {
    const page = schema.value.pages.find((p) => p.id === id)
    if (!page) return
    const copy: FormPage = { ...deepClone(page), id: uid('page'), title: `${page.title} (copy)`, elements: [] }
    schema.value.pages.splice(schema.value.pages.indexOf(page) + 1, 0, copy)
    const inserted = schema.value.pages.find((p) => p.id === copy.id)!
    // Clone one at a time so each clone sees the previous ones and names stay unique.
    for (const e of page.elements) inserted.elements.push(cloneElement(e, schema.value))
    currentPageId.value = copy.id
    commit()
  }

  function saveToLibrary(id: string, name: string) {
    const found = findElement(schema.value, id)
    if (!found) return null
    const item: LibraryItem = { id: uid('lib'), name, kind: 'element', element: deepClone(found.element) }
    library.value = [...library.value, item]
    return item
  }

  function saveOptionsToLibrary(id: string, name: string) {
    const found = findElement(schema.value, id)
    if (!found?.element.options) return null
    const item: LibraryItem = { id: uid('lib'), name, kind: 'options', options: deepClone(found.element.options.items) }
    library.value = [...library.value, item]
    return item
  }

  function removeLibraryItem(id: string) {
    library.value = library.value.filter((l) => l.id !== id)
  }

  return {
    schema,
    selectedId,
    selected,
    currentPageId,
    currentPage,
    issues,
    fieldRefs,
    library,
    workflows,
    canUndo: history.canUndo,
    canRedo: history.canRedo,
    allElements: computed(() => allElements(schema.value)),
    setSchema,
    commit,
    undo,
    redo,
    addElement,
    addLibraryItem,
    removeElement,
    duplicateElement,
    moveElement,
    select,
    addPage,
    removePage,
    movePage,
    duplicatePage,
    saveToLibrary,
    saveOptionsToLibrary,
    removeLibraryItem,
    createElement: (type: ElementType) => createElement(type, schema.value),
    cloneLibraryElement: (item: LibraryItem) => (item.element ? cloneElement(item.element, schema.value) : null)
  }
}

export type BuilderStore = ReturnType<typeof createBuilderStore>
export const builderKey: InjectionKey<BuilderStore> = Symbol('vfb-builder')
export const builderUiKey: InjectionKey<{ dark: Ref<boolean> }> = Symbol('vfb-builder-ui')

export function useBuilder(): BuilderStore {
  const store = inject(builderKey)
  if (!store) throw new Error('useBuilder() must be used inside <FormBuilder>')
  return store
}
