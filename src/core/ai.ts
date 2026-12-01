import type { AiConfig, AiGenerateFn, AiProviderPreset, ElementType, FormElement, FormPage, OptionItem } from '../types'
import { elementDefinitions } from './registry'
import { createElement, uid } from './schema'

/** OpenAI-compatible providers (all expose `POST {baseUrl}/chat/completions` and `GET {baseUrl}/models`). */
export const aiProviders: AiProviderPreset[] = [
  {
    id: 'openai',
    name: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    models: ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini', 'gpt-4.1'],
    keyUrl: 'https://platform.openai.com/api-keys'
  },
  {
    id: 'gemini',
    name: 'Google Gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    models: ['gemini-2.0-flash', 'gemini-1.5-pro', 'gemini-1.5-flash'],
    keyUrl: 'https://aistudio.google.com/app/apikey'
  },
  {
    id: 'groq',
    name: 'Groq',
    baseUrl: 'https://api.groq.com/openai/v1',
    models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
    keyUrl: 'https://console.groq.com/keys'
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    baseUrl: 'https://openrouter.ai/api/v1',
    models: ['openai/gpt-4o-mini', 'anthropic/claude-3.5-sonnet', 'google/gemini-2.0-flash-001', 'meta-llama/llama-3.3-70b-instruct'],
    keyUrl: 'https://openrouter.ai/keys'
  },
  {
    id: 'ollama',
    name: 'Ollama (local)',
    baseUrl: 'http://localhost:11434/v1',
    models: ['llama3.1', 'qwen2.5', 'mistral'],
    keyOptional: true
  },
  { id: 'custom', name: 'Custom (OpenAI-compatible)', baseUrl: '', models: [], keyOptional: true }
]

export function defaultAiConfig(): AiConfig {
  return { provider: 'openai', baseUrl: aiProviders[0].baseUrl, model: aiProviders[0].models[0], apiKey: '', rememberKey: false }
}

const trimUrl = (u: string) => u.trim().replace(/\/+$/, '')

function authHeaders(config: AiConfig): Record<string, string> {
  const h: Record<string, string> = { 'Content-Type': 'application/json' }
  if (config.apiKey) h.Authorization = `Bearer ${config.apiKey}`
  return h
}

async function readError(res: Response): Promise<string> {
  let detail = ''
  try {
    const body = await res.json()
    detail = body?.error?.message || body?.message || JSON.stringify(body)
  } catch {
    detail = res.statusText
  }
  return `AI request failed (${res.status}): ${detail}`
}

