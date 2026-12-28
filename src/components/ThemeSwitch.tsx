import { Moon, Sun } from 'lucide-react'
import { setDark, useDark } from '@/app/theme'

export function ThemeSwitch({ className = '' }: { className?: string }) {
  const dark = useDark(), name = dark ? 'Жарық түрге ауысу' : 'Қараңғы түрге ауысу'
  return <button type="button" className={`icon-btn icon-box shrink-0 ${className}`} onClick={() => setDark(!dark)} aria-label={name} title={name} data-testid="theme">{dark ? <Sun size={20} /> : <Moon size={20} />}</button>
}
