import { type FormEvent, useEffect, useState } from 'react'
import { Check, Video } from 'lucide-react'
import { zoomLink } from '@/app/cloud'
import { sb } from '@/app/teacher'

/** Мұғалім эфирді Zoom бағдарламасынан жүргізеді, мұнда топтың кездесу сілтемесі сақталады. Кіру коды экранда қайта көрсетілмейді */
export function AirLink({ group }: { group: string }) {
  const [all, setAll] = useState<{ id: string; name: string; live_url: string }[] | null>(null), [edit, setEdit] = useState(false), [note, setNote] = useState('')
  useEffect(() => { void sb.from('groups').select('id,name,live_url').then(({ data, error }) => { if (error) setNote('Дерек жаңармады. Интернетті тексер.'); setAll(data ?? []) }) }, [])
  const me = all?.find((g) => g.id === group), url = me && zoomLink(me.live_url, 'x') ? me.live_url : '', room = (u: string) => /\/j\/(\d+)/.exec(u)?.[1]
  const twin = url ? all?.find((g) => g.id !== group && room(g.live_url) === room(url)) : undefined
  const save = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setNote('')
    const f = new FormData(e.currentTarget), next = zoomLink(String(f.get('link')), String(f.get('pass')))
    if (!next) return setNote('Сілтемеде zoom.us/j/ деген жазу мен кездесу нөмірі болуы керек.')
    const { data, error } = await sb.from('groups').update({ live_url: next }).eq('id', group).select('id')
    if (error || !data.length) return setNote('Сақталмады. Мұғалім бетіне қайта кіріп көр.')
    setAll((x) => x!.map((g) => (g.id === group ? { ...g, live_url: next } : g))); setEdit(false)
  }
  if (!all) return <section className="min-h-36 rounded-card bg-navy" aria-label="Эфир" />
  return <section aria-label="Эфир" data-testid="air-link" className="grid gap-3 rounded-card bg-navy p-4 text-white">
    {me && <h2 className="text-xl">{`${me.name}: эфир`}</h2>}
    {url && !edit ? <><p className="flex items-center gap-2 font-bold"><Check size={20} />Zoom сілтемесі сақталған</p>{twin && <p className="font-bold text-lamp">{`Бұл сілтеме «${twin.name}» тобында да тұр: екі топ бір эфирге түседі.`}</p>}<a className="btn btn-lamp" href={url.split('#')[0]} target="_blank" rel="noreferrer"><Video size={20} />Zoom-ды ашу</a><button className="min-h-11 font-bold underline" onClick={() => setEdit(true)}>Сілтемені ауыстыру</button></>
      : <form onSubmit={(e) => void save(e)} className="grid gap-3"><label className="font-bold">Zoom сілтемесі (Invitation link)<input className="field mt-1" name="link" autoComplete="off" required /></label><label className="font-bold">Кіру коды (Passcode)<input className="field mt-1" name="pass" autoComplete="off" required /></label>
        <button className="btn btn-lamp">Сақтау</button>{edit && <button type="button" className="min-h-11 font-bold underline" onClick={() => { setEdit(false); setNote('') }}>Болдырмау</button>}</form>}
    {note && <p role="alert" className="font-bold">{note}</p>}</section>
}
