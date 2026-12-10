# @ncvihan/vue-form-builder

[![npm version](https://img.shields.io/npm/v/@ncvihan/vue-form-builder)](https://www.npmjs.com/package/@ncvihan/vue-form-builder)
[![npm downloads](https://img.shields.io/npm/dm/@ncvihan/vue-form-builder)](https://www.npmjs.com/package/@ncvihan/vue-form-builder)
[![license](https://img.shields.io/npm/l/@ncvihan/vue-form-builder)](https://github.com/nishant18081997/vueformbuilder#license)

Drag-and-drop **Form Builder** and **Form Viewer** for Vue 3 + Vuetify 3, styled with a clean theme (light and dark). Design forms visually, preview them, and render them anywhere in your app. Saving is up to you: the components emit the JSON schema and the submitted data.

- **Builder layout:** Elements and Tree on the left; the form canvas in the middle; Element, Page and Form settings on the right.
- **Elements:** 29 types, including:
  - text, number, email, phone and URL inputs
  - dropdowns, multi-select and autocomplete
  - radios and checkboxes
  - date, time and date-time
  - file upload, signature pad, rating, slider and colour
  - layout elements: headings, paragraphs and dividers
  - groups, subforms and repeating tables
- **Conditional logic:** show or hide pages and fields, and enable or disable inputs.
- **Validation:** required, min/max, length, regex patterns, input masks and custom scripts.
- **Dynamic options:** load options from an API, and chain dependent dropdowns.
- **Editing tools:** undo/redo, schema issue inspector, JSON edit/import/export, translations and live preview on different device sizes.
- **Publishing:** publish/draft status, guest access, embed snippets and an option to start a workflow on submit.
- **AI form generation:** describe a form and generate it with any OpenAI-compatible API. Users pick the provider, model and API key in the AI dialog.

## Install

```bash
npm i @ncvihan/vue-form-builder vuetify @mdi/font
```

```ts
// main.ts
import { createApp } from 'vue'
import { createVuetify } from 'vuetify'
import 'vuetify/styles'
import '@mdi/font/css/materialdesignicons.css'
import '@ncvihan/vue-form-builder/style.css'
import VueFormBuilder from '@ncvihan/vue-form-builder'
import App from './App.vue'

createApp(App).use(createVuetify()).use(VueFormBuilder).mount('#app')
```

The plugin registers the `FormBuilder` and `FormViewer` components (also available as `VfbFormBuilder` and `VfbFormViewer`). You can import them individually instead:

```ts
import { FormBuilder, FormViewer } from '@ncvihan/vue-form-builder'
```

Tailwind utilities are bundled with a `tw:` prefix and without preflight, so the library doesn't change your app's styles.

## Form Builder

```vue
<template>
  <FormBuilder
    v-model="schema"
    :workflows="[{ key: 'hiring', name: 'Hiring process' }]"
    height="100vh"
    @save="onSave"
  />
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { createEmptySchema, type FormSchema, type SchemaIssue } from '@ncvihan/vue-form-builder'

const schema = ref<FormSchema>(createEmptySchema('My form'))

async function onSave(schema: FormSchema, issues: SchemaIssue[]) {
  await fetch('/api/forms', { method: 'POST', body: JSON.stringify(schema) })
}
</script>
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `modelValue` | `FormSchema` | empty form | The form schema (`v-model`). |
| `workflows` | `WorkflowDefinition[]` | `[]` | Processes offered under **Start workflow on submit**. |
| `ai` | `boolean` | `true` | Shows the **Generate with AI** button. |
| `aiConfig` | `Partial<AiConfig>` | OpenAI preset | Initial AI settings: `{ provider, baseUrl, model, apiKey, rememberKey }`. Users can change them in the dialog. |
| `aiStorageKey` | `string` | `'vfb-ai-config'` | `localStorage` key for the user's AI settings. Set to `''` to turn persistence off. |
| `aiGenerate` | `AiGenerateFn` | – | Optional custom generator, e.g. your own backend proxy. Takes `(prompt)` and returns `{ schema }`. When set, the dialog hides the connection settings. |
| `dark` | `boolean` | `false` | Dark theme (`v-model:dark`). |
| `height` | `string` | `'100vh'` | Height of the builder. |
| `embedBaseUrl` | `string` | – | Base URL used to build the iframe embed snippet. |
| `fetcher` | `OptionsFetcher` | `fetch` | Custom HTTP client for API options, e.g. to add auth headers. |
| `saveLabel` | `string` | `'Save'` | Text on the Save button. |

**Events:**
- `update:modelValue`
- `update:dark`
- `save(schema, issues)`
- `preview-submit(payload)`

**Exposed methods:** `getSchema()`, `setSchema(schema)`, `save()`, `store`.

**Keyboard shortcuts:**
- Undo: `Ctrl/Cmd+Z`
- Redo: `Ctrl/Cmd+Shift+Z` or `Ctrl+Y`
- Delete the selected element: `Delete`
- Deselect: `Esc`

### AI form generation

The AI dialog has an **AI settings** section where the user chooses:
- **Provider:** OpenAI, Google Gemini, Groq, OpenRouter, Ollama (local) or any custom OpenAI-compatible URL.
- **Model:** pick from the list, type one, or load the provider's models with the refresh button.
- **API key:** paste it, or follow **Create an API key** to the provider's key page.

The builder calls `{baseUrl}/chat/completions` directly from the browser. The API key is kept in `localStorage` only when **Remember key on this device** is checked; otherwise it lasts for the browser session. In production, use a restricted key or pass `aiGenerate` to call the model through your backend:

```ts
const aiGenerate: AiGenerateFn = async (prompt) => {
  const res = await fetch('/api/generate-form', { method: 'POST', body: JSON.stringify({ prompt }) })
  return { schema: await res.json() } // { title, pages: [...] }
}
```

The helpers `aiProviders`, `createAiGenerator(config)`, `listAiModels(config)`, `sanitizeAiElements(raw)` and `AI_SYSTEM_PROMPT` are exported for server-side use. For Ollama, set `OLLAMA_ORIGINS` so the browser can reach it.

## Form Viewer

```vue
<FormViewer
  :schema="schema"
  v-model="data"
  locale="en"
  :submit-handler="(payload) => api.post('/submissions', payload)"
  @start-workflow="({ processKey, data }) => bpmn.start(processKey, data)"
/>
```

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `schema` | `FormSchema` | – | The form to render. |
| `modelValue` | `object` | – | The form data (`v-model`). |
| `locale` | `string` | the form's default | Language to display. |
| `dark`, `readonly` | `boolean` | `false` | Theme and read-only mode. |
| `fetcher` | `OptionsFetcher` | `fetch` | HTTP client for API options. |
| `requirePublished` | `boolean` | `false` | Show a notice instead of the form when it isn't published. |
| `isGuest` | `boolean` | `false` | Block the form when the user is a guest and guest access is off. |
| `excludeHidden` | `boolean` | `true` | Leave hidden fields out of the submitted data. |
| `submitHandler` | `(payload) => Promise` | – | Called on submit. If it throws, the error is shown and the form stays open. |
| `keepFormAfterSubmit` | `boolean` | `false` | Keep the form on screen instead of showing the success message. |
| `hideTitle`, `hideActions`, `embedded` | `boolean` | `false` | Layout options. |

**Events:**
- `update:modelValue`
- `submit(payload: SubmitPayload)`: `{ formId, data, locale, submittedAt, workflow }`
- `start-workflow({ processKey, formId, data })`
- `page-change`
- `validation-error`

**Exposed methods:** `validate()`, `submit()`, `reset()`, `goToPage(i)`, `data`.

### Data shape

- Each field is stored under its `name`.
- A **group** only affects layout: its fields are stored on the parent object.
- A **subform** stores its fields in a nested object, `data[name]`.
- A **repeater** stores an array of row objects.

## Schema reference

```ts
interface FormSchema {
  id: string
  schemaVersion: 1
  title: string
  description?: string
  settings: FormSettings // published, submitLabel, successMessage, locales, embed, guestAccess, workflow, appearance
  pages: FormPage[]      // { id, title, description?, elements, conditions?: { visible } }
  translations: Record<string /* locale */, Record<string /* key */, string>>
}

interface FormElement {
  id: string
  type: ElementType
  name: string
  label: string
  placeholder?: string
  help?: string
  defaultValue?: unknown
  columns?: number // 1–12 grid columns
  readonly?: boolean
  validation?: { required, min, max, minLength, maxLength, pattern, patternMessage, mask, custom, requiredMessage }
  conditions?: { visible?: ConditionGroup; enabled?: ConditionGroup }
  options?: { mode: 'static' | 'api'; items; api? }
  appearance?: { labelColor, textColor, backgroundColor, fontSize, hideLabel, cssClass }
  props?: Record<string, any> // type-specific properties (rows, max stars, accept, …)
  children?: FormElement[]    // group / subform / repeater
}
```

**Conditions:**
- A condition is `{ logic: 'and' | 'or', rules: [{ field, operator, value }] }`.
- Operators: `equals`, `notEquals`, `contains`, `notContains`, `empty`, `notEmpty`, `gt`, `gte`, `lt`, `lte`, `in`.
- Inside a subform or repeater, `field` refers to fields in the same scope first, then to top-level fields.

**Masks:**
- `#` matches a digit, `A` a letter, and `*` a letter or digit.
- Escape a character with `\`. Any other character is inserted as-is.
- Example: `(###) ###-####`.

**Custom validation:** the script is the body of a function `(value, data)`. Return `true` (or nothing) when the value is valid, or return an error message:

```js
if (value && value.length < 3) return 'Too short'
```

> ⚠️ Custom scripts run with `new Function` in the browser. Treat them like code: only let trusted designers edit forms, and always validate again on the server.

**API options:**
- Settings: `url`, `method`, `headers`, `itemsPath` (e.g. `data.items`), `labelKey` and `valueKey`.
- Put `{{fieldName}}` in the URL to make a dropdown depend on another field. It reloads when that field changes. Example:

```
https://dummyjson.com/products/category/{{category}}?select=title
```

## Server-side validation

The same engine runs in Node, so you can validate submissions on the server without trusting the browser:

```ts
import { validateForm, pruneHiddenValues } from '@ncvihan/vue-form-builder'

const clean = pruneHiddenValues(schema, body.data)
const { valid, errors } = validateForm(schema, clean, body.locale) // errors: { 'address.city': '…', 'employers.0.company': '…' }
```

You can also use `inspectSchema`, `evaluateConditions`, `applyMask`, `createTranslator`, `loadOptions`, `createElement` and `normalizeSchema`.

## Development

```bash
npm install
npm run dev        # playground: Builder + Viewer demo with Simple/Dev samples
npm test           # unit tests
npm run typecheck
npm run build      # outputs dist/ (ESM + CJS + CSS + d.ts)
```

## Support and contact

I build and maintain this library on my own, so your feedback and help are very welcome. Feel free to email me directly about:

- **Integration issues:** any problem or question about using the library in your app.
- **Bugs:** anything that doesn't work as expected.
- **Upgrades and feature requests:** new field types, new settings or any other change.
- **Collaboration:** if you'd like to fix bugs or add features, I'd be happy to add you as a collaborator.

**Nishant Choudhary** · [ncvihan1@gmail.com](mailto:ncvihan1@gmail.com)

You can also [open an issue on GitHub](https://github.com/nishant18081997/vueformbuilder/issues).

## License

MIT
