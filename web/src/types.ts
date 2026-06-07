export interface TreeNode {
  name: string
  path: string
  is_dir: boolean
  children?: TreeNode[]
}

export interface FolderSummary {
  id: string
  name: string
  root: string
}

export interface FileResponse {
  path: string
  abs_path: string
  home: string
  html: string
  line_count: number
  copy_style: string
  too_large?: boolean
}

export interface RecentEntry {
  path: string
  time: string
  relative: string
}

export interface Highlight {
  id: string
  abs_path: string
  line_start: number
  line_end: number
  text: string
  created_at: string
  note?: string
}

export type CopyStyle = 'tilde' | 'absolute' | 'relative'

/** An in-session clip: a selected text range with its source location and an
 *  optional comment. Client-only — never written to the persisted highlights store. */
export interface Clip {
  id: string
  path: string // formatted per copy_style, for display + copy
  absPath: string
  folderId: string
  lineStart: number
  lineEnd: number
  text: string
  comment?: string
  createdAt: string
}
