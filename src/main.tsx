import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { loadLang } from '@/i18n'

// Сайт жаңарғанда ескі бөліктері жойылады: ашық тұрған бет таппай қалса, өзі бір рет жаңарады
addEventListener('vite:preloadError', () => { const k = 'genius-lab-reload', t = Number(sessionStorage.getItem(k)); if (Date.now() - t > 60000) { sessionStorage.setItem(k, String(Date.now())); location.reload() } })

await loadLang()
const { default: App } = await import('./App')
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
