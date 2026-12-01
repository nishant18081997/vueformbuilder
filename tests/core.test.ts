import { describe, expect, it } from 'vitest'
import type { FormElement, FormSchema } from '../src/types'
import {
  applyMask,
  cloneElement,
  createElement,
  createEmptySchema,
  createResolver,
  evaluateConditions,
  inspectSchema,
  isMaskComplete,
  normalizeSchema,
  pruneHiddenValues,
  validateForm,
  validateValue
} from '../src/index'

function el(partial: Partial<FormElement> & Pick<FormElement, 'type' | 'name'>): FormElement {
  return { id: `id_${partial.name}`, label: partial.name, ...partial }
}

function schemaWith(elements: FormElement[]): FormSchema {
  const s = createEmptySchema('Test')
  s.pages[0].elements = elements
  return s
}

describe('conditions', () => {
  const resolve = createResolver({ country: 'IN', age: 20, tags: ['a', 'b'], address: { city: 'Pune' } })

  it('treats an empty group as true', () => {
    expect(evaluateConditions({ logic: 'and', rules: [] }, resolve)).toBe(true)
    expect(evaluateConditions(undefined, resolve)).toBe(true)
  })

  it('supports and/or logic, numeric, contains and dot paths', () => {
    expect(
      evaluateConditions({ logic: 'and', rules: [{ field: 'country', operator: 'equals', value: 'IN' }, { field: 'age', operator: 'gte', value: 18 }] }, resolve)
    ).toBe(true)
    expect(
      evaluateConditions({ logic: 'and', rules: [{ field: 'country', operator: 'equals', value: 'US' }, { field: 'age', operator: 'gte', value: 18 }] }, resolve)
    ).toBe(false)
    expect(
      evaluateConditions({ logic: 'or', rules: [{ field: 'country', operator: 'equals', value: 'US' }, { field: 'tags', operator: 'contains', value: 'b' }] }, resolve)
    ).toBe(true)
    expect(evaluateConditions({ logic: 'and', rules: [{ field: 'address.city', operator: 'equals', value: 'Pune' }] }, resolve)).toBe(true)
    expect(evaluateConditions({ logic: 'and', rules: [{ field: 'missing', operator: 'empty' }] }, resolve)).toBe(true)
  })

  it('prefers the local (row) scope over root values', () => {
    const scoped = createResolver({ qty: 1 }, { qty: 5 })
    expect(evaluateConditions({ logic: 'and', rules: [{ field: 'qty', operator: 'gt', value: 3 }] }, scoped)).toBe(true)
  })
})

describe('mask', () => {
  it('formats raw input and is idempotent', () => {
    expect(applyMask('5551234567', '(###) ###-####')).toBe('(555) 123-4567')
    expect(applyMask('(555) 123-4567', '(###) ###-####')).toBe('(555) 123-4567')
    expect(applyMask('ab1234', 'AA-####')).toBe('ab-1234')
    expect(applyMask('12x', '###')).toBe('12')
  })

  it('detects completeness', () => {
    expect(isMaskComplete('(555) 123-4567', '(###) ###-####')).toBe(true)
    expect(isMaskComplete('(555) 12', '(###) ###-####')).toBe(false)
  })
})

describe('validateValue', () => {
  it('handles required, length, pattern and custom script', () => {
    const name = el({ type: 'text', name: 'name', validation: { required: true, minLength: 3, pattern: '^[A-Z]', patternMessage: 'Capital first' } })
    expect(validateValue(name, '')).toBe('name is required')
    expect(validateValue(name, 'Ab')).toBe('Minimum 3 characters')
    expect(validateValue(name, 'abc')).toBe('Capital first')
    expect(validateValue(name, 'Abc')).toBeNull()

    const custom = el({ type: 'text', name: 'code', validation: { custom: "return value === data.expected || 'Mismatch'" } })
    expect(validateValue(custom, 'x', { expected: 'y' })).toBe('Mismatch')
    expect(validateValue(custom, 'y', { expected: 'y' })).toBeNull()
  })

  it('validates numbers and leaves empty optional numbers alone', () => {
    const n = el({ type: 'number', name: 'n', validation: { min: 1, max: 10 } })
    expect(validateValue(n, undefined)).toBeNull()
    expect(validateValue(n, null)).toBeNull()
    expect(validateValue(n, 0)).toBe('Minimum value is 1')
    expect(validateValue(n, 11)).toBe('Maximum value is 10')
    expect(validateValue(n, 5)).toBeNull()
  })

  it('validates email and selection counts', () => {
    expect(validateValue(el({ type: 'email', name: 'e' }), 'nope')).toBe('Enter a valid email address')
    const multi = el({ type: 'checkboxgroup', name: 'c', validation: { min: 2 } })
    expect(validateValue(multi, ['a'])).toBe('Select at least 2')
  })
})

