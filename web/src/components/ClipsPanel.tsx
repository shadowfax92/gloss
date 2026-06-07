import { useEffect, useRef } from 'react'
import type { Clip } from '../types'
import { lineLabel } from '../lib/format'

interface Props {
  clips: Clip[]
  focusId: string | null
  onCopy: (clip: Clip) => void
  onCopyAll: () => void
  onRemove: (id: string) => void
  onUpdateComment: (id: string, comment: string) => void
  onClear: () => void
  onClose: () => void
}

export default function ClipsPanel({
  clips,
  focusId,
  onCopy,
  onCopyAll,
  onRemove,
  onUpdateComment,
  onClear,
  onClose,
}: Props) {
  const focusRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (focusId) focusRef.current?.focus()
  }, [focusId])

  const groups = new Map<string, Clip[]>()
  for (const c of clips) {
    const arr = groups.get(c.path)
    if (arr) arr.push(c)
    else groups.set(c.path, [c])
  }

  return (
    <div className="clips-panel">
      <div className="clips-header">
        <strong>Clips ({clips.length})</strong>
        <span className="spacer" />
        <button onClick={onCopyAll} disabled={!clips.length} title="Copy all clips">
          copy all
        </button>
        <button onClick={onClear} disabled={!clips.length} title="Clear all clips">
          clear
        </button>
        <button onClick={onClose} title="Close panel">
          ×
        </button>
      </div>
      {clips.length === 0 ? (
        <div className="empty-state">
          No clips yet. Select text in a file, then press <kbd>c</kbd> or “✂ clip”.
        </div>
      ) : (
        <div className="clips-body">
          {[...groups.entries()].map(([path, list]) => (
            <div key={path} className="clip-group">
              <div className="clip-path">{path}</div>
              {list.map((c) => (
                <div key={c.id} className="clip-item">
                  <div className="clip-loc">{lineLabel(c.lineStart, c.lineEnd)}</div>
                  <pre className="clip-snippet">{c.text}</pre>
                  <textarea
                    ref={c.id === focusId ? focusRef : undefined}
                    className="clip-comment"
                    placeholder="comment (optional)…"
                    value={c.comment ?? ''}
                    onChange={(e) => onUpdateComment(c.id, e.target.value)}
                  />
                  <div className="clip-actions">
                    <button onClick={() => onCopy(c)}>copy</button>
                    <button onClick={() => onRemove(c.id)}>remove</button>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
