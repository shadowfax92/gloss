import { useEffect, useRef } from 'react'
import { TOKEN } from './api'

export interface SSEHandlers {
  onFileChanged?: (folderId: string, path: string) => void
  onTreeChanged?: (folderId: string) => void
  onFoldersChanged?: () => void
}

/** Subscribes to the daemon's SSE stream once for the lifetime of the app.
 *  Handlers are read through a ref so changing them never reconnects the stream. */
export function useSSE(handlers: SSEHandlers) {
  const ref = useRef(handlers)
  ref.current = handlers

  useEffect(() => {
    const es = new EventSource(`/api/events?t=${encodeURIComponent(TOKEN)}`)
    es.addEventListener('file-changed', (ev) => {
      const d = JSON.parse((ev as MessageEvent).data)
      ref.current.onFileChanged?.(d.folder_id, d.path)
    })
    es.addEventListener('tree-changed', (ev) => {
      const d = JSON.parse((ev as MessageEvent).data)
      ref.current.onTreeChanged?.(d.folder_id)
    })
    es.addEventListener('folders-changed', () => {
      ref.current.onFoldersChanged?.()
    })
    return () => es.close()
  }, [])
}
