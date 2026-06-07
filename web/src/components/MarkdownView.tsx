import { forwardRef } from 'react'
import type { FileResponse } from '../types'

interface Props {
  file: FileResponse | null
  error: string | null
}

/** Renders the server-produced HTML (which carries the data-line-* stamps that
 *  the clip/selection feature reads). The ref is the scroll container. */
const MarkdownView = forwardRef<HTMLElement, Props>(function MarkdownView({ file, error }, ref) {
  return (
    <main className="content" ref={ref}>
      {error ? (
        <article className="markdown-body">
          <div className="render-error">Failed to load: {error}</div>
        </article>
      ) : file ? (
        <article className="markdown-body" dangerouslySetInnerHTML={{ __html: file.html }} />
      ) : (
        <article className="markdown-body">
          <div className="empty-state">Select a file to preview</div>
        </article>
      )}
    </main>
  )
})

export default MarkdownView
