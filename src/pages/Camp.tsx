import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { sync, useCamp } from '@/app/camp'
import { cloud } from '@/app/cloud'
import { campDay, labUrl } from '@/content/camp'
import { scriptOf } from '@/content/script'
import { Lesson } from './Lesson'

/** Оқушының сабағы: сценарий, зертхана және бұрыштағы эфир бір бетте */
export function Live() {
  const d = campDay(+(useParams().n ?? 0)), nav = useNavigate(), { open, steps, ended, scene, toggle, place, student, round, redo } = useCamp()
  if (!d || !student || !open.includes(d.id)) return <Navigate to="/home" replace />
  const list = scriptOf(d), done = steps[d.id] ?? [], here = scene[d.id] ?? { at: 0, ok: [] }
  // Зертхана қадамдарының белгісі серверден келеді: оны басқа құрылғы да, мұғалім де өзгерте алады
  const ok = [...new Set([...here.ok.filter((id) => !list.some((s) => s.kind === 'make' && s.id === id)), ...list.filter((s) => s.kind === 'make' && done.includes(s.step)).map((s) => s.id)])]
  return <Lesson day={d} lab={labUrl(d, 'camp', round[d.id])} round={round[d.id]} redo={list.filter((s) => s.kind === 'make' && !done.includes(s.step) && redo[d.id]?.includes(s.step)).map((s) => s.id)} ask={() => cloud.zoom(student.code, d.id)} at={here.at} ok={ok} onAt={(at) => place(d.id, { at })}
    onOk={(id) => { place(d.id, { ok: [...here.ok, id] }); const s = list.find((x) => x.id === id); if (s?.kind === 'make' && !done.includes(s.step)) toggle('steps', d.id, s.step) }}
    onBack={() => { void sync(); nav('/home') }} finish={ended.includes(d.id) ? <Link to={`/task/${d.id}`} className="btn btn-good text-lg" data-testid="to-task">Үй тапсырмасына өту<ArrowRight size={20} /></Link> : <p className="rounded-2xl bg-ice p-4 font-bold">Үй тапсырмасын мұғалім сабақ соңында ашады.</p>} />
}
