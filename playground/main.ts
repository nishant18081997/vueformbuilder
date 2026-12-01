import { createApp } from 'vue'
import { createVuetify } from 'vuetify'
import 'vuetify/styles'
import '@mdi/font/css/materialdesignicons.css'
import VueFormBuilder from '../src'
import App from './App.vue'

const vuetify = createVuetify({
  theme: {
    defaultTheme: 'light',
    themes: {
      light: { dark: false, colors: { primary: '#6366f1', background: '#e8edf4', surface: '#e8edf4' } },
      dark: { dark: true, colors: { primary: '#818cf8', background: '#272b34', surface: '#272b34' } }
    }
  }
})

createApp(App).use(vuetify).use(VueFormBuilder).mount('#app')
