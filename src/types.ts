export type ElementType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'email'
  | 'phone'
  | 'url'
  | 'password'
  | 'select'
  | 'multiselect'
  | 'autocomplete'
  | 'radio'
  | 'checkbox'
  | 'checkboxgroup'
  | 'switch'
  | 'date'
  | 'time'
  | 'datetime'
  | 'file'
  | 'signature'
  | 'rating'
  | 'slider'
  | 'color'
  | 'hidden'
  | 'heading'
  | 'paragraph'
  | 'divider'
  | 'group'
  | 'subform'
  | 'repeater'

export type ConditionOperator =
  | 'equals'
  | 'notEquals'
  | 'contains'
  | 'notContains'
  | 'empty'
  | 'notEmpty'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'in'

export interface ConditionRule {
  field: string
  operator: ConditionOperator
  value?: unknown
}

export interface ConditionGroup {
  logic: 'and' | 'or'
  rules: ConditionRule[]
}

export interface ElementConditions {
  visible?: ConditionGroup
  enabled?: ConditionGroup
}

export interface ValidationRules {
  required?: boolean
  min?: number | null
  max?: number | null
  minLength?: number | null
  maxLength?: number | null
  pattern?: string
  patternMessage?: string
  mask?: string
  /** JS function body receiving (value, data). Return true for valid, or a string error message. */
  custom?: string
  requiredMessage?: string
}

export interface OptionItem {
  label: string
  value: string | number | boolean
}

export interface ApiOptionsSource {
  /** URL; may contain {{fieldName}} placeholders that make the dropdown dependent. */
  url: string
  method?: 'GET' | 'POST'
  headers?: Record<string, string>
  /** Dot path to the array inside the response. Empty = response itself. */
  itemsPath?: string
  labelKey?: string
  valueKey?: string
}

export interface OptionsSource {
  mode: 'static' | 'api' | 'library'
  items: OptionItem[]
  api?: ApiOptionsSource
  libraryId?: string
}

export interface ElementAppearance {
  labelColor?: string
  textColor?: string
  backgroundColor?: string
  fontSize?: number | null
  hideLabel?: boolean
  cssClass?: string
}

export interface FormElement {
  id: string
  type: ElementType
  name: string
  label: string
  placeholder?: string
  help?: string
  defaultValue?: unknown
  /** Column width on a 12 column grid. */
  columns?: number
  readonly?: boolean
  validation?: ValidationRules
  conditions?: ElementConditions
  options?: OptionsSource
  appearance?: ElementAppearance
  /** Type specific properties (rows, accept, length, step, ...). */
  props?: Record<string, any>
  /** Children for group / subform / repeater. */
  children?: FormElement[]
}

export interface FormPage {
  id: string
  title: string
  description?: string
  elements: FormElement[]
  conditions?: { visible?: ConditionGroup }
}

export interface FormAppearance {
  primaryColor: string
  fontFamily: string
  labelPosition: 'top' | 'left'
  density: 'default' | 'comfortable' | 'compact'
  pageNavigation: 'steps' | 'tabs' | 'none'
  maxWidth: number | null
}

export interface FormSettings {
  published: boolean
  submitLabel: string
  successMessage: string
  defaultLocale: string
  locales: string[]
  embed: { enabled: boolean; allowedDomains: string[] }
  guestAccess: boolean
  startWorkflowOnSubmit: boolean
  workflowProcessKey: string
  appearance: FormAppearance
}

/** translations[locale][key] — key format: `<elementId|pageId|form>.<field>` e.g. `el_1.label`. */
export type FormTranslations = Record<string, Record<string, string>>

export interface FormSchema {
  id: string
  schemaVersion: 1
  title: string
  description?: string
  settings: FormSettings
  pages: FormPage[]
  translations: FormTranslations
  updatedAt?: string
}

export interface LibraryItem {
  id: string
  name: string
  kind: 'element' | 'options'
  description?: string
  element?: FormElement
  options?: OptionItem[]
}

export interface WorkflowDefinition {
  key: string
  name: string
}

export interface SchemaIssue {
  level: 'error' | 'warning'
  message: string
  elementId?: string
  pageId?: string
}

export interface AiGenerateResult {
  schema: Partial<FormSchema> & { pages: FormPage[] }
  workflow?: unknown
}

export type AiGenerateFn = (prompt: string, options: { withWorkflow: boolean }) => Promise<AiGenerateResult>

export type OptionsFetcher = (
  request: { url: string; method: 'GET' | 'POST'; headers?: Record<string, string>; body?: unknown }
) => Promise<unknown>

export interface SubmitPayload {
  formId: string
  data: Record<string, any>
  locale: string
  submittedAt: string
  workflow: { start: boolean; processKey: string } | null
}
