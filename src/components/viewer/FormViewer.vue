<template>
  <v-theme-provider :theme="dark ? 'dark' : 'light'">
    <div
      class="vfb-root vfb-viewer vfb-form-container"
      :class="{ 'vfb-dark': dark, 'tw:p-4 tw:sm:p-6': !embedded }"
      :style="rootStyle"
    >
      <div class="vfb-neu tw:mx-auto tw:p-6 tw:sm:p-8" :style="{ maxWidth: appearance.maxWidth ? `${appearance.maxWidth}px` : undefined }">
        <!-- Access gates -->
        <div v-if="blockedMessage" class="tw:text-center tw:py-10">
          <v-icon icon="mdi-lock-outline" size="42" class="vfb-muted" />
          <p class="tw:mt-3 tw:font-semibold">{{ blockedMessage }}</p>
        </div>

        <!-- Success -->
        <div v-else-if="submitted && !keepFormAfterSubmit" class="tw:text-center tw:py-10">
          <div class="vfb-neu-sm tw:inline-grid tw:place-items-center tw:w-16 tw:h-16 tw:rounded-full!">
            <v-icon icon="mdi-check-bold" size="32" :color="appearance.primaryColor" />
          </div>
          <p class="tw:mt-5 tw:text-lg tw:font-semibold">{{ t('form.successMessage', normalized.settings.successMessage) }}</p>
          <button type="button" class="vfb-btn tw:mt-5" @click="reset()"><v-icon icon="mdi-restart" size="18" /> Submit another response</button>
        </div>

        <form v-else novalidate @submit.prevent="submit()">
          <header v-if="!hideTitle && (normalized.title || normalized.description)" class="tw:mb-6">
            <h2 class="tw:text-2xl tw:font-bold tw:m-0">{{ t('form.title', normalized.title) }}</h2>
            <p v-if="normalized.description" class="vfb-muted tw:mt-2 tw:mb-0">{{ t('form.description', normalized.description) }}</p>
          </header>

          <!-- Page navigation -->
          <nav v-if="pages.length > 1 && appearance.pageNavigation !== 'none'" class="tw:mb-6" aria-label="Form pages">
            <div v-if="appearance.pageNavigation === 'steps'" class="vfb-steps">
              <button
                v-for="(p, i) in pages"
                :key="p.id"
                type="button"
                class="vfb-step"
                :class="{ 'is-active': i === pageIndex, 'is-done': i < pageIndex }"
                @click="goToPage(i)"
              >
                <span class="vfb-step-num">
                  <v-icon v-if="i < pageIndex" icon="mdi-check" size="14" />
                  <template v-else>{{ i + 1 }}</template>
                </span>
                {{ t(`${p.id}.title`, p.title) }}
              </button>
            </div>
            <div v-else class="vfb-segment">
              <button v-for="(p, i) in pages" :key="p.id" type="button" :class="{ 'is-active': i === pageIndex }" @click="goToPage(i)">
                {{ t(`${p.id}.title`, p.title) }}
              </button>
            </div>
          </nav>

          <template v-if="currentPage">
            <div v-if="pages.length > 1 && appearance.pageNavigation === 'none'" class="tw:mb-4 tw:font-bold tw:text-lg">
              {{ t(`${currentPage.id}.title`, currentPage.title) }}
            </div>
            <p v-if="currentPage.description" class="vfb-muted tw:mt-0 tw:mb-5">{{ t(`${currentPage.id}.description`, currentPage.description) }}</p>
            <div class="vfb-grid">
              <ElementRenderer v-for="el in currentPage.elements" :key="el.id" :element="el" :model="data" prefix="" />
            </div>
          </template>
          <p v-else class="vfb-muted tw:text-center">This form has no visible pages.</p>

          <div v-if="submitError" class="vfb-error tw:mt-5 tw:text-sm">{{ submitError }}</div>

          <footer v-if="!hideActions" class="tw:flex tw:items-center tw:justify-between tw:gap-3 tw:mt-8">
            <button v-if="pageIndex > 0" type="button" class="vfb-btn" @click="prev"><v-icon icon="mdi-arrow-left" size="18" /> Back</button>
            <span v-else />
            <button v-if="pageIndex < pages.length - 1" type="button" class="vfb-btn is-primary" @click="next">
              Next <v-icon icon="mdi-arrow-right" size="18" />
            </button>
            <button v-else-if="!readonly" type="submit" class="vfb-btn is-primary" :disabled="submitting">
              <v-progress-circular v-if="submitting" indeterminate size="16" width="2" />
              <v-icon v-else icon="mdi-send" size="18" />
              {{ t('form.submitLabel', normalized.settings.submitLabel || 'Submit') }}
            </button>
          </footer>
        </form>
      </div>
    </div>
  </v-theme-provider>
