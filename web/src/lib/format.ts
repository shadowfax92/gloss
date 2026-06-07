import type { Clip } from '../types'

/** Format an absolute path for display/copy per the daemon's copy_path_style. */
export function formatPath(absPath: string, style: string, ctx: { home?: string; root?: string }): string {
  if (style === 'absolute') return absPath
  if (style === 'relative' && ctx.root && absPath.startsWith(ctx.root + '/')) {
    return absPath.slice(ctx.root.length + 1)
  }
  // default: tilde
  if (ctx.home && absPath.startsWith(ctx.home)) return '~' + absPath.slice(ctx.home.length)
  return absPath
}

/** Strip trailing whitespace per line and drop leading/trailing blank lines
 *  (mirrors tmcmt's selection sanitize). */
export function sanitize(text: string): string {
  const lines = text.replace(/\r\n/g, '\n').split('\n').map((l) => l.replace(/\s+$/, ''))
  while (lines.length && lines[0] === '') lines.shift()
  while (lines.length && lines[lines.length - 1] === '') lines.pop()
  return lines.join('\n')
}

/** Combine two block line-ranges (selection anchor + focus) into one span,
 *  independent of selection direction. */
export function rangeFromBlocks(aStart: number, aEnd: number, fStart: number, fEnd: number) {
  return { start: Math.min(aStart, fStart), end: Math.max(aEnd, fEnd) }
}

export function lineLabel(start: number, end: number): string {
  return start === end ? `L${start}` : `L${start}-L${end}`
}

export function locator(path: string, start: number, end: number): string {
  return `${path}:${lineLabel(start, end)}`
}

type ClipShape = Pick<Clip, 'path' | 'lineStart' | 'lineEnd' | 'text' | 'comment'>

/** Render one clip as paste-ready text: optional comment, then a path:Lstart-Lend
 *  locator, then the selected text in a fenced block (tmcmt chunk layout). */
export function formatClip(clip: ClipShape): string {
  const body = `${locator(clip.path, clip.lineStart, clip.lineEnd)}\n\`\`\`\n${sanitize(clip.text)}\n\`\`\``
  const comment = clip.comment?.trim()
  return comment ? `${comment}\n\n${body}` : body
}

/** Concatenate clips with a blank line between chunks. */
export function formatAllClips(clips: ClipShape[]): string {
  return clips.map(formatClip).join('\n\n')
}

/** Compact "5s / 3m / 2h / 4d / 6mo / 1y" relative-time label for a timestamp. */
export function relTime(iso: string, now: number = Date.now()): string {
  const t = new Date(iso).getTime()
  if (Number.isNaN(t)) return ''
  const s = Math.max(0, Math.floor((now - t) / 1000))
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h`
  const d = Math.floor(h / 24)
  if (d < 30) return `${d}d`
  const mo = Math.floor(d / 30)
  if (mo < 12) return `${mo}mo`
  return `${Math.floor(mo / 12)}y`
}
