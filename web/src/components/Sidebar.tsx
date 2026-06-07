import { useState } from 'react'
import type { ReactNode, RefObject } from 'react'

export function Section({
  title,
  children,
  defaultOpen = true,
  action,
}: {
  title: string
  children: ReactNode
  defaultOpen?: boolean
  action?: ReactNode
}) {
  const key = `gloss-section-${title}`
  const [open, setOpen] = useState(() => {
    const stored = localStorage.getItem(key)
    if (stored === 'open') return true
    if (stored === 'closed') return false
    return defaultOpen
  })
  return (
    <details
      className="tree-section"
      open={open}
      onToggle={(e) => {
        const next = (e.currentTarget as HTMLDetailsElement).open
        setOpen(next)
        localStorage.setItem(key, next ? 'open' : 'closed')
      }}
    >
      <summary>
        <span className="section-title">{title}</span>
        {action}
      </summary>
      {children}
    </details>
  )
}

interface Props {
  filter: string
  onFilter: (v: string) => void
  filterRef: RefObject<HTMLInputElement>
  children: ReactNode
}

export default function Sidebar({ filter, onFilter, filterRef, children }: Props) {
  return (
    <aside className="sidebar">
      <input
        ref={filterRef}
        className="filter"
        placeholder="filter…"
        autoComplete="off"
        value={filter}
        onChange={(e) => onFilter(e.target.value)}
      />
      {children}
    </aside>
  )
}
