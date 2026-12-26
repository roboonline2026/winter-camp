import { useEffect, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { lessons, type LessonId } from '@/content/days'
import { LessonPlayer } from '@/engine/lesson/LessonPlayer'
import type { Lesson } from '@/engine/lesson/types'
import { Loading } from '@/components/ui'

export default function Learn() {
  const { id = '' } = useParams(), [l, setL] = useState<Lesson | null>(null)
  const known = id in lessons
  useEffect(() => { setL(null); if (known) void lessons[id as LessonId]().then(setL) }, [id, known])
  if (!known) return <Navigate to="/home" replace />
  return l?.id === id ? <LessonPlayer key={id} lesson={l} /> : <Loading text="Сабақ ашылып жатыр…" />
}
