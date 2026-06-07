import type { FileResponse, FolderSummary, Highlight, RecentEntry, TreeNode } from './types'

const params = new URLSearchParams(location.search)
export const TOKEN = params.get('t') || ''
export const initialFolder = params.get('folder') || ''
export const initialFile = params.get('file') || ''

async function api<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'X-Gloss-Token': TOKEN,
    ...((opts.headers as Record<string, string>) || {}),
  }
  if (typeof opts.body === 'string') headers['Content-Type'] = 'application/json'
  const r = await fetch(path, { ...opts, headers })
  if (!r.ok) throw new Error(`${r.status} ${r.statusText}`)
  if (r.status === 204) return undefined as T
  return (await r.json()) as T
}

export const getFolders = () => api<{ folders: FolderSummary[] }>('/api/folders')

export const getTree = (id: string) =>
  api<{ id: string; name: string; root: string; tree: TreeNode; truncated: boolean }>(
    `/api/folders/${id}/tree`,
  )

export const getFile = (id: string, rel: string) =>
  api<FileResponse>(`/api/folders/${id}/file?path=${encodeURIComponent(rel)}`)

export const getRecent = () => api<{ entries: RecentEntry[] }>('/api/recent')

export const getHighlights = () => api<{ highlights: Highlight[] }>('/api/highlights')

export const saveHighlight = (h: {
  abs_path: string
  line_start: number
  line_end: number
  text: string
}) => api<Highlight>('/api/highlights', { method: 'POST', body: JSON.stringify(h) })

export const deleteHighlight = (id: string) =>
  api<void>(`/api/highlights/${id}`, { method: 'DELETE' })

export const openExternal = (folder: string, file: string) =>
  api<{ folder_id: string; file_rel?: string }>('/api/open', {
    method: 'POST',
    body: JSON.stringify({ folder, file }),
  })

export const deleteFolder = (id: string) =>
  api<void>(`/api/folders/${id}`, { method: 'DELETE' })

export const clearFolders = () => api<void>('/api/folders', { method: 'DELETE' })
