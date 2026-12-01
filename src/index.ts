import type { App, Plugin } from 'vue'
import './styles/index.css'
import FormBuilder from './components/builder/FormBuilder.vue'
import FormViewer from './components/viewer/FormViewer.vue'
import SignaturePad from './components/fields/SignaturePad.vue'

export { FormBuilder, FormViewer, SignaturePad }

export * from './types'
export {
  createEmptySchema,
  normalizeSchema,
  createElement,
  cloneElement,
  findElement,
  allElements,
  walkElements,
  buildInitialData,
  uid
} from './core/schema'
export { elementDefinitions, elementCategories, getDefinition } from './core/registry'
export type { ElementDefinition, PropDef, ElementCategory } from './core/registry'
export { evaluateConditions, evaluateRule, createResolver, operatorLabels } from './core/conditions'
export { validateValue, compileCustomValidator } from './core/validation'
export { validateForm, validateElements, visiblePages, pruneHiddenValues } from './core/form'
export type { ErrorMap } from './core/form'
export { inspectSchema } from './core/inspect'
export { applyMask, isMaskComplete } from './core/mask'
export { translatableEntries, createTranslator } from './core/i18n'
export type { TranslatableEntry } from './core/i18n'
export { aiProviders, defaultAiConfig, listAiModels, createAiGenerator, sanitizeAiElements, AI_SYSTEM_PROMPT } from './core/ai'
export { loadOptions, mapApiItems, resolveUrl, apiDependencies, defaultFetcher } from './core/options'

/** Registers <FormBuilder> and <FormViewer> globally (also as <VfbFormBuilder>/<VfbFormViewer>). */
export const VueFormBuilder: Plugin = {
  install(app: App) {
    app.component('FormBuilder', FormBuilder)
    app.component('FormViewer', FormViewer)
    app.component('VfbFormBuilder', FormBuilder)
    app.component('VfbFormViewer', FormViewer)
  }
}

export default VueFormBuilder
