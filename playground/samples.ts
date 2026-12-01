import type { FormElement, FormSchema, LibraryItem, WorkflowDefinition, AiGenerateFn } from '../src'
import { createEmptySchema, normalizeSchema } from '../src'

let n = 0
const id = () => `demo_${++n}`
const opts = (...labels: string[]) => ({
  mode: 'static' as const,
  items: labels.map((l) => ({ label: l, value: l.toLowerCase().replace(/[^a-z0-9]+/g, '_') }))
})
function f(type: FormElement['type'], name: string, label: string, extra: Partial<FormElement> = {}): FormElement {
  return { id: id(), type, name, label, columns: 12, props: {}, ...extra }
}

export function simpleSchema(): FormSchema {
  const s = createEmptySchema('Contact us')
  s.description = 'We usually reply within one business day.'
  s.settings.published = true
  s.settings.guestAccess = true
  s.pages[0].elements = [
    f('text', 'first_name', 'First name', { columns: 6, validation: { required: true } }),
    f('text', 'last_name', 'Last name', { columns: 6 }),
    f('email', 'email', 'Email', { columns: 6, validation: { required: true }, placeholder: 'you@example.com' }),
    f('phone', 'phone', 'Phone', { columns: 6, validation: { mask: '(###) ###-####' }, placeholder: '(555) 123-4567' }),
    f('radio', 'topic', 'Topic', { options: opts('Sales', 'Support', 'Other'), props: { inline: true }, validation: { required: true } }),
    f('text', 'other_topic', 'Please specify', {
      conditions: { visible: { logic: 'and', rules: [{ field: 'topic', operator: 'equals', value: 'other' }] } },
      validation: { required: true }
    }),
    f('textarea', 'message', 'Message', { validation: { required: true, minLength: 10 }, props: { rows: 4, counter: true } }),
    f('checkbox', 'agree', 'I agree to the privacy policy', { validation: { required: true, requiredMessage: 'Please accept the policy' } })
  ]
  return s
}

export function devSchema(): FormSchema {
  const s = createEmptySchema('Job application')
  s.description = 'Multi-page form showing conditions, API dropdowns, repeaters, subforms and a signature.'
  s.settings.published = true
  s.settings.locales = ['en', 'hi']
  s.settings.startWorkflowOnSubmit = true
  s.settings.workflowProcessKey = 'hiring-process'
  s.pages = [
    {
      id: 'page_personal',
      title: 'Personal details',
      description: 'Tell us about yourself',
      elements: [
        f('heading', 'h_personal', 'About you', { props: { level: 3 } }),
        f('text', 'full_name', 'Full name', { columns: 8, validation: { required: true } }),
        f('date', 'dob', 'Date of birth', { columns: 4 }),
        f('email', 'email', 'Email', { columns: 6, validation: { required: true } }),
        f('phone', 'phone', 'Phone', { columns: 6, validation: { mask: '+## ##### #####' } }),
        f('subform', 'address', 'Address', {
          children: [
            f('text', 'street', 'Street', { validation: { required: true } }),
            f('text', 'city', 'City', { columns: 6, validation: { required: true } }),
            f('text', 'zip', 'PIN code', { columns: 6, validation: { pattern: '^\\d{6}$', patternMessage: '6 digits' } })
          ]
        }),
        f('file', 'photo', 'Photo', { props: { accept: 'image/*', maxSizeKb: 1024 } })
      ]
    },
    {
      id: 'page_role',
      title: 'Role',
      elements: [
        f('select', 'category', 'Product category (API)', {
          columns: 6,
          help: 'Loaded from dummyjson.com',
          options: {
            mode: 'api',
            items: [],
            api: { url: 'https://dummyjson.com/products/categories', method: 'GET', itemsPath: '', labelKey: 'name', valueKey: 'slug' }
          },
          validation: { required: true }
        }),
        f('select', 'product', 'Product (depends on category)', {
          columns: 6,
          options: {
            mode: 'api',
            items: [],
            api: {
              url: 'https://dummyjson.com/products/category/{{category}}?select=title&limit=100',
              method: 'GET',
              itemsPath: 'products',
              labelKey: 'title',
              valueKey: 'id'
            }
          }
        }),
        f('multiselect', 'skills', 'Skills', { options: opts('Vue', 'React', 'TypeScript', 'Node', 'Design'), props: { chips: true }, validation: { min: 1 } }),
        f('slider', 'experience', 'Years of experience', { props: { minValue: 0, maxValue: 30, step: 1, thumbLabel: true }, defaultValue: 2 }),
        f('switch', 'has_previous', 'I have previous employers'),
        f('repeater', 'employers', 'Previous employers', {
          conditions: { visible: { logic: 'and', rules: [{ field: 'has_previous', operator: 'equals', value: true }] } },
          props: { minRows: 1, maxRows: 5, addLabel: 'Add employer' },
          children: [
            f('text', 'company', 'Company', { validation: { required: true } }),
            f('number', 'years', 'Years', { validation: { min: 0, max: 50 } })
          ]
        })
      ]
    },
    {
      id: 'page_finish',
      title: 'Finish',
      elements: [
        f('rating', 'interest', 'How excited are you?', { props: { length: 5 } }),
        f('textarea', 'cover', 'Cover letter', {
          validation: { custom: "if (value && value.split(/\\s+/).length < 5) return 'Write at least 5 words'\nreturn true" }
        }),
        f('signature', 'signature', 'Signature', { validation: { required: true }, props: { height: 160 } })
      ]
    }
  ]
  const el = (name: string) => s.pages.flatMap((p) => p.elements).find((e) => e.name === name)!
  s.translations = {
    hi: {
      'form.title': 'नौकरी आवेदन',
      'form.submitLabel': 'जमा करें',
      'page_personal.title': 'व्यक्तिगत विवरण',
      'page_role.title': 'भूमिका',
      'page_finish.title': 'समाप्त',
      [`${el('full_name').id}.label`]: 'पूरा नाम',
      [`${el('email').id}.label`]: 'ईमेल',
      [`${el('signature').id}.label`]: 'हस्ताक्षर'
    }
  }
  return normalizeSchema(s)
}

