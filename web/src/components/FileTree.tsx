import { useEffect, useRef } from 'react'
import type { TreeNode } from '../types'
import { nodeMatches } from '../lib/tree'

interface Props {
  tree: TreeNode | null
  filter: string
  activePath: string | null
  cursorPath: string | null
  onOpen: (path: string) => void
}

export default function FileTree({ tree, filter, activePath, cursorPath, onOpen }: Props) {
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
          activePath={activePath}
          cursorPath={cursorPath}
          onOpen={onOpen}
        />
      ))}
    </div>
  )
}

function TreeNodeView({
  node,
  depth,
  filter,
  activePath,
  cursorPath,
  onOpen,
}: {
  node: TreeNode
  depth: number
  filter: string
  activePath: string | null
  cursorPath: string | null
  onOpen: (path: string) => void
}) {
  if (filter && !nodeMatches(node, filter)) return null
  const pad = { paddingLeft: `${8 + depth * 10}px` }

  if (node.is_dir) {
    return (
      <>
        <div className="tree-node tree-dir" style={pad}>
          ▾ {node.name}
        </div>
        <div className="tree-children">
          {(node.children || []).map((c) => (
            <TreeNodeView
              key={c.path}
              node={c}
              depth={depth + 1}
              filter={filter}
              activePath={activePath}
              cursorPath={cursorPath}
              onOpen={onOpen}
            />
          ))}
        </div>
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
