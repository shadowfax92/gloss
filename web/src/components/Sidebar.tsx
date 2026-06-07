import { useState } from 'react'
import type { ReactNode, RefObject } from 'react'

export function Section({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(true)
  return (
    <details
      className="tree-section"
      open={open}
      onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}
    >
      <summary>{title}</summary>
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
