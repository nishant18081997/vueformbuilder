import type { FormElement, FormPage, FormSchema } from '../types'
import { createResolver, evaluateConditions } from './conditions'
import { getDefinition } from './registry'
import { createTranslator } from './i18n'
import { validateValue, type Translate } from './validation'
import { deepClone } from './schema'

export type ErrorMap = Record<string, string>

interface WalkCtx {
  root: Record<string, any>
  t: Translate
  errors: ErrorMap
}

function walk(elements: FormElement[], data: Record<string, any>, ctx: WalkCtx, prefix: string, scope?: Record<string, any>) {
  const resolve = createResolver(ctx.root, scope)
  for (const el of elements) {
    if (!evaluateConditions(el.conditions?.visible, resolve)) continue
    if (el.type === 'group') {
      walk(el.children || [], data, ctx, prefix, scope)
    } else if (el.type === 'subform') {
      const sub = data?.[el.name] || {}
      walk(el.children || [], sub, ctx, `${prefix}${el.name}.`, sub)
    } else if (el.type === 'repeater') {
      const rows: any[] = Array.isArray(data?.[el.name]) ? data[el.name] : []
      const min = el.validation?.required ? Math.max(1, Number(el.props?.minRows || 0)) : Number(el.props?.minRows || 0)
      if (rows.length < min) ctx.errors[`${prefix}${el.name}`] = `At least ${min} row(s) required`
      rows.forEach((row, i) => walk(el.children || [], row, ctx, `${prefix}${el.name}.${i}.`, row))
    } else if (getDefinition(el.type).hasValue) {
      if (!evaluateConditions(el.conditions?.enabled, resolve)) continue
      const msg = validateValue(el, data?.[el.name], ctx.root, ctx.t)
      if (msg) ctx.errors[`${prefix}${el.name}`] = msg
    }
  }
}

/** Validates the given elements (e.g. a single page) against data. Hidden and disabled fields are skipped. */
export function validateElements(elements: FormElement[], data: Record<string, any>, t?: Translate): ErrorMap {
  const ctx: WalkCtx = { root: data, t: t || ((_k, f) => f), errors: {} }
  walk(elements, data, ctx, '')
  return ctx.errors
}

export function visiblePages(schema: FormSchema, data: Record<string, any>): FormPage[] {
  const resolve = createResolver(data)
  return schema.pages.filter((p) => evaluateConditions(p.conditions?.visible, resolve))
}

/** Validates a whole form — usable on the server too. */
export function validateForm(schema: FormSchema, data: Record<string, any>, locale?: string): { valid: boolean; errors: ErrorMap } {
  const t = createTranslator(schema, locale || schema.settings.defaultLocale)
  const errors: ErrorMap = {}
  for (const page of visiblePages(schema, data)) Object.assign(errors, validateElements(page.elements, data, t))
  return { valid: Object.keys(errors).length === 0, errors }
}

/** Returns a copy of data without values of hidden fields/pages and without static elements. */
export function pruneHiddenValues(schema: FormSchema, data: Record<string, any>): Record<string, any> {
  const out: Record<string, any> = {}
  const copy = (elements: FormElement[], src: Record<string, any>, dest: Record<string, any>, scope?: Record<string, any>) => {
    const resolve = createResolver(data, scope)
    for (const el of elements) {
      if (!evaluateConditions(el.conditions?.visible, resolve)) continue
      if (el.type === 'group') copy(el.children || [], src, dest, scope)
      else if (el.type === 'subform') {
        const sub = src?.[el.name] || {}
        dest[el.name] = {}
        copy(el.children || [], sub, dest[el.name], sub)
      } else if (el.type === 'repeater') {
        const rows: any[] = Array.isArray(src?.[el.name]) ? src[el.name] : []
        dest[el.name] = rows.map((row) => {
          const r: Record<string, any> = {}
          copy(el.children || [], row, r, row)
          return r
        })
      } else if (getDefinition(el.type).hasValue) dest[el.name] = deepClone(src?.[el.name])
    }
  }
  for (const page of visiblePages(schema, data)) copy(page.elements, data, out)
  return out
}
