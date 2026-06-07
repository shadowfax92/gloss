import { forwardRef } from 'react'
import type { Highlight } from '../types'
import { lineLabel, relTime } from '../lib/format'

interface Props {
  highlights: Highlight[]
  onDelete: (id: string) => void
}

const HighlightsPanel = forwardRef<HTMLElement, Props>(function HighlightsPanel({ highlights, onDelete }, ref) {
  const groups = new Map<string, Highlight[]>()
  for (const h of highlights) {
    const arr = groups.get(h.abs_path)
    if (arr) arr.push(h)
    else groups.set(h.abs_path, [h])
  }
  return (
    <main className="content" ref={ref}>
      <article className="markdown-body">
        <h1>★ Highlights</h1>
        {highlights.length === 0 ? (
          <div className="empty-state">No highlights yet</div>
        ) : (
          [...groups.entries()].map(([p, list]) => (
            <section key={p}>
              <h2>{p}</h2>
              {list.map((h) => (
                <div key={h.id} className="hl-item">
                  <div className="hl-meta">
                    <span className="hl-loc">{lineLabel(h.line_start, h.line_end)}</span>
                    {h.created_at && <span className="hl-time">{relTime(h.created_at)}</span>}
                    <span className="spacer" />
                    <button className="hl-del" title="Delete highlight" onClick={() => onDelete(h.id)}>
                      ×
                    </button>
                  </div>
                  <div className="hl-text">{h.text}</div>
                </div>
              ))}
            </section>
          ))
        )}
      </article>
    </main>
  )
})

export default HighlightsPanel
