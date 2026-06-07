import type { Theme } from '../hooks/useTheme'

interface Props {
  folderRoot: string
  theme: Theme
  sidebarOpen: boolean
  onToggleSidebar: () => void
  onToggleTheme: () => void
  highlightCount: number
  onHighlights: () => void
  clipCount: number
  onClips: () => void
  onHelp: () => void
}

export default function Topbar({
  folderRoot,
  theme,
  sidebarOpen,
  onToggleSidebar,
  onToggleTheme,
  highlightCount,
  onHighlights,
  clipCount,
  onClips,
  onHelp,
}: Props) {
  return (
    <header className="topbar">
      <button
        className="icon-btn"
        onClick={onToggleSidebar}
        title={`${sidebarOpen ? 'Hide' : 'Show'} sidebar (b)`}
        aria-label="Toggle sidebar"
      >
        ☰
      </button>
      <span className="brand">gloss</span>
      <span className="folder-name">{folderRoot}</span>
      <span className="spacer" />
      <button onClick={onClips} title="Session clips">
        ✂ {clipCount}
      </button>
      <button onClick={onHighlights} title="Saved highlights">
        ★ {highlightCount}
      </button>
      <button onClick={onToggleTheme} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
        ◐
      </button>
      <button onClick={onHelp} title="Help (?)">
        ?
      </button>
    </header>
  )
}
