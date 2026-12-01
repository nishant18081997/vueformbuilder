import type { ConditionGroup, ConditionOperator, ConditionRule } from '../types'
import { getByPath } from './schema'

export type ValueResolver = (field: string) => unknown

export const operatorLabels: Record<ConditionOperator, string> = {
  equals: 'equals',
  notEquals: 'does not equal',
  contains: 'contains',
  notContains: 'does not contain',
  empty: 'is empty',
  notEmpty: 'is not empty',
  gt: '>',
  gte: '>=',
  lt: '<',
  lte: '<=',
  in: 'is one of (comma separated)'
}

export const valuelessOperators: ConditionOperator[] = ['empty', 'notEmpty']

export function isEmpty(v: unknown): boolean {
  return v === null || v === undefined || v === '' || (Array.isArray(v) && v.length === 0) || v === false
}

function looseEquals(a: unknown, b: unknown): boolean {
  if (Array.isArray(a)) return a.some((x) => looseEquals(x, b))
  if (typeof a === 'boolean' || typeof b === 'boolean') return String(a) === String(b)
  // eslint-disable-next-line eqeqeq
  return a == b || String(a ?? '') === String(b ?? '')
}

export function evaluateRule(rule: ConditionRule, resolve: ValueResolver): boolean {
  const actual = resolve(rule.field)
  const expected = rule.value
  switch (rule.operator) {
    case 'equals':
      return looseEquals(actual, expected)
    case 'notEquals':
      return !looseEquals(actual, expected)
    case 'contains':
      return Array.isArray(actual)
        ? actual.some((x) => looseEquals(x, expected))
        : String(actual ?? '').toLowerCase().includes(String(expected ?? '').toLowerCase())
    case 'notContains':
      return !evaluateRule({ ...rule, operator: 'contains' }, resolve)
    case 'empty':
      return isEmpty(actual)
    case 'notEmpty':
      return !isEmpty(actual)
    case 'gt':
      return Number(actual) > Number(expected)
    case 'gte':
      return Number(actual) >= Number(expected)
    case 'lt':
      return Number(actual) < Number(expected)
    case 'lte':
      return Number(actual) <= Number(expected)
    case 'in': {
      const list = Array.isArray(expected) ? expected : String(expected ?? '').split(',').map((s) => s.trim())
      return list.some((x) => looseEquals(actual, x))
    }
    default:
      return true
  }
}

/** Empty / missing group evaluates to `true` (no condition). */
export function evaluateConditions(group: ConditionGroup | undefined, resolve: ValueResolver): boolean {
  const rules = group?.rules?.filter((r) => r.field) || []
  if (!rules.length) return true
  return group!.logic === 'or' ? rules.some((r) => evaluateRule(r, resolve)) : rules.every((r) => evaluateRule(r, resolve))
}

/** Resolves a field against a local scope (repeater row / subform) first, then the root data by dot path. */
export function createResolver(root: Record<string, any>, scope?: Record<string, any>): ValueResolver {
  return (field) => {
    if (scope && field in scope) return scope[field]
    return getByPath(root, field)
  }
}
