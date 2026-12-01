import { mount } from 'svelte'
import '@fontsource/fredoka/400.css'
import '@fontsource/fredoka/600.css'
import './app/theme.css'
import App from './App.svelte'

const app = mount(App, {
  target: document.getElementById('app')!,
})

export default app

if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(() => {})