</template>

<script setup lang="ts">
import { computed, provide, reactive, ref, toRef, watch } from 'vue'
import type { FormSchema, LibraryItem, OptionsFetcher, SubmitPayload } from '../../types'
import { buildInitialData, deepClone, normalizeSchema } from '../../core/schema'
import { createTranslator } from '../../core/i18n'
import { pruneHiddenValues, validateElements, validateForm, visiblePages, type ErrorMap } from '../../core/form'
import ElementRenderer from './ElementRenderer.vue'
import { viewerKey } from './context'

defineOptions({ name: 'FormViewer' })

const props = withDefaults(
  defineProps<{
    schema: FormSchema | Partial<FormSchema>
    modelValue?: Record<string, any>
    locale?: string
    dark?: boolean
    readonly?: boolean
    library?: LibraryItem[]
    /** Custom fetch for API-driven options (add auth headers, base URL, ...). */
    fetcher?: OptionsFetcher
    /** Block rendering unless the form is published. */
    requirePublished?: boolean
    /** The current visitor is not logged in; blocked unless the form allows guest access. */
    isGuest?: boolean
    /** Remove values of hidden fields from the submitted data. */
    excludeHidden?: boolean
    /** Async hook run on submit; throw to show an error and keep the form open. */
    submitHandler?: (payload: SubmitPayload) => unknown | Promise<unknown>
    keepFormAfterSubmit?: boolean
    hideTitle?: boolean
    hideActions?: boolean
    embedded?: boolean
  }>(),
  { excludeHidden: true, library: () => [] }
)

const emit = defineEmits<{
  'update:modelValue': [data: Record<string, any>]
  submit: [payload: SubmitPayload]
  'start-workflow': [payload: { processKey: string; formId: string; data: Record<string, any> }]
  'page-change': [index: number]
  'validation-error': [errors: ErrorMap]
}>()

const normalized = computed(() => normalizeSchema(props.schema as FormSchema))
const appearance = computed(() => normalized.value.settings.appearance)
const activeLocale = computed(() => props.locale || normalized.value.settings.defaultLocale)
const translator = computed(() => createTranslator(normalized.value, activeLocale.value))
const t = (k: string, f: string) => translator.value(k, f)

const data = reactive<Record<string, any>>({})
const touched = reactive<Record<string, boolean>>({})
const showAllErrors = ref(false)
const pageIndex = ref(0)
const submitted = ref(false)
const submitting = ref(false)
const submitError = ref('')
let lastEmitted = ''

function initData(source?: Record<string, any>) {
  for (const k of Object.keys(data)) delete data[k]
  Object.assign(data, deepClone(source || {}))
  for (const page of normalized.value.pages) buildInitialData(page.elements, data)
}
initData(props.modelValue)

