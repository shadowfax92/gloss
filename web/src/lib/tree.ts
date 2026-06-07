import type { TreeNode } from '../types'

/** Flat list of file paths in render order, honoring the name filter.
 *  Drives keyboard cursor navigation; order matches what FileTree renders. */
export function visibleFiles(node: TreeNode | null, filter: string): string[] {
  const out: string[] = []
  const f = filter.trim().toLowerCase()
  const walk = (n: TreeNode) => {
    if (n.is_dir) {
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
