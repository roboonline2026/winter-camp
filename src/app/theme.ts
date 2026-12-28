import { useSyncExternalStore } from 'react'

/** Жарық не қараңғы түр. Осы браузерде сақталады, бет ашылмай тұрып index.html-де қойылады */
const KEY = 'genius-lab-theme', root = document.documentElement, all = new Set<() => void>()
const paint = (on: boolean) => { root.classList.toggle('dark', on); all.forEach((f) => f()) }
addEventListener('storage', (e) => { if (e.key === KEY) paint(e.newValue === 'dark') })
export const setDark = (on: boolean) => { try { localStorage.setItem(KEY, on ? 'dark' : 'light') } catch { /* сақталмаса да, осы бетте ауысады */ } paint(on) }
export const useDark = () => useSyncExternalStore((f) => { all.add(f); return () => all.delete(f) }, () => root.classList.contains('dark'))
