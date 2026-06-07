import type { Theme } from '../hooks/useTheme'

interface Props {
  folderRoot: string
  theme: Theme
  onToggleTheme: () => void
  highlightCount: number
  onHighlights: () => void
  onHelp: () => void
}

export default function Topbar({
  folderRoot,
  theme,
  onToggleTheme,
  highlightCount,
  onHighlights,
  onHelp,
}: Props) {
  return (
    <header className="topbar">
      <span className="brand">gloss</span>
      <span className="folder-name">{folderRoot}</span>
      <span className="spacer" />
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
