import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { loadLang } from '@/i18n'

await loadLang()
const { default: App } = await import('./App')
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
