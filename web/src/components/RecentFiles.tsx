import type { RecentEntry } from '../types'

interface Props {
  entries: RecentEntry[]
  onOpen: (absPath: string) => void
}

export default function RecentFiles({ entries, onOpen }: Props) {
  if (!entries.length) return <div className="empty-state">no recent .md files</div>
  return (
    <div className="flat-list">
      {entries.map((e) => {
        const name = e.path.split('/').pop() || e.path
        const dir = e.path.slice(0, e.path.length - name.length - 1)
        return (
          <div key={e.path} className="flat-item" title={e.path} onClick={() => onOpen(e.path)}>
            {name}
            <span className="meta">{e.relative}</span>
            <span className="path-dir">{dir}</span>
          </div>
        )
      })}
    </div>
  )
}
