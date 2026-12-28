import { NavLink, Outlet } from 'react-router-dom'
import { Blocks, House, Images, type LucideIcon, Settings } from 'lucide-react'
import { LangSwitch } from '@/i18n/LangSwitch'
import { ThemeSwitch } from './ThemeSwitch'

const items: { to: string; name: string; icon: LucideIcon }[] = [
  { to: '/home', name: 'Бүгін', icon: House }, { to: '/code/my', name: 'Зертхана', icon: Blocks }, { to: '/projects', name: 'Жобаларым', icon: Images },
]
const link = (on: boolean) => `relative flex min-h-12 items-center gap-3.5 rounded-xl px-4 ${on ? "bg-ice font-semibold text-royal before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-royal before:content-['']" : 'text-mute hover:bg-page hover:text-navy'}`
export function Shell() {
  return <div className="lg:grid lg:min-h-dvh lg:grid-cols-[258px_minmax(0,1fr)]">
    <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-white focus:p-3">Мазмұнға өту</a>
    <nav className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-white px-[18px] pb-7 pt-6 lg:flex" aria-label="Басты мәзір"><NavLink to="/home" className="mb-9 px-3"><img src={`${import.meta.env.BASE_URL}brand/logo.png`} alt="genius_lab" className="w-44" /></NavLink>
      <div className="grid gap-2">{items.map((i) => <NavLink key={i.to} to={i.to} className={({ isActive }) => link(isActive)}><i.icon size={21} strokeWidth={1.8} />{i.name}</NavLink>)}</div>
      <div className="mb-4 ml-2 mt-auto flex items-center gap-2"><LangSwitch /><ThemeSwitch /></div><NavLink to="/settings" className={({ isActive }) => `flex min-h-12 items-center gap-3 rounded-xl px-4 ${isActive ? 'bg-ice font-semibold text-royal' : 'text-mute hover:bg-page hover:text-navy'}`}><Settings size={20} strokeWidth={1.8} />Баптау</NavLink></nav>
    <header className="flex items-center justify-between border-b border-line bg-white px-4 py-3 lg:hidden"><NavLink to="/home"><img src={`${import.meta.env.BASE_URL}brand/logo.png`} alt="genius_lab" className="h-9" /></NavLink><span className="flex items-center gap-2"><LangSwitch /><NavLink to="/settings" className="icon-btn" aria-label="Баптау"><Settings /></NavLink></span></header>
    <div id="main" className="min-w-0"><Outlet /></div>
    <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Мәзір">{items.map((i) => <NavLink key={i.to} to={i.to} className={({ isActive }) => `flex min-h-16 flex-col items-center justify-center gap-0.5 text-[13px] font-medium ${isActive ? 'text-royal' : 'text-mute'}`}><i.icon size={24} />{i.name}</NavLink>)}</nav>
  </div>
}
