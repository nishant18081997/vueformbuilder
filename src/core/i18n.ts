import type { FormSchema } from '../types'
import { allElements } from './schema'
import { getDefinition } from './registry'

export interface TranslatableEntry {
  key: string
  source: string
  context: string
}

/** Lists every translatable string in a schema with its default-language text. */
export function translatableEntries(schema: FormSchema): TranslatableEntry[] {
  const out: TranslatableEntry[] = []
  const push = (key: string, source: string | undefined, context: string) => {
    if (source) out.push({ key, source, context })
  }
  push('form.title', schema.title, 'Form')
  push('form.description', schema.description, 'Form')
  push('form.submitLabel', schema.settings.submitLabel, 'Form')
  push('form.successMessage', schema.settings.successMessage, 'Form')
  for (const page of schema.pages) {
    push(`${page.id}.title`, page.title, 'Page')
    push(`${page.id}.description`, page.description, 'Page')
  }
  for (const el of allElements(schema)) {
    const ctx = `${getDefinition(el.type).title} · ${el.name}`
    push(`${el.id}.label`, el.label, ctx)
    push(`${el.id}.placeholder`, el.placeholder, ctx)
    push(`${el.id}.help`, el.help, ctx)
    push(`${el.id}.requiredMessage`, el.validation?.requiredMessage, ctx)
    push(`${el.id}.patternMessage`, el.validation?.patternMessage, ctx)
    if (el.type === 'paragraph') push(`${el.id}.text`, el.props?.text, ctx)
    if (el.options?.mode === 'static')
      el.options.items.forEach((o) => push(`${el.id}.option.${o.value}`, o.label, ctx))
  }
  return out
}

export function createTranslator(schema: FormSchema, locale: string) {
  const dict = locale === schema.settings.defaultLocale ? undefined : schema.translations?.[locale]
  return (key: string, fallback: string): string => (dict?.[key] ? dict[key] : fallback)
}
