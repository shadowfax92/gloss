import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  getFile,
  getFolders,
  getHighlights,
  getRecent,
  getTree,
  initialFile,
  initialFolder,
  openExternal,
  saveHighlight,
  deleteHighlight,
  deleteFolder,
  clearFolders,
} from './api'
import type { Clip, FileResponse, FolderSummary, Highlight, RecentEntry, TreeNode } from './types'
import { allDirPaths, visibleFiles } from './lib/tree'
import { formatAllClips, formatClip, formatPath, lineLabel, sanitize } from './lib/format'
import { clearSelection, getSelectionRange, selectionInContent, selectionRect } from './lib/selection'
import { useTheme } from './hooks/useTheme'
import { useKeyboard } from './hooks/useKeyboard'
import { useClips } from './hooks/useClips'
import { useSSE } from './sse'
import Topbar from './components/Topbar'
import Sidebar, { Section } from './components/Sidebar'
import FileTree from './components/FileTree'
import OpenFolders from './components/OpenFolders'
import RecentFiles from './components/RecentFiles'
import MarkdownView from './components/MarkdownView'
import HighlightsPanel from './components/HighlightsPanel'
import SelectionBar from './components/SelectionBar'
import ClipsPanel from './components/ClipsPanel'
import HelpDialog from './components/HelpDialog'
import Toast from './components/Toast'

function dirname(p: string): string {
  const i = p.lastIndexOf('/')
  return i < 0 ? p : p.slice(0, i)
}

