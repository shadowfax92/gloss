import { forwardRef } from 'react'
import type { Highlight } from '../types'

interface Props {
  highlights: Highlight[]
}

const HighlightsPanel = forwardRef<HTMLElement, Props>(function HighlightsPanel({ highlights }, ref) {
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
                <blockquote key={h.id}>
                  <strong>
                    {p}:{h.line_start}-{h.line_end}
                  </strong>
                  <br />
                  {h.text}
                </blockquote>
              ))}
            </section>
          ))
        )}
      </article>
    </main>
  )
})

export default HighlightsPanel
