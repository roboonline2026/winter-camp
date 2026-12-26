import { useState } from 'react'
import { Search } from 'lucide-react'
import { glossary } from '@/content/glossary'

/** Сөздік: әр күні үйренген ұғымдар */
export default function Words() {
  const [q, setQ] = useState(''), f = q.trim().toLowerCase(), list = glossary.map((g) => ({ ...g, words: g.words.filter((x) => !f || `${x.w} ${x.d}`.toLowerCase().includes(f)) })).filter((g) => g.words.length)
  return <div className="page"><h1 className="text-4xl">Сөздік</h1><p className="mt-2 text-lg text-mute">Сабақта кездескен сөздер. Ұмытып қалсаң, осыдан қара.</p><label className="relative mt-5 block max-w-md"><Search className="absolute left-4 top-1/2 -translate-y-1/2 text-mute" size={20} /><input className="field !pl-12" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Сөз іздеу" aria-label="Сөз іздеу" /></label>
    {list.map((g) => <section key={g.day} className="mt-8"><h2 className="mb-3 text-2xl">{g.day}-күн</h2><dl className="grid gap-3 md:grid-cols-2">{g.words.map((x) => <div key={x.w} className="rounded-[22px] bg-ice p-4"><dt className="text-xl font-extrabold text-royal">{x.w}</dt><dd className="mt-1">{x.d}</dd><dd className="mt-1 text-mute">Мысалы: {x.e}</dd></div>)}</dl></section>)}{!list.length && <p className="mt-8 text-lg font-bold">Мұндай сөз табылмады. Басқаша жазып көр.</p>}</div>
}