export default function App() {
  const { theme, toggle: toggleTheme } = useTheme()

  const [folderID, setFolderID] = useState(initialFolder)
  const [folderRoot, setFolderRoot] = useState('')
  const [tree, setTree] = useState<TreeNode | null>(null)
  const [file, setFile] = useState<FileResponse | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [openFolders, setOpenFolders] = useState<FolderSummary[]>([])
  const [recent, setRecent] = useState<RecentEntry[]>([])
  const [highlights, setHighlights] = useState<Highlight[]>([])
  const [filter, setFilter] = useState('')
  const [view, setView] = useState<'file' | 'highlights'>('file')
  const [cursorIndex, setCursorIndex] = useState(0)
  const [toastMsg, setToastMsg] = useState<string | null>(null)
  const [helpOpen, setHelpOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    const stored = localStorage.getItem('gloss-sidebar')
    if (stored) return stored !== 'closed'
    return window.innerWidth > 768 // default: open on desktop, closed on mobile
  })

  const toggleSidebar = useCallback(() => {
    setSidebarOpen((open) => {
      const next = !open
      localStorage.setItem('gloss-sidebar', next ? 'open' : 'closed')
      return next
    })
  }, [])

  const {
    clips: clipList,
    add: addClipToStore,
    remove: removeClip,
    updateComment: updateClipComment,
    clear: clearClips,
  } = useClips()
  const [clipsOpen, setClipsOpen] = useState(false)
  const [clipFocusId, setClipFocusId] = useState<string | null>(null)
  const [bar, setBar] = useState<{ x: number; y: number } | null>(null)
  const [collapsedDirs, setCollapsedDirs] = useState<Set<string>>(() => new Set())

  const toggleDir = useCallback((path: string) => {
    setCollapsedDirs((s) => {
      const next = new Set(s)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return next
    })
  }, [])

  const allCollapsed = useMemo(() => {
    const dirs = allDirPaths(tree)
    return dirs.length > 0 && dirs.every((p) => collapsedDirs.has(p))
  }, [tree, collapsedDirs])

  const toggleAllDirs = useCallback(() => {
    setCollapsedDirs(allCollapsed ? new Set() : new Set(allDirPaths(tree)))
  }, [allCollapsed, tree])

  const filterRef = useRef<HTMLInputElement>(null)
  const contentRef = useRef<HTMLElement>(null)
  const folderIDRef = useRef(folderID)
  folderIDRef.current = folderID
  const fileRef = useRef(file)
  fileRef.current = file
  const toastTimer = useRef<number | undefined>(undefined)

  const files = useMemo(
    () => visibleFiles(tree, filter, filter.trim() ? undefined : collapsedDirs),
    [tree, filter, collapsedDirs],
  )
  const cursorPath = files[cursorIndex] ?? null

  const toast = useCallback((msg: string) => {
    setToastMsg(msg)
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 1600)
  }, [])

  const loadFolders = useCallback(async () => {
    const data = await getFolders()
    const folders = data.folders || []
    setOpenFolders(folders)
    return folders
  }, [])

  const loadHighlightsData = useCallback(async () => {
    try {
      const data = await getHighlights()
      setHighlights(data.highlights || [])
    } catch {
      setHighlights([])
    }
  }, [])

  const deleteHighlightById = useCallback(
    async (id: string) => {
      try {
        await deleteHighlight(id)
      } catch {
        /* refetch below reconciles */
      }
      await loadHighlightsData()
    },
    [loadHighlightsData],
  )

  const loadRecentData = useCallback(async () => {
    try {
      const data = await getRecent()
      setRecent(data.entries || [])
    } catch {
      setRecent([])
    }
  }, [])

  const loadTreeFor = useCallback(async (id: string) => {
    if (!id) return
    try {
      const data = await getTree(id)
      setTree(data.tree)
      setFolderRoot(data.root || '')
    } catch {
      // folder may have been removed (e.g. from another tab) or the fetch failed
      setTree(null)
      setFolderRoot('')
    }
  }, [])

  const openFileIn = useCallback(async (id: string, rel: string) => {
    if (!id || !rel) return
    try {
      const data = await getFile(id, rel)
      setFile(data)
      setFileError(null)
      setView('file')
      document.title = `${rel} · gloss`
      const url = new URL(location.href)
      url.searchParams.set('folder', id)
      url.searchParams.set('file', rel)
      history.replaceState(null, '', url.toString())
      contentRef.current?.scrollTo(0, 0)
      // on narrow screens the sidebar is an overlay drawer — dismiss it on open
      if (window.matchMedia('(max-width: 768px)').matches) setSidebarOpen(false)
    } catch (e) {
      setFileError((e as Error).message)
    }
  }, [])

  const openFile = useCallback((rel: string) => openFileIn(folderIDRef.current, rel), [openFileIn])

  const switchFolder = useCallback(
    async (id: string) => {
      setFolderID(id)
      setFile(null)
      setFileError(null)
      setView('file')
      await loadTreeFor(id)
    },
    [loadTreeFor],
  )

  const openRecentFile = useCallback(
    async (absPath: string) => {
      const data = await openExternal(dirname(absPath), absPath)
      setFolderID(data.folder_id)
      await loadFolders()
      await loadTreeFor(data.folder_id)
      if (data.file_rel) await openFileIn(data.folder_id, data.file_rel)
    },
    [loadFolders, loadTreeFor, openFileIn],
  )

  // Reset the view to a remaining folder (or empty) — used when the folder we're
  // looking at gets removed, here or from another tab.
  const fallbackTo = useCallback(
    async (folders: FolderSummary[]) => {
      const next = folders[0]?.id ?? ''
      setFolderID(next)
      setFile(null)
      setFileError(null)
      setTree(null)
      setFolderRoot('')
      setView('file')
      if (next) await loadTreeFor(next)
    },
    [loadTreeFor],
  )

  const removeFolderSession = useCallback(
    async (id: string) => {
      try {
        await deleteFolder(id)
      } catch {
        /* refetch below reconciles regardless */
      }
      const folders = await loadFolders()
      if (id === folderIDRef.current) await fallbackTo(folders)
    },
    [loadFolders, fallbackTo],
  )

  const clearAllFolders = useCallback(async () => {
    try {
      await clearFolders()
    } catch {
      /* refetch below reconciles regardless */
    }
    const folders = await loadFolders()
    await fallbackTo(folders)
  }, [loadFolders, fallbackTo])

  // Bootstrap: load lists, then the initial folder's tree + file.
  useEffect(() => {
    ;(async () => {
      try {
        const [folders] = await Promise.all([loadFolders(), loadHighlightsData(), loadRecentData()])
        let fid = initialFolder
        if (!fid && folders.length) fid = folders[0].id
        if (fid) {
          setFolderID(fid)
          await loadTreeFor(fid)
          if (initialFile) await openFileIn(fid, initialFile)
        }
      } catch (e) {
        setFileError((e as Error).message)
      }
    })()
  }, [loadFolders, loadHighlightsData, loadRecentData, loadTreeFor, openFileIn])

  // Keep the cursor on the active file when visible; otherwise clamp in range.
  useEffect(() => {
    setCursorIndex((i) => {
      if (file) {
        const idx = files.indexOf(file.path)
        if (idx >= 0) return idx
      }
      return Math.max(0, Math.min(i, files.length - 1))
    })
  }, [file, files])

  useSSE({
    onFileChanged: (folderId, path) => {
      if (folderIDRef.current === folderId && fileRef.current?.path === path) {
        openFileIn(folderId, path)
      }
    },
    onTreeChanged: (folderId) => {
      if (folderIDRef.current === folderId) loadTreeFor(folderId)
    },
    onFoldersChanged: async () => {
      const folders = await loadFolders()
      // our folder was removed from another tab — fall back gracefully
      if (folderIDRef.current && !folders.some((f) => f.id === folderIDRef.current)) {
        await fallbackTo(folders)
      }
    },
  })

  const toggleHighlights = useCallback(() => {
    if (view === 'highlights') {
      setView('file')
      return
    }
    if (highlights.length === 0) {
      toast('No highlights yet')
      return
    }
    setView('highlights')
    document.title = 'Highlights · gloss'
  }, [view, highlights.length, toast])

  const copyText = useCallback(async (s: string) => {
    try {
      await navigator.clipboard.writeText(s)
      return true
    } catch {
      return false
    }
  }, [])

  const copyRef = useCallback(async () => {
    const r = getSelectionRange()
    if (!r || !file) return
    const path = formatPath(file.abs_path, file.copy_style || 'tilde', { home: file.home, root: folderRoot })
    const ok = await copyText(formatClip({ path, lineStart: r.lineStart, lineEnd: r.lineEnd, text: r.text }))
    toast(ok ? `Copied ${lineLabel(r.lineStart, r.lineEnd)}` : 'Copy failed')
    setBar(null)
    clearSelection()
  }, [file, folderRoot, copyText, toast])

  const copyPlain = useCallback(async () => {
    const r = getSelectionRange()
    if (!r) return
    const ok = await copyText(r.text)
    toast(ok ? 'Copied' : 'Copy failed')
    setBar(null)
    clearSelection()
  }, [copyText, toast])

  const addClip = useCallback(() => {
    const r = getSelectionRange()
    if (!r || !file) return
    const path = formatPath(file.abs_path, file.copy_style || 'tilde', { home: file.home, root: folderRoot })
    const clip: Clip = {
      id: crypto.randomUUID(),
      path,
      absPath: file.abs_path,
      folderId: folderIDRef.current,
      lineStart: r.lineStart,
      lineEnd: r.lineEnd,
      text: sanitize(r.text),
      comment: '',
      createdAt: new Date().toISOString(),
    }
    addClipToStore(clip)
    setClipsOpen(true)
    setClipFocusId(clip.id)
    toast(`Clipped ${lineLabel(r.lineStart, r.lineEnd)}`)
    setBar(null)
    clearSelection()
  }, [file, folderRoot, addClipToStore, toast])

  const saveHighlightAction = useCallback(async () => {
    const r = getSelectionRange()
    if (!r || !file) return
    try {
      await saveHighlight({ abs_path: file.abs_path, line_start: r.lineStart, line_end: r.lineEnd, text: r.text })
      await loadHighlightsData()
      toast('Highlight saved')
    } catch {
      toast('Save failed')
    }
    setBar(null)
    clearSelection()
  }, [file, loadHighlightsData, toast])

  const copyClip = useCallback(
    async (clip: Clip) => {
      const ok = await copyText(formatClip(clip))
      toast(ok ? 'Copied clip' : 'Copy failed')
    },
    [copyText, toast],
  )

  const copyAllClips = useCallback(async () => {
    if (!clipList.length) return
    const ok = await copyText(formatAllClips(clipList))
    toast(ok ? `Copied ${clipList.length} clip${clipList.length > 1 ? 's' : ''}` : 'Copy failed')
  }, [clipList, copyText, toast])

  // Track the active text selection inside the markdown to position the selection bar.
  useEffect(() => {
    const onSel = () => {
      const ae = document.activeElement as HTMLElement | null
      if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) {
        setBar(null)
        return
      }
      const sel = window.getSelection()
      if (!sel || sel.isCollapsed || !sel.toString().trim() || !selectionInContent()) {
        setBar(null)
        return
      }
      const rect = selectionRect()
      if (rect) setBar({ x: rect.left + rect.width / 2, y: rect.top })
    }
    const hide = () => setBar(null)
    document.addEventListener('selectionchange', onSel)
    document.addEventListener('scroll', hide, true)
    return () => {
      document.removeEventListener('selectionchange', onSel)
      document.removeEventListener('scroll', hide, true)
    }
  }, [])

  useKeyboard({
    onDown: () => setCursorIndex((i) => Math.min(i + 1, files.length - 1)),
    onUp: () => setCursorIndex((i) => Math.max(i - 1, 0)),
    onOpen: () => {
      const p = files[cursorIndex]
      if (p) openFile(p)
    },
    onFilter: () => filterRef.current?.focus(),
    onTop: () => contentRef.current?.scrollTo(0, 0),
    onBottom: () => contentRef.current?.scrollTo(0, contentRef.current.scrollHeight),
    onToggleSidebar: toggleSidebar,
    onClip: addClip,
    onCopyRef: copyRef,
    onCopyPlain: copyPlain,
    onSaveHighlight: saveHighlightAction,
    onHelp: () => setHelpOpen(true),
  })

  return (
    <div className={`app ${sidebarOpen ? 'sidebar-open' : 'sidebar-closed'} ${clipsOpen ? 'clips-open' : 'clips-closed'}`}>
      <Topbar
        folderRoot={folderRoot}
        theme={theme}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={toggleSidebar}
        onToggleTheme={toggleTheme}
        highlightCount={highlights.length}
        onHighlights={toggleHighlights}
        clipCount={clipList.length}
        onClips={() => setClipsOpen((o) => !o)}
        onHelp={() => setHelpOpen(true)}
      />
      <Sidebar filter={filter} onFilter={setFilter} filterRef={filterRef}>
        <Section
          title="Current folder"
          action={
            <button
              type="button"
              className="section-action"
              title={allCollapsed ? 'Expand all' : 'Collapse all'}
              aria-label={allCollapsed ? 'Expand all' : 'Collapse all'}
              onClick={(e) => {
                e.preventDefault()
                e.stopPropagation()
                toggleAllDirs()
              }}
            >
              {allCollapsed ? '+' : '−'}
            </button>
          }
        >
          <FileTree
            tree={tree}
            filter={filter}
            collapsed={collapsedDirs}
            activePath={file?.path ?? null}
            cursorPath={cursorPath}
            onOpen={openFile}
            onToggleDir={toggleDir}
          />
        </Section>
        <Section title="Other Files" defaultOpen={false}>
          <OpenFolders
            folders={openFolders}
            activeId={folderID}
            onSwitch={switchFolder}
            onRemove={removeFolderSession}
            onClear={clearAllFolders}
          />
        </Section>
        <Section title="Recent (cross nvim)" defaultOpen={false}>
          <RecentFiles entries={recent} onOpen={openRecentFile} />
        </Section>
      </Sidebar>
      {view === 'highlights' ? (
        <HighlightsPanel ref={contentRef} highlights={highlights} onDelete={deleteHighlightById} />
      ) : (
        <MarkdownView ref={contentRef} file={file} error={fileError} />
      )}
      {bar && file && view === 'file' && (
        <SelectionBar
          x={bar.x}
          y={bar.y}
          onCopyRef={copyRef}
          onClip={addClip}
          onSaveHighlight={saveHighlightAction}
        />
      )}
      {clipsOpen && (
        <ClipsPanel
          clips={clipList}
          focusId={clipFocusId}
          onCopy={copyClip}
          onCopyAll={copyAllClips}
          onRemove={removeClip}
          onUpdateComment={updateClipComment}
          onClear={clearClips}
          onClose={() => setClipsOpen(false)}
        />
      )}
      <div className="backdrop" onClick={() => setSidebarOpen(false)} />
      <Toast message={toastMsg} />
      <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  )
}
