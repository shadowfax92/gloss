import { describe, it, expect } from 'vitest'
import { allDirPaths } from './tree'
import type { TreeNode } from '../types'

const dir = (path: string, children: TreeNode[]): TreeNode => ({
  name: path.split('/').pop() || path,
  path,
  is_dir: true,
  children,
})
const file = (path: string): TreeNode => ({ name: path.split('/').pop() || path, path, is_dir: false })

describe('allDirPaths', () => {
  it('null tree → []', () => {
    expect(allDirPaths(null)).toEqual([])
  })
  it('files only → []', () => {
    expect(allDirPaths(dir('/', [file('/a.md'), file('/b.md')]))).toEqual([])
  })
  it('nested dirs → every dir path (pre-order), excluding the root; includes empty dirs', () => {
    const t = dir('/', [
      dir('/src', [file('/src/a.ts'), dir('/src/lib', [file('/src/lib/x.ts')])]),
      file('/README.md'),
      dir('/docs', []),
    ])
    expect(allDirPaths(t)).toEqual(['/src', '/src/lib', '/docs'])
  })
})
