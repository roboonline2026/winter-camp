import { createRoot } from 'react-dom/client'
import { Player } from '@/engine/game/Player'

/** Жүктелген ойын файлының кіру нүктесі: vite.player.config.ts оны бір файлға жинайды */
const { doc, assets } = JSON.parse(document.getElementById('data')!.textContent!)
createRoot(document.getElementById('game')!).render(<Player doc={doc} assets={assets} fill />)
