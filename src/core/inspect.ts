import type { ConditionGroup, FormSchema, SchemaIssue } from '../types'
import { allElements } from './schema'
import { getDefinition } from './registry'
import { compileCustomValidator } from './validation'

/** Inspects a schema for problems (duplicate names, broken conditions, invalid regex, ...). */
export function inspectSchema(schema: FormSchema): SchemaIssue[] {
  const issues: SchemaIssue[] = []
  const elements = allElements(schema)
  const names = new Map<string, number>()
  const fieldPaths = new Set<string>()

  for (const page of schema.pages) {
    const collect = (list: typeof page.elements, prefix: string) => {
      for (const el of list) {
        if (el.type === 'group') collect(el.children || [], prefix)
        else if (el.type === 'subform') {
          fieldPaths.add(prefix + el.name)
          collect(el.children || [], `${prefix}${el.name}.`)
        } else if (el.type === 'repeater') {
          fieldPaths.add(prefix + el.name)
          collect(el.children || [], '')
        } else fieldPaths.add(prefix + el.name)
      }
    }
    collect(page.elements, '')
  }

  for (const el of elements) {
    const def = getDefinition(el.type)
    if (def.hasValue) {
      if (!el.name?.trim()) issues.push({ level: 'error', message: `"${el.label}" has no field name`, elementId: el.id })
      else if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(el.name))
        issues.push({ level: 'error', message: `Field name "${el.name}" must start with a letter/underscore and contain only letters, digits and _`, elementId: el.id })
      names.set(el.name, (names.get(el.name) || 0) + 1)
    }
    if (def.hasOptions) {
      const o = el.options
      if (!o || (o.mode === 'static' && !o.items.length))
        issues.push({ level: 'warning', message: `"${el.label}" has no options`, elementId: el.id })
      if (o?.mode === 'api' && !o.api?.url) issues.push({ level: 'error', message: `"${el.label}" uses API options but has no URL`, elementId: el.id })
      if (o?.mode === 'library' && !o.libraryId)
        issues.push({ level: 'error', message: `"${el.label}" uses a Library option list but none is selected`, elementId: el.id })
    }
    const v = el.validation || {}
    if (v.min != null && v.max != null && v.min > v.max) issues.push({ level: 'error', message: `"${el.label}": min is greater than max`, elementId: el.id })
    if (v.minLength != null && v.maxLength != null && v.minLength > v.maxLength)
      issues.push({ level: 'error', message: `"${el.label}": min length is greater than max length`, elementId: el.id })
    if (v.pattern) {
      try {
        new RegExp(v.pattern)
      } catch {
        issues.push({ level: 'error', message: `"${el.label}": invalid regular expression`, elementId: el.id })
      }
    }
    if (v.custom?.trim() && compileCustomValidator(v.custom.trim()) instanceof Error)
      issues.push({ level: 'error', message: `"${el.label}": custom validation script has a syntax error`, elementId: el.id })
    checkConditions(el.conditions?.visible, `"${el.label}" visibility`, el.id)
    checkConditions(el.conditions?.enabled, `"${el.label}" enable`, el.id)
    if (def.isContainer && !el.children?.length) issues.push({ level: 'warning', message: `"${el.label}" is empty`, elementId: el.id })
  }

  for (const [name, count] of names) {
    if (count > 1 && name) issues.push({ level: 'error', message: `Field name "${name}" is used ${count} times` })
  }

  for (const page of schema.pages) {
    if (!page.elements.length) issues.push({ level: 'warning', message: `Page "${page.title}" has no elements`, pageId: page.id })
    checkConditions(page.conditions?.visible, `Page "${page.title}" visibility`, undefined, page.id)
  }

  if (schema.settings.startWorkflowOnSubmit && !schema.settings.workflowProcessKey)
    issues.push({ level: 'error', message: '"Start workflow on submit" is enabled but no workflow is selected' })
  if (!schema.title?.trim()) issues.push({ level: 'warning', message: 'Form has no title' })

  return issues

  function checkConditions(group: ConditionGroup | undefined, where: string, elementId?: string, pageId?: string) {
    for (const rule of group?.rules || []) {
      const repeaterChild = elements.some((e) => e.name === rule.field)
      if (!rule.field) issues.push({ level: 'warning', message: `${where} condition has no field`, elementId, pageId })
      else if (!fieldPaths.has(rule.field) && !repeaterChild)
        issues.push({ level: 'error', message: `${where} condition references unknown field "${rule.field}"`, elementId, pageId })
    }
  }
}

