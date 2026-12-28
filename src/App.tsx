import { Component, lazy, type ReactNode, Suspense, useEffect } from 'react'
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence, motion, MotionConfig } from 'framer-motion'
import { useApp, useHero } from '@/app/store'
import { dayOf } from '@/content/days'
import { achievements } from '@/content/achievements'
import { Shell } from '@/components/Shell'
import { Loading } from '@/components/ui'
import { Mine, Welcome } from '@/pages/Start'
import { Home, Task } from '@/pages/Home'
import { Live } from '@/pages/Camp'
import { embedded, pull, sync, useCamp } from '@/app/camp'
import { Achievements, Badge, Parents } from '@/pages/Progress'
import { sfx } from '@/engine/sfx'

const Code = lazy(() => import('@/pages/Code')), Teacher = lazy(() => import('@/pages/Teacher')), Learn = lazy(() => import('@/pages/Learn')), Sprite = lazy(() => import('@/pages/Sprite')), Studio = lazy(() => import('@/pages/Studio')), Projects = lazy(() => import('@/pages/Projects')), SettingsPage = lazy(() => import('@/pages/Settings')), World = lazy(() => import('@/pages/World')), Costume = lazy(() => import('@/pages/Costume')), Maker = lazy(() => import('@/pages/Maker')), PlayGame = lazy(() => import('@/pages/PlayGame')), Words = lazy(() => import('@/pages/Words')), Circuit = lazy(() => import('@/pages/Circuit')), Finale = lazy(() => import('@/pages/Finale'))
const LabMap = lazy(() => import('@/pages/Lab').then((m) => ({ default: m.LabMap }))), LabLevel = lazy(() => import('@/pages/Lab').then((m) => ({ default: m.LabLevel })))
const Creator = lazy(() => import('@/pages/Creator').then((m) => ({ default: m.Creator }))), PlayCustom = lazy(() => import('@/pages/Creator').then((m) => ({ default: m.PlayCustom })))

