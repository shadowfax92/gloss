import { useEffect, useRef } from 'react'
import type { TreeNode } from '../types'
import { nodeMatches } from '../lib/tree'

interface Props {
  tree: TreeNode | null
  filter: string
  collapsed: Set<string>
  activePath: string | null
  cursorPath: string | null
  onOpen: (path: string) => void
  onToggleDir: (path: string) => void
}

export default function FileTree({
  tree,
  filter,
  collapsed,
  activePath,
  cursorPath,
  onOpen,
  onToggleDir,
}: Props) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    ref.current?.querySelector('.tree-node.cursor')?.scrollIntoView({ block: 'nearest' })
  }, [cursorPath])

  if (!tree) return <div className="empty-state">no folder</div>
  return (
    <div className="tree" ref={ref}>
      {(tree.children || []).map((c) => (
        <TreeNodeView
          key={c.path}
          node={c}
          depth={1}
          filter={filter}
          collapsed={collapsed}
          activePath={activePath}
          cursorPath={cursorPath}
          onOpen={onOpen}
          onToggleDir={onToggleDir}
        />
      ))}
    </div>
  )
}

function TreeNodeView({
  node,
  depth,
  filter,
  collapsed,
  activePath,
  cursorPath,
  onOpen,
  onToggleDir,
}: {
  node: TreeNode
  depth: number
  filter: string
  collapsed: Set<string>
  activePath: string | null
  cursorPath: string | null
  onOpen: (path: string) => void
  onToggleDir: (path: string) => void
}) {
  // use the trimmed predicate so it matches App's visibleFiles() / nodeMatches()
  // (a whitespace-only filter must behave as "no filter", not desync the cursor)
  const filtering = filter.trim().length > 0
  if (filtering && !nodeMatches(node, filter)) return null
  const pad = { paddingLeft: `${8 + depth * 10}px` }

  if (node.is_dir) {
    // collapse is ignored while filtering so matches stay visible
    const isCollapsed = !filtering && collapsed.has(node.path)
    return (
      <>
        <div className="tree-node tree-dir" style={pad} onClick={() => onToggleDir(node.path)}>
          <span className="tree-caret">{isCollapsed ? '▸' : '▾'}</span> {node.name}
        </div>
        {!isCollapsed && (
          <div className="tree-children">
            {(node.children || []).map((c) => (
              <TreeNodeView
                key={c.path}
                node={c}
                depth={depth + 1}
                filter={filter}
                collapsed={collapsed}
                activePath={activePath}
                cursorPath={cursorPath}
                onOpen={onOpen}
                onToggleDir={onToggleDir}
              />
            ))}
          </div>
        )}
      </>
    )
  }

  const cls = [
    'tree-node',
    'tree-file',
    node.path === activePath ? 'active' : '',
    node.path === cursorPath ? 'cursor' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div className={cls} style={pad} data-path={node.path} title={node.name} onClick={() => onOpen(node.path)}>
      {node.name}
    </div>
  )
}
