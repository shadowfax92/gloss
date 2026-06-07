import { rangeFromBlocks } from './format'

export interface SelRange {
  lineStart: number
  lineEnd: number
  text: string
}

/** Nearest ancestor element carrying data-line-start (the block the renderer
 *  stamped). Inline nodes aren't stamped, so we walk up to the block. */
function blockOf(n: Node | null): HTMLElement | null {
  let node: Node | null = n
  while (node && node.nodeType === Node.TEXT_NODE) node = node.parentNode
  let el = node as HTMLElement | null
  while (el && !(el.dataset && el.dataset.lineStart)) el = el.parentElement
  return el
}

/** Map the current text selection to a source line range + its text. */
export function getSelectionRange(): SelRange | null {
  const sel = window.getSelection()
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return null
  const text = sel.toString()
  if (!text.trim()) return null
  const a = blockOf(sel.anchorNode)
  const f = blockOf(sel.focusNode)
  if (!a || !f || !a.dataset.lineStart || !f.dataset.lineStart) return null
  const { start, end } = rangeFromBlocks(
    Number(a.dataset.lineStart),
    Number(a.dataset.lineEnd),
    Number(f.dataset.lineStart),
    Number(f.dataset.lineEnd),
  )
  return { lineStart: start, lineEnd: end, text }
}

/** True when the active selection lives inside the rendered markdown. */
export function selectionInContent(): boolean {
  const sel = window.getSelection()
  if (!sel || sel.rangeCount === 0) return false
  const n = sel.getRangeAt(0).commonAncestorContainer
  let el: HTMLElement | null = n.nodeType === Node.TEXT_NODE ? n.parentElement : (n as HTMLElement)
  while (el) {
    if (el.classList && el.classList.contains('markdown-body')) return true
    el = el.parentElement
  }
  return false
}

export function selectionRect(): DOMRect | null {
  const sel = window.getSelection()
  if (!sel || sel.rangeCount === 0) return null
  return sel.getRangeAt(0).getBoundingClientRect()
}

export function clearSelection() {
  window.getSelection()?.removeAllRanges()
}
