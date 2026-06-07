import { describe, it, expect } from 'vitest'
import {
  formatPath,
  sanitize,
  rangeFromBlocks,
  locator,
  lineLabel,
  formatClip,
  formatAllClips,
  relTime,
} from './format'

describe('formatPath', () => {
  it('tilde replaces home', () => {
    expect(formatPath('/Users/me/x.md', 'tilde', { home: '/Users/me' })).toBe('~/x.md')
  })
  it('absolute returns abs', () => {
    expect(formatPath('/a/b.md', 'absolute', { home: '/a' })).toBe('/a/b.md')
  })
  it('relative strips root', () => {
    expect(formatPath('/root/sub/b.md', 'relative', { root: '/root' })).toBe('sub/b.md')
  })
  it('relative does not strip a sibling-prefix root', () => {
    expect(formatPath('/rootX/b.md', 'relative', { root: '/root' })).toBe('/rootX/b.md')
  })
  it('tilde falls back to abs when home does not match', () => {
    expect(formatPath('/x/y.md', 'tilde', { home: '/home' })).toBe('/x/y.md')
  })
})

describe('sanitize', () => {
  it('trims trailing whitespace and blank edges', () => {
    expect(sanitize('\n  a  \nb \n\n')).toBe('  a\nb')
  })
  it('handles CRLF', () => {
    expect(sanitize('a\r\nb\r\n')).toBe('a\nb')
  })
})

describe('rangeFromBlocks', () => {
  it('returns min start / max end regardless of direction', () => {
    expect(rangeFromBlocks(10, 12, 4, 6)).toEqual({ start: 4, end: 12 })
    expect(rangeFromBlocks(4, 6, 10, 12)).toEqual({ start: 4, end: 12 })
  })
})

describe('locator / lineLabel', () => {
  it('single line omits the range', () => expect(locator('a.md', 20, 20)).toBe('a.md:L20'))
  it('multi line shows the range', () => expect(locator('a.md', 20, 34)).toBe('a.md:L20-L34'))
  it('lineLabel', () => {
    expect(lineLabel(5, 5)).toBe('L5')
    expect(lineLabel(5, 9)).toBe('L5-L9')
  })
})

describe('formatClip', () => {
  it('no comment: locator + fenced text', () => {
    expect(formatClip({ path: 'a.md', lineStart: 1, lineEnd: 1, text: 'x' })).toBe('a.md:L1\n```\nx\n```')
  })
  it('with comment: comment, blank line, then body', () => {
    expect(formatClip({ path: 'a.md', lineStart: 1, lineEnd: 2, text: 'x\ny', comment: 'note' })).toBe(
      'note\n\na.md:L1-L2\n```\nx\ny\n```',
    )
  })
  it('sanitizes the text', () => {
    expect(formatClip({ path: 'a.md', lineStart: 1, lineEnd: 1, text: 'x  \n\n' })).toBe('a.md:L1\n```\nx\n```')
  })
})

describe('formatAllClips', () => {
  it('joins chunks with a blank line', () => {
    expect(
      formatAllClips([
        { path: 'a.md', lineStart: 1, lineEnd: 1, text: 'x' },
        { path: 'b.md', lineStart: 2, lineEnd: 2, text: 'y', comment: 'c' },
      ]),
    ).toBe('a.md:L1\n```\nx\n```\n\nc\n\nb.md:L2\n```\ny\n```')
  })
})

describe('relTime', () => {
  const now = new Date('2026-06-07T00:00:00Z').getTime()
  it('seconds', () => expect(relTime('2026-06-06T23:59:30Z', now)).toBe('30s'))
  it('minutes', () => expect(relTime('2026-06-06T23:30:00Z', now)).toBe('30m'))
  it('hours', () => expect(relTime('2026-06-06T20:00:00Z', now)).toBe('4h'))
  it('days', () => expect(relTime('2026-06-04T00:00:00Z', now)).toBe('3d'))
  it('clamps future to 0s', () => expect(relTime('2026-06-07T00:01:00Z', now)).toBe('0s'))
  it('invalid input → empty', () => expect(relTime('not-a-date', now)).toBe(''))
})
