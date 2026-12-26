import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Check, Download, Pencil } from 'lucide-react'
import { db } from '@/app/db'
import { useApp } from '@/app/store'
import { exportGame } from '@/engine/game/export'
import { Player } from '@/engine/game/Player'
import type { Assets, GameDoc } from '@/engine/game/types'
import { named, useAssets } from '@/engine/game/useAssets'
import { Empty, Loading } from '@/components/ui'

/** Ойынды бір файл етіп сақтау: шеберхана да, толық экран да қолданады */
export async function saveGameFile(doc: GameDoc, assets: Assets) {
  const url = URL.createObjectURL(await exportGame(named(doc, assets), assets)), a = document.createElement('a')
  a.href = url; a.download = `${doc.title.trim().replace(/[\\/:*?"<>|]+/g, ' ') || 'oiyn'}.html`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 4000)
}
export default function PlayGame() {
  const { id = '' } = useParams(), nav = useNavigate(), day = useSearchParams()[0].get('day'), assets = useAssets(), { settings, completeStep, activities } = useApp()
  const [doc, setDoc] = useState<GameDoc | null | undefined>(undefined), [note, setNote] = useState('')
  useEffect(() => { db.get(id).then((p) => setDoc(p?.data.kind === 'game' ? named(p.data.doc, assets) : null)).catch(() => setDoc(null)) }, [id, assets])
  if (doc === undefined) return <Loading text="Ойын ашылып жатыр…" />
  if (!doc) return <div className="page"><Empty pic="ship" title="Бұл ойын табылмады" text="Ол әлі жасалмаған немесе өшірілген."><button className="btn btn-primary" onClick={() => nav('/projects')}>Жобаларыма оралу</button></Empty></div>
  const flag = (f: string) => id === 'my' && day === '4' && completeStep('build4', f, 0, { xp: 15, crystals: 1 }), shown = activities.build4?.doneSteps.includes('shown')
  const file = async () => { setNote('Файл дайындалып жатыр…'); try { await saveGameFile(doc, assets); flag('shown'); setNote('Файл жүктелді. Оны екі рет бассаң, ойын браузерде ашылады.') } catch { setNote('Файл жасалмады. Бетті жаңартып, қайта көр.') } }
  return <div className="flex min-h-dvh flex-col bg-navy p-3 text-white sm:p-5"><header className="mb-3 flex flex-wrap items-center gap-2"><button className="btn !min-h-11 bg-white/15 hover:bg-white/25" onClick={() => nav(`/maker/${id}${day ? `?day=${day}` : ''}`)}><Pencil size={19} />Өзгерту</button><h1 className="min-w-0 flex-1 truncate text-center text-xl">{doc.title}</h1><button className="btn !min-h-11 bg-white/15 hover:bg-white/25" onClick={() => void file()}><Download size={19} /><span className="hidden sm:inline">Файл етіп жүктеу</span></button>{day === '4' && !shown && <button className="btn btn-lamp !min-h-11" onClick={() => flag('shown')}><Check size={19} />Досыма көрсеттім</button>}</header>
    <p role="status" className="mb-2 min-h-6 text-center font-bold">{note}</p><div className="grid flex-1 content-center"><Player doc={doc} assets={assets} volume={settings.sfx ? settings.volume : 0} fill onEnd={(r) => { if (r === 'win') flag('won') }} /></div></div>
}