watch(
  () => props.modelValue,
  (v) => {
    if (v && JSON.stringify(v) !== lastEmitted) initData(v)
  },
  { deep: true }
)
watch(
  () => JSON.stringify(normalized.value.pages),
  () => {
    for (const page of normalized.value.pages) buildInitialData(page.elements, data)
  }
)
watch(
  data,
  () => {
    lastEmitted = JSON.stringify(data)
    emit('update:modelValue', deepClone(data))
  },
  { deep: true, immediate: true }
)

const pages = computed(() => visiblePages(normalized.value, data))
const currentPage = computed(() => pages.value[Math.min(pageIndex.value, pages.value.length - 1)])
watch(pages, (p) => {
  if (pageIndex.value > p.length - 1) pageIndex.value = Math.max(0, p.length - 1)
})

const pageErrors = computed(() => (currentPage.value ? validateElements(currentPage.value.elements, data, t) : {}))
const allErrors = computed(() => validateForm(normalized.value, data, activeLocale.value).errors)

const blockedMessage = computed(() => {
  const s = normalized.value.settings
  if (props.requirePublished && !s.published) return 'This form is not published yet.'
  if (props.isGuest && !s.guestAccess) return 'Please sign in to fill in this form.'
  return ''
})

provide(viewerKey, {
  root: data,
  t: computed(() => t),
  library: toRef(props, 'library') as any,
  fetcher: props.fetcher,
  errors: allErrors,
  isErrorVisible: (path) => showAllErrors.value || !!touched[path],
  touch: (path) => {
    touched[path] = true
  },
  readonly: toRef(props, 'readonly') as any,
  appearance
})

const rootStyle = computed(() => ({
  '--vfb-primary': appearance.value.primaryColor,
  '--vfb-font': appearance.value.fontFamily
}))

function goToPage(i: number) {
  // Moving forward requires the current page to be valid.
  if (i > pageIndex.value && !validatePage()) return
  pageIndex.value = i
  showAllErrors.value = false
  emit('page-change', i)
}
function validatePage(): boolean {
  const errs = pageErrors.value
  if (Object.keys(errs).length) {
    showAllErrors.value = true
    emit('validation-error', errs)
    return false
  }
  return true
}
function next() {
  goToPage(pageIndex.value + 1)
}
function prev() {
  goToPage(pageIndex.value - 1)
}

/** Validates everything; jumps to the first page with an error. */
function validate(): { valid: boolean; errors: ErrorMap } {
  const result = validateForm(normalized.value, data, activeLocale.value)
  if (!result.valid) {
    showAllErrors.value = true
    const firstBad = pages.value.findIndex((p) => Object.keys(validateElements(p.elements, data, t)).length)
    if (firstBad >= 0) pageIndex.value = firstBad
    emit('validation-error', result.errors)
  }
  return result
}

async function submit(): Promise<SubmitPayload | null> {
  submitError.value = ''
  if (props.readonly || !validate().valid) return null
  const s = normalized.value.settings
  const payloadData = props.excludeHidden ? pruneHiddenValues(normalized.value, data) : deepClone(data)
  const payload: SubmitPayload = {
    formId: normalized.value.id,
    data: payloadData,
    locale: activeLocale.value,
    submittedAt: new Date().toISOString(),
    workflow: s.startWorkflowOnSubmit && s.workflowProcessKey ? { start: true, processKey: s.workflowProcessKey } : null
  }
  submitting.value = true
  try {
    if (props.submitHandler) await props.submitHandler(payload)
    emit('submit', payload)
    if (payload.workflow) emit('start-workflow', { processKey: payload.workflow.processKey, formId: payload.formId, data: payloadData })
    submitted.value = true
    return payload
  } catch (e) {
    submitError.value = (e as Error)?.message || 'Submission failed'
    return null
  } finally {
    submitting.value = false
  }
}

function reset(values?: Record<string, any>) {
  initData(values)
  for (const k of Object.keys(touched)) delete touched[k]
  showAllErrors.value = false
  submitted.value = false
  pageIndex.value = 0
}

defineExpose({ validate, submit, reset, goToPage, data })
</script>
