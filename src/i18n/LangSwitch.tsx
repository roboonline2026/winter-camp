import { type Lang, lang, setLang } from '.'

const names: [Lang, string, string][] = [['kk', 'Қаз', 'Қазақша'], ['ru', 'Рус', 'Русский']]
export const LangSwitch = ({ className = '' }: { className?: string }) => <div role="group" aria-label="Тіл / Язык" className={`inline-flex w-fit shrink-0 rounded-xl border border-line bg-page p-1 ${className}`}>{names.map(([id, short, full]) => <button key={id} type="button" lang={id} title={full} aria-label={full} aria-pressed={lang === id} data-testid={`lang-${id}`} onClick={() => void setLang(id)} className={`min-h-10 min-w-13 rounded-md border px-3 text-[15px] ${lang === id ? 'border-line bg-white font-semibold text-royal' : 'border-transparent text-mute hover:text-navy'}`}>{short}</button>)}</div>
