import type { TreeNode } from '../types'

/** Flat list of file paths in render order, honoring the name filter and any
 *  collapsed directories. Drives keyboard cursor navigation; order matches what
 *  FileTree actually renders (so the cursor never lands on a hidden file). */
export function visibleFiles(node: TreeNode | null, filter: string, collapsed?: Set<string>): string[] {
  const out: string[] = []
  const f = filter.trim().toLowerCase()
  const walk = (n: TreeNode) => {
    if (n.is_dir) {
      if (!f && collapsed?.has(n.path)) return // collapsed subtree is hidden (only when not filtering)
      for (const c of n.children || []) walk(c)
      return
    }
    if (f && !n.name.toLowerCase().includes(f)) return
    out.push(n.path)
  }
  if (node) walk(node)
  return out
}

/** Whether a node (or any descendant file) matches the filter — used to hide
 *  directories that have no visible files while filtering. */
export function nodeMatches(node: TreeNode, filter: string): boolean {
  const f = filter.trim().toLowerCase()
  if (!f) return true
  if (!node.is_dir) return node.name.toLowerCase().includes(f)
  return (node.children || []).some((c) => nodeMatches(c, f))
}

/** Every directory path in the tree, pre-order, excluding the root node — the
 *  universe of dirs the collapse-all toggle operates on. */
export function allDirPaths(node: TreeNode | null): string[] {
  const out: string[] = []
  const walk = (n: TreeNode, isRoot: boolean) => {
    if (!n.is_dir) return
    if (!isRoot) out.push(n.path)
    for (const c of n.children || []) walk(c, false)
  }
  if (node) walk(node, true)
  return out
}