class Guard extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  componentDidCatch(e: Error) { console.error(e) }
  render() { return this.state.bad ? <div className="grid min-h-dvh place-items-center p-6 text-center"><div><h1 className="text-3xl">Бұл бет ашылмай қалды</h1><p className="my-3 text-lg text-mute">Нәтижелерің сақталған. Бетті қайта жүктеп көр.</p><button className="btn btn-primary" onClick={() => location.assign(`${import.meta.env.BASE_URL}home`)}>Басты бетке оралу</button></div></div> : this.props.children }
}
function Private() {
  const profile = useApp((s) => !!s.profile), student = useCamp((s) => !!s.student), ok = profile && student, visit = useApp((s) => s.visit), { pathname: at, search } = useLocation()
  useEffect(() => { if (dayOf(at + search) || /^\/learn/.test(at)) visit(at + search); scrollTo(0, 0) }, [at, search, visit])
  return ok ? <Outlet /> : <Navigate to="/" replace />
}
/** Телефоннан көрсететін экрандар: платформаның өзіне кірмейді, бөлек сайт болып шығады (scripts/build-promo.mjs) */
const Promo = import.meta.env.DEV ? lazy(() => import('@/promo/Promo')) : null
/** Жаңа белгі туралы хабар */
function Toast() {
  const ids = useApp((s) => s.newBadges), clear = useApp((s) => s.clearNewBadges)
  useEffect(() => { if (!ids.length) return; sfx('crystal'); const t = setTimeout(clear, 4500); return () => clearTimeout(t) }, [ids, clear])
  const a = achievements.filter((x) => ids.includes(x.id))
  return <div className="pointer-events-none fixed inset-x-0 top-4 z-[60] grid justify-items-center gap-2 px-4" role="status"><AnimatePresence>{a.map((x) => <motion.button key={x.id} onClick={clear} initial={{ y: -70, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -70, opacity: 0 }} className="pointer-events-auto flex items-center gap-3 rounded-card bg-navy py-2 pl-3 pr-5 text-left text-white shadow-2xl"><Badge a={x} on size="h-14 w-14" /><span><b className="block text-lg">{x.title}</b><span className="text-sm">{x.text}</span></span></motion.button>)}</AnimatePresence></div>
}
export default function App() {
  const { settings, tick } = useApp(), load = useHero((s) => s.load)
  useEffect(() => { void load() }, [load])
  useEffect(() => { const c = document.documentElement.classList; c.toggle('calm', settings.reducedMotion); c.toggle('big', settings.largeUi) }, [settings.reducedMotion, settings.largeUi])
  // Эфир бөлмесіндегі зертхана – бөлек терезе: екеуі бір деректі көруі керек
  useEffect(() => { const f = (e: StorageEvent) => { if (e.key === useApp.persist.getOptions().name) void useApp.persist.rehydrate(); if (e.key === useCamp.persist.getOptions().name) void useCamp.persist.rehydrate() }; addEventListener('storage', f); return () => removeEventListener('storage', f) }, [])
  useEffect(() => { document.documentElement.classList.toggle('embed', embedded); if (embedded) return; const t = setInterval(() => document.visibilityState === 'visible' && useApp.getState().profile && tick(15), 15000); return () => clearInterval(t) }, [tick])
  // Ортақ дерекқормен байланыс: мұғалім ашқан күн 20 секунд ішінде көрінеді
  useEffect(() => {
    if (embedded) return
    const go = () => { if (useCamp.getState().student) void sync() }
    void sync().then((ok) => (ok ? pull().catch(() => {}) : undefined))
    const t = setInterval(() => document.visibilityState === 'visible' && go(), 20000)
    document.addEventListener('visibilitychange', go); addEventListener('online', go)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', go); removeEventListener('online', go) }
  }, [])
  return <MotionConfig reducedMotion={settings.reducedMotion ? 'always' : 'user'}><Guard><BrowserRouter basename={import.meta.env.BASE_URL}><Suspense fallback={<Loading />}><Routes>
    <Route path="/" element={<Welcome />} /><Route path="/my" element={<Mine />} /><Route path="/age" element={<Mine />} />
    <Route element={<Private />}>
      <Route element={<Shell />}><Route path="/home" element={<Home />} /><Route path="/task/:n" element={<Task />} /><Route path="/finale" element={<Finale />} /><Route path="/words" element={<Words />} /><Route path="/lab" element={<LabMap />} /><Route path="/projects" element={<Projects />} /><Route path="/achievements" element={<Achievements />} /><Route path="/parents" element={<Parents />} /><Route path="/settings" element={<SettingsPage />} /></Route>
      <Route path="/learn/:id" element={<Learn />} /><Route path="/sprite" element={<Sprite />} /><Route path="/studio" element={<Studio />} /><Route path="/studio/:id" element={<Studio />} /><Route path="/lab/:id" element={<LabLevel />} /><Route path="/creator" element={<Creator />} /><Route path="/creator/:id" element={<Creator />} /><Route path="/creator/:id/play" element={<PlayCustom />} /><Route path="/live/:n" element={<Live />} /><Route path="/world" element={<World />} /><Route path="/world/:id" element={<World />} /><Route path="/circuit" element={<Circuit />} /><Route path="/costume" element={<Costume />} /><Route path="/maker/:id" element={<Maker />} /><Route path="/code/:id" element={<Code />} /><Route path="/play/:id" element={<PlayGame />} />
    </Route>
    <Route path="/teacher" element={<Teacher />} /><Route path="/teacher/lesson/:day" element={<Teacher />} /><Route path="/teacher/code/:id" element={<Code />} /><Route path="/teacher/circuit" element={<Circuit />} /><Route path="/teacher/:student/:id" element={<Teacher />} />
    {Promo && <Route path="/promo/:id" element={<Promo />} />}
    <Route path="*" element={<Navigate to="/home" replace />} />
  </Routes></Suspense><Toast /></BrowserRouter></Guard></MotionConfig>
}
