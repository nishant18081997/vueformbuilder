import type { FormElement } from '../types'
import { isEmpty } from './conditions'
import { isMaskComplete } from './mask'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const URL_RE = /^(https?:\/\/)[^\s.]+\.[^\s]{2,}$/i

const scriptCache = new Map<string, Function | Error>()

export function compileCustomValidator(script: string): Function | Error {
  if (!scriptCache.has(script)) {
    try {
      // Validation scripts are authored by form designers (trusted), same as any form-builder expression engine.
      scriptCache.set(script, new Function('value', 'data', script))
    } catch (e) {
      scriptCache.set(script, e as Error)
    }
  }
  return scriptCache.get(script)!
}

export type Translate = (key: string, fallback: string) => string

const identity: Translate = (_k, f) => f

/** Validates a single element value. Returns the first error message, or null when valid. */
export function validateValue(
  el: FormElement,
  value: unknown,
  data: Record<string, any> = {},
  t: Translate = identity
): string | null {
  const v = el.validation || {}
  const label = el.label || el.name

  if (v.required && (isEmpty(value) || (el.type === 'rating' && !value))) {
    return t(`${el.id}.requiredMessage`, v.requiredMessage || `${label} is required`)
  }
  if (isEmpty(value)) return runCustom(el, value, data)

  if (el.type === 'email' && typeof value === 'string' && !EMAIL_RE.test(value)) return 'Enter a valid email address'
  if (el.type === 'url' && typeof value === 'string' && !URL_RE.test(value)) return 'Enter a valid URL (https://...)'

  if (typeof value === 'string') {
    if (v.minLength != null && value.length < v.minLength) return `Minimum ${v.minLength} characters`
    if (v.maxLength != null && value.length > v.maxLength) return `Maximum ${v.maxLength} characters`
    if (v.mask && !isMaskComplete(value, v.mask)) return `Use the format ${v.mask}`
    if (v.pattern) {
      try {
        if (!new RegExp(v.pattern).test(value)) return t(`${el.id}.patternMessage`, v.patternMessage || 'Invalid format')
      } catch {
        /* invalid pattern is reported by schema inspection */
      }
    }
  }

  if (Array.isArray(value)) {
    if (v.min != null && value.length < v.min) return `Select at least ${v.min}`
    if (v.max != null && value.length > v.max) return `Select at most ${v.max}`
  } else if ((el.type === 'number' || el.type === 'slider' || el.type === 'rating')) {
    const n = Number(value)
    if (Number.isNaN(n)) return 'Enter a valid number'
    if (v.min != null && n < v.min) return `Minimum value is ${v.min}`
    if (v.max != null && n > v.max) return `Maximum value is ${v.max}`
  }

  if (el.type === 'date' && typeof value === 'string') {
    if (el.props?.minDate && value < el.props.minDate) return `Date must be on or after ${el.props.minDate}`
    if (el.props?.maxDate && value > el.props.maxDate) return `Date must be on or before ${el.props.maxDate}`
  }

  return runCustom(el, value, data)
}

function runCustom(el: FormElement, value: unknown, data: Record<string, any>): string | null {
  const script = el.validation?.custom?.trim()
  if (!script) return null
  const fn = compileCustomValidator(script)
  if (fn instanceof Error) return null
  try {
    const result = fn(value, data)
    if (result === true || result === undefined || result === null) return null
    return typeof result === 'string' ? result : 'Invalid value'
  } catch (e) {
    return `Validation error: ${(e as Error).message}`
  }
}
