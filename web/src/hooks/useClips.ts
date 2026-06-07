import { useCallback, useEffect, useState } from 'react'
import type { Clip } from '../types'

const KEY = 'gloss-clips'

function load(): Clip[] {
  try {
    const raw = sessionStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Clip[]) : []
  } catch {
    return []
  }
}

/** In-session clips, persisted to sessionStorage so they survive a reload within
 *  the tab the daemon keeps alive — but never written to the highlights store. */
export function useClips() {
  const [clips, setClips] = useState<Clip[]>(load)

  useEffect(() => {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(clips))
    } catch {
      /* sessionStorage may be unavailable; clips stay in memory */
    }
  }, [clips])

  const add = useCallback((clip: Clip) => setClips((c) => [...c, clip]), [])
  const remove = useCallback((id: string) => setClips((c) => c.filter((x) => x.id !== id)), [])
  const updateComment = useCallback(
    (id: string, comment: string) => setClips((c) => c.map((x) => (x.id === id ? { ...x, comment } : x))),
    [],
  )
  const clear = useCallback(() => setClips([]), [])

  return { clips, add, remove, updateComment, clear }
}