export const sampleWorkflows: WorkflowDefinition[] = [
  { key: 'hiring-process', name: 'Hiring process (BPMN)' },
  { key: 'support-ticket', name: 'Support ticket triage' },
  { key: 'expense-approval', name: 'Expense approval' }
]

export const sampleLibrary: LibraryItem[] = [
  {
    id: 'lib_countries',
    name: 'Countries',
    kind: 'options',
    options: opts('India', 'United States', 'Germany', 'Japan', 'Brazil').items
  },
  {
    id: 'lib_address',
    name: 'Address block',
    kind: 'element',
    element: f('group', 'address_group', 'Address', {
      children: [f('text', 'street', 'Street'), f('text', 'city', 'City', { columns: 6 }), f('text', 'zip', 'ZIP', { columns: 6 })]
    })
  }
]

/** A fake AI generator for the demo — plug in your own LLM call in production. */
export const mockAi: AiGenerateFn = async (prompt, { withWorkflow }) => {
  await new Promise((r) => setTimeout(r, 700))
  const words = prompt.toLowerCase()
  const elements: FormElement[] = [f('text', 'full_name', 'Full name', { validation: { required: true } }), f('email', 'email', 'Email', { validation: { required: true } })]
  if (words.includes('phone')) elements.push(f('phone', 'phone', 'Phone'))
  if (words.includes('date') || words.includes('booking')) elements.push(f('date', 'date', 'Preferred date'))
  if (words.includes('rating') || words.includes('feedback')) elements.push(f('rating', 'rating', 'Rating', { props: { length: 5 } }))
  if (words.includes('file') || words.includes('cv') || words.includes('upload')) elements.push(f('file', 'attachment', 'Attachment'))
  if (words.includes('sign')) elements.push(f('signature', 'signature', 'Signature'))
  elements.push(f('textarea', 'comments', 'Comments'))
  return {
    schema: { title: prompt.slice(0, 60), pages: [{ id: id(), title: 'Generated', elements }] },
    workflow: withWorkflow ? { key: 'generated-process', steps: ['Submit', 'Review', 'Approve'] } : undefined
  }
}
