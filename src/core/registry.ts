import type { ElementType, FormElement } from '../types'

export type PropFieldType = 'text' | 'number' | 'boolean' | 'select' | 'textarea'

export interface PropDef {
  key: string
  label: string
  type: PropFieldType
  items?: { title: string; value: string | number }[]
  hint?: string
}

export type ElementCategory = 'Basic' | 'Choice' | 'Date & Time' | 'Advanced' | 'Static' | 'Layout'

export interface ElementDefinition {
  type: ElementType
  title: string
  icon: string
  category: ElementCategory
  /** Produces data (false for static/layout-only elements like heading). */
  hasValue: boolean
  hasOptions?: boolean
  isContainer?: boolean
  /** Supports text-like validation (length, pattern, mask). */
  textual?: boolean
  numeric?: boolean
  defaults?: Partial<FormElement>
  props?: PropDef[]
}

const textProps: PropDef[] = [
  { key: 'prefix', label: 'Prefix', type: 'text' },
  { key: 'suffix', label: 'Suffix', type: 'text' },
  { key: 'clearable', label: 'Clearable', type: 'boolean' }
]

export const elementDefinitions: ElementDefinition[] = [
  { type: 'text', title: 'Text', icon: 'mdi-form-textbox', category: 'Basic', hasValue: true, textual: true, props: textProps },
  {
    type: 'textarea',
    title: 'Textarea',
    icon: 'mdi-text-long',
    category: 'Basic',
    hasValue: true,
    textual: true,
    props: [
      { key: 'rows', label: 'Rows', type: 'number' },
      { key: 'autoGrow', label: 'Auto grow', type: 'boolean' },
      { key: 'counter', label: 'Show counter', type: 'boolean' }
    ],
    defaults: { props: { rows: 3 } }
  },
  {
    type: 'number',
    title: 'Number',
    icon: 'mdi-numeric',
    category: 'Basic',
    hasValue: true,
    numeric: true,
    props: [{ key: 'step', label: 'Step', type: 'number' }, ...textProps]
  },
  { type: 'email', title: 'Email', icon: 'mdi-email-outline', category: 'Basic', hasValue: true, textual: true, props: textProps },
  {
    type: 'phone',
    title: 'Phone',
    icon: 'mdi-phone-outline',
    category: 'Basic',
    hasValue: true,
    textual: true,
    props: textProps,
    defaults: { validation: { mask: '(###) ###-####' } }
  },
  { type: 'url', title: 'URL', icon: 'mdi-link-variant', category: 'Basic', hasValue: true, textual: true, props: textProps },
  { type: 'password', title: 'Password', icon: 'mdi-form-textbox-password', category: 'Basic', hasValue: true, textual: true },
  {
    type: 'select',
    title: 'Dropdown',
    icon: 'mdi-form-dropdown',
    category: 'Choice',
    hasValue: true,
    hasOptions: true,
    props: [{ key: 'clearable', label: 'Clearable', type: 'boolean' }]
  },
  {
    type: 'multiselect',
    title: 'Multi select',
    icon: 'mdi-format-list-checks',
    category: 'Choice',
    hasValue: true,
    hasOptions: true,
    props: [{ key: 'chips', label: 'Show chips', type: 'boolean' }]
  },
  {
    type: 'autocomplete',
    title: 'Autocomplete',
    icon: 'mdi-magnify',
    category: 'Choice',
    hasValue: true,
    hasOptions: true,
    props: [{ key: 'multiple', label: 'Multiple', type: 'boolean' }]
  },
  {
    type: 'radio',
    title: 'Radio group',
    icon: 'mdi-radiobox-marked',
    category: 'Choice',
    hasValue: true,
    hasOptions: true,
    props: [{ key: 'inline', label: 'Inline', type: 'boolean' }]
  },
  { type: 'checkbox', title: 'Checkbox', icon: 'mdi-checkbox-marked-outline', category: 'Choice', hasValue: true },
  {
    type: 'checkboxgroup',
    title: 'Checkbox group',
    icon: 'mdi-checkbox-multiple-marked-outline',
    category: 'Choice',
    hasValue: true,
    hasOptions: true,
    props: [{ key: 'inline', label: 'Inline', type: 'boolean' }]
  },
  { type: 'switch', title: 'Toggle', icon: 'mdi-toggle-switch-outline', category: 'Choice', hasValue: true },
  {
    type: 'date',
    title: 'Date',
    icon: 'mdi-calendar',
    category: 'Date & Time',
    hasValue: true,
    props: [
      { key: 'minDate', label: 'Min date (YYYY-MM-DD)', type: 'text' },
      { key: 'maxDate', label: 'Max date (YYYY-MM-DD)', type: 'text' }
    ]
  },
  { type: 'time', title: 'Time', icon: 'mdi-clock-outline', category: 'Date & Time', hasValue: true },
  { type: 'datetime', title: 'Date & time', icon: 'mdi-calendar-clock', category: 'Date & Time', hasValue: true },
  {
    type: 'file',
    title: 'File upload',
    icon: 'mdi-paperclip',
    category: 'Advanced',
    hasValue: true,
    props: [
      { key: 'accept', label: 'Accepted types', type: 'text', hint: 'e.g. image/*,.pdf' },
      { key: 'multiple', label: 'Multiple files', type: 'boolean' },
      { key: 'maxSizeKb', label: 'Max size (KB)', type: 'number' }
    ],
    defaults: { props: { maxSizeKb: 2048 } }
  },
  {
    type: 'signature',
    title: 'Signature pad',
    icon: 'mdi-draw',
    category: 'Advanced',
    hasValue: true,
    props: [
      { key: 'height', label: 'Height (px)', type: 'number' },
      { key: 'penColor', label: 'Pen colour', type: 'text' }
    ],
    defaults: { props: { height: 180, penColor: '#1e293b' } }
  },
  {
    type: 'rating',
    title: 'Rating',
    icon: 'mdi-star-outline',
    category: 'Advanced',
    hasValue: true,
    numeric: true,
    props: [
      { key: 'length', label: 'Stars', type: 'number' },
      { key: 'halfIncrements', label: 'Half increments', type: 'boolean' },
      { key: 'color', label: 'Colour', type: 'text' }
    ],
    defaults: { props: { length: 5, color: '#f59e0b' } }
  },
  {
    type: 'slider',
    title: 'Slider',
    icon: 'mdi-tune-variant',
    category: 'Advanced',
    hasValue: true,
    numeric: true,
    props: [
      { key: 'minValue', label: 'Min', type: 'number' },
      { key: 'maxValue', label: 'Max', type: 'number' },
      { key: 'step', label: 'Step', type: 'number' },
      { key: 'thumbLabel', label: 'Thumb label', type: 'boolean' }
    ],
    defaults: { props: { minValue: 0, maxValue: 100, step: 1, thumbLabel: true } }
  },
  { type: 'color', title: 'Colour picker', icon: 'mdi-palette-outline', category: 'Advanced', hasValue: true },
  { type: 'hidden', title: 'Hidden', icon: 'mdi-eye-off-outline', category: 'Advanced', hasValue: true },
  {
    type: 'heading',
    title: 'Heading',
    icon: 'mdi-format-header-1',
    category: 'Static',
    hasValue: false,
    props: [
      {
        key: 'level',
        label: 'Level',
        type: 'select',
        items: [1, 2, 3, 4].map((l) => ({ title: `H${l}`, value: l }))
      },
      { key: 'align', label: 'Align', type: 'select', items: ['left', 'center', 'right'].map((v) => ({ title: v, value: v })) }
    ],
    defaults: { props: { level: 2, align: 'left' } }
  },
  {
    type: 'paragraph',
    title: 'Paragraph',
    icon: 'mdi-text',
    category: 'Static',
    hasValue: false,
    props: [{ key: 'text', label: 'Text', type: 'textarea' }],
    defaults: { props: { text: 'Write your paragraph text here.' } }
  },
  { type: 'divider', title: 'Divider', icon: 'mdi-minus', category: 'Static', hasValue: false },
  {
    type: 'group',
    title: 'Group',
    icon: 'mdi-group',
    category: 'Layout',
    hasValue: false,
    isContainer: true,
    props: [{ key: 'bordered', label: 'Show border', type: 'boolean' }],
    defaults: { props: { bordered: true } }
  },
  {
    type: 'subform',
    title: 'Subform',
    icon: 'mdi-file-tree-outline',
    category: 'Layout',
    hasValue: true,
    isContainer: true
  },
  {
    type: 'repeater',
    title: 'Repeating table',
    icon: 'mdi-table-plus',
    category: 'Layout',
    hasValue: true,
    isContainer: true,
    props: [
      { key: 'minRows', label: 'Min rows', type: 'number' },
      { key: 'maxRows', label: 'Max rows', type: 'number' },
      { key: 'addLabel', label: 'Add button label', type: 'text' }
    ],
    defaults: { props: { minRows: 1, maxRows: 10, addLabel: 'Add row' } }
  }
]

const byType = new Map(elementDefinitions.map((d) => [d.type, d]))

export function getDefinition(type: ElementType): ElementDefinition {
  const def = byType.get(type)
  if (!def) throw new Error(`Unknown element type "${type}"`)
  return def
}

export const elementCategories: ElementCategory[] = ['Basic', 'Choice', 'Date & Time', 'Advanced', 'Static', 'Layout']
