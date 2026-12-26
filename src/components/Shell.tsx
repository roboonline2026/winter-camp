import { NavLink, Outlet } from 'react-router-dom'
import { Blocks, House, Images, type LucideIcon, Settings } from 'lucide-react'

const items: { to: string; name: string; icon: LucideIcon }[] = [
  { to: '/home', name: 'Бүгін', icon: House }, { to: '/maker/my', name: 'Зертхана', icon: Blocks }, { to: '/projects', name: 'Жобаларым', icon: Images },
]
const link = (on: boolean) => `flex min-h-14 items-center gap-3 rounded-2xl px-4 text-lg font-extrabold ${on ? 'bg-royal text-white' : 'text-navy hover:bg-ice'}`
export function Shell() {
  return <div className="lg:grid lg:min-h-dvh lg:grid-cols-[236px_minmax(0,1fr)]">
    <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-white focus:p-3">Мазмұнға өту</a>
    <nav className="sticky top-0 hidden h-dvh flex-col border-r-2 border-line bg-white p-4 lg:flex" aria-label="Басты мәзір"><NavLink to="/home" className="mb-7 mt-2 px-2"><img src="/brand/logo.png" alt="genius_lab" className="w-44" /></NavLink>
      <div className="grid gap-1.5">{items.map((i) => <NavLink key={i.to} to={i.to} className={({ isActive }) => link(isActive)}><i.icon size={24} />{i.name}</NavLink>)}</div>
      <NavLink to="/settings" className={({ isActive }) => `mt-auto flex min-h-12 items-center gap-3 rounded-2xl px-4 font-bold ${isActive ? 'bg-ice text-royal' : 'text-mute hover:bg-ice'}`}><Settings size={20} />Баптау</NavLink></nav>
    <header className="flex items-center justify-between px-4 py-3 lg:hidden"><NavLink to="/home"><img src="/brand/logo.png" alt="genius_lab" className="h-9" /></NavLink><NavLink to="/settings" className="icon-btn" aria-label="Баптау"><Settings /></NavLink></header>
    <div id="main" className="min-w-0"><Outlet /></div>
    <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t-2 border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden" aria-label="Мәзір">{items.map((i) => <NavLink key={i.to} to={i.to} className={({ isActive }) => `flex min-h-16 flex-col items-center justify-center gap-0.5 text-sm font-extrabold ${isActive ? 'text-royal' : 'text-mute'}`}><i.icon size={24} />{i.name}</NavLink>)}</nav>
  </div>
}