/** Lists model ids from an OpenAI-compatible `/models` endpoint. */
export async function listAiModels(config: AiConfig): Promise<string[]> {
  const res = await fetch(`${trimUrl(config.baseUrl)}/models`, { headers: authHeaders(config) })
  if (!res.ok) throw new Error(await readError(res))
  const body = await res.json()
  const list: any[] = Array.isArray(body) ? body : body?.data || body?.models || []
  return list
    .map((m) => (typeof m === 'string' ? m : m?.id || m?.name))
    .filter(Boolean)
    .map((id: string) => id.replace(/^models\//, ''))
    .sort()
}

const SUPPORTED_TYPES = elementDefinitions.map((d) => d.type)

export const AI_SYSTEM_PROMPT = `You design web forms. Reply with ONLY a JSON object, no markdown, in this shape:
{"title": string, "description": string, "pages": [{"title": string, "description": string, "elements": Element[]}]}
Element = {"type": one of ${SUPPORTED_TYPES.map((t) => `"${t}"`).join(', ')},
 "name": snake_case data key unique in its scope, "label": string, "placeholder"?: string, "help"?: string,
 "columns"?: 1-12 grid width (use 6 to put two fields side by side),
 "validation"?: {"required"?: boolean, "min"?: number, "max"?: number, "minLength"?: number, "maxLength"?: number, "pattern"?: regex string, "patternMessage"?: string, "mask"?: string using # for digit},
 "options"?: [{"label": string, "value": string}] (required for select, multiselect, autocomplete, radio, checkboxgroup),
 "conditions"?: {"visible": {"logic": "and"|"or", "rules": [{"field": other field name, "operator": "equals"|"notEquals"|"contains"|"empty"|"notEmpty"|"gt"|"lt", "value": any}]}},
 "children"?: Element[] (only for "group", "subform" and "repeater")}
Use "heading" and "paragraph" for section titles and text. Use "repeater" for repeatable rows. Split long forms into several pages.`

function extractJson(text: string): any {
  const cleaned = text.replace(/```(?:json)?/gi, '').trim()
  try {
    return JSON.parse(cleaned)
  } catch {
    const start = cleaned.indexOf('{')
    const end = cleaned.lastIndexOf('}')
    if (start >= 0 && end > start) return JSON.parse(cleaned.slice(start, end + 1))
    throw new Error('The AI response was not valid JSON.')
  }
}

const slug = (s: string) =>
  String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')

function toOptions(raw: unknown): OptionItem[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map((o: any) => (typeof o === 'string' ? { label: o, value: slug(o) || o } : { label: String(o?.label ?? o?.value ?? ''), value: o?.value ?? slug(o?.label) }))
    .filter((o) => o.label)
}

/** Turns loosely structured AI output into valid form elements (unknown types become text fields). */
export function sanitizeAiElements(raw: unknown): FormElement[] {
  if (!Array.isArray(raw)) return []
  const used = new Set<string>()
  return raw
    .filter((r) => r && typeof r === 'object')
    .map((r: any) => {
      const type: ElementType = SUPPORTED_TYPES.includes(r.type) ? r.type : 'text'
      const el = createElement(type)
      let name = slug(r.name || r.label) || uid(type)
      while (used.has(name)) name = `${name}_${used.size}`
      used.add(name)
      el.name = name
      if (r.label) el.label = String(r.label)
      if (r.placeholder) el.placeholder = String(r.placeholder)
      if (r.help) el.help = String(r.help)
      const cols = Number(r.columns)
      if (cols >= 1 && cols <= 12) el.columns = Math.round(cols)
      if (r.validation && typeof r.validation === 'object') el.validation = { ...el.validation, ...r.validation }
      if (r.conditions?.visible?.rules?.length) el.conditions = { visible: r.conditions.visible }
      if (el.options) {
        const items = toOptions(Array.isArray(r.options) ? r.options : r.options?.items)
        if (items.length) el.options = { mode: 'static', items }
      }
      if (el.children) el.children = sanitizeAiElements(r.children)
      return el
    })
}

/** Creates an `AiGenerateFn` that calls an OpenAI-compatible chat completions API. */
export function createAiGenerator(config: AiConfig): AiGenerateFn {
  return async (prompt) => {
    if (!trimUrl(config.baseUrl)) throw new Error('Set the AI API URL first.')
    if (!config.model) throw new Error('Select a model first.')
    const res = await fetch(`${trimUrl(config.baseUrl)}/chat/completions`, {
      method: 'POST',
      headers: authHeaders(config),
      body: JSON.stringify({
        model: config.model,
        temperature: 0.2,
        messages: [
          { role: 'system', content: AI_SYSTEM_PROMPT },
          { role: 'user', content: prompt }
        ]
      })
    })
    if (!res.ok) throw new Error(await readError(res))
    const body = await res.json()
    const content: string = body?.choices?.[0]?.message?.content ?? ''
    if (!content) throw new Error('The AI returned an empty response.')
    const json = extractJson(content)
    const pages: FormPage[] = (Array.isArray(json.pages) ? json.pages : [{ title: json.title, elements: json.elements }])
      .map((p: any) => ({ id: uid('page'), title: String(p?.title || 'Page'), description: p?.description || '', elements: sanitizeAiElements(p?.elements) }))
      .filter((p: FormPage) => p.elements.length)
    if (!pages.length) throw new Error('The AI did not return any fields. Try a more detailed description.')
    return { schema: { title: json.title || undefined, description: json.description || undefined, pages } }
  }
}
