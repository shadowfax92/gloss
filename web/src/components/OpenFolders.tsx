import type { FolderSummary } from '../types'

interface Props {
  folders: FolderSummary[]
  activeId: string
  onSwitch: (id: string) => void
  onRemove?: (id: string) => void
  onClear?: () => void
}

export default function OpenFolders({ folders, activeId, onSwitch, onRemove, onClear }: Props) {
  if (!folders.length) return <div className="empty-state">none</div>
  return (
    <div className="flat-list">
      {onClear && (
        <div className="list-actions">
          <button className="link-btn" onClick={onClear} title="Clear all loaded folders">
            clear all
          </button>
        </div>
      )}
      {folders.map((f) => (
        <div
          key={f.id}
          className={`flat-item row${f.id === activeId ? ' active' : ''}`}
          title={f.root}
          onClick={() => onSwitch(f.id)}
        >
          <span className="row-label">{f.name}</span>
          {onRemove && (
            <button
              className="row-x"
              title="Remove this loaded folder"
              onClick={(e) => {
                e.stopPropagation()
                onRemove(f.id)
              }}
            >
              ×
            </button>
          )}
        </div>
      ))}
    </div>
  )
}