describe('validateForm / pruneHiddenValues', () => {
  const schema = schemaWith([
    el({ type: 'select', name: 'hasCar', validation: { required: true } }),
    el({
      type: 'text',
      name: 'plate',
      validation: { required: true },
      conditions: { visible: { logic: 'and', rules: [{ field: 'hasCar', operator: 'equals', value: 'yes' }] } }
    }),
    el({ type: 'subform', name: 'address', children: [el({ type: 'text', name: 'city', validation: { required: true } })] }),
    el({
      type: 'repeater',
      name: 'items',
      props: { minRows: 1 },
      children: [el({ type: 'number', name: 'qty', validation: { required: true } })]
    }),
    el({ type: 'heading', name: 'h' })
  ])

  it('skips hidden fields and reports nested paths', () => {
    const { valid, errors } = validateForm(schema, { hasCar: 'no', address: {}, items: [{ qty: null }] })
    expect(valid).toBe(false)
    expect(errors).not.toHaveProperty('plate')
    expect(errors).toHaveProperty(['address.city'])
    expect(errors).toHaveProperty(['items.0.qty'])

    const shown = validateForm(schema, { hasCar: 'yes', address: { city: 'Pune' }, items: [{ qty: 2 }] })
    expect(shown.errors).toEqual({ plate: 'plate is required' })
  })

  it('enforces repeater minimum rows', () => {
    expect(validateForm(schema, { hasCar: 'no', address: { city: 'X' }, items: [] }).errors).toEqual({ items: 'At least 1 row(s) required' })
  })

  it('removes hidden values and static elements', () => {
    const out = pruneHiddenValues(schema, { hasCar: 'no', plate: 'MH12', address: { city: 'Pune' }, items: [{ qty: 1 }], extra: 1 })
    expect(out).toEqual({ hasCar: 'no', address: { city: 'Pune' }, items: [{ qty: 1 }] })
  })

  it('skips pages hidden by conditions', () => {
    const s = schemaWith([el({ type: 'switch', name: 'more' })])
    const page2 = { ...s.pages[0], id: 'p2', title: 'More', elements: [el({ type: 'text', name: 'detail', validation: { required: true } })] }
    page2.conditions = { visible: { logic: 'and', rules: [{ field: 'more', operator: 'equals', value: true }] } }
    s.pages.push(page2)
    expect(validateForm(s, { more: false }).valid).toBe(true)
    expect(validateForm(s, { more: true }).valid).toBe(false)
  })
})

describe('schema helpers & inspection', () => {
  it('normalizes partial schemas', () => {
    const s = normalizeSchema({ title: 'X', pages: [{ id: 'p', title: 'P', elements: [] }] } as any)
    expect(s.settings.submitLabel).toBe('Submit')
    expect(s.settings.appearance.primaryColor).toBeTruthy()
    expect(s.translations).toEqual({})
  })

  it('creates and clones elements with unique names', () => {
    const s = createEmptySchema()
    const a = createElement('text', s)
    s.pages[0].elements.push(a)
    const b = cloneElement(a, s)
    expect(b.id).not.toBe(a.id)
    expect(b.name).not.toBe(a.name)
  })

  it('finds duplicate names, bad regex and unknown condition fields', () => {
    const s = schemaWith([
      el({ type: 'text', name: 'dup' }),
      el({ type: 'text', name: 'dup', id: 'id_dup2', validation: { pattern: '([' } }),
      el({ type: 'text', name: 'x', conditions: { visible: { logic: 'and', rules: [{ field: 'ghost', operator: 'notEmpty' }] } } })
    ])
    const messages = inspectSchema(s).map((i) => i.message).join('\n')
    expect(messages).toMatch(/dup/)
    expect(messages).toMatch(/regular expression|regex|pattern/i)
    expect(messages).toMatch(/ghost/)
  })
})
