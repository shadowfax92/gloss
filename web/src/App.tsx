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
} from './api'
import type { FileResponse, FolderSummary, Highlight, RecentEntry, TreeNode } from './types'
import { visibleFiles } from './lib/tree'
import { useTheme } from './hooks/useTheme'
import { useKeyboard } from './hooks/useKeyboard'
import { useSSE } from './sse'
import Topbar from './components/Topbar'
import Sidebar, { Section } from './components/Sidebar'
import FileTree from './components/FileTree'
import OpenFolders from './components/OpenFolders'
import RecentFiles from './components/RecentFiles'
import MarkdownView from './components/MarkdownView'
import HighlightsPanel from './components/HighlightsPanel'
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

  const filterRef = useRef<HTMLInputElement>(null)
  const contentRef = useRef<HTMLElement>(null)
  const folderIDRef = useRef(folderID)
  folderIDRef.current = folderID
  const fileRef = useRef(file)
  fileRef.current = file
  const toastTimer = useRef<number | undefined>(undefined)

  const files = useMemo(() => visibleFiles(tree, filter), [tree, filter])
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
    const data = await getTree(id)
    setTree(data.tree)
    setFolderRoot(data.root || '')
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
    onFoldersChanged: () => {
      loadFolders()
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
    onHelp: () => setHelpOpen(true),
  })

  return (
    <div className={`app ${sidebarOpen ? 'sidebar-open' : 'sidebar-closed'}`}>
      <Topbar
        folderRoot={folderRoot}
        theme={theme}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={toggleSidebar}
        onToggleTheme={toggleTheme}
        highlightCount={highlights.length}
        onHighlights={toggleHighlights}
        onHelp={() => setHelpOpen(true)}
      />
      <Sidebar filter={filter} onFilter={setFilter} filterRef={filterRef}>
        <Section title="Current folder">
          <FileTree
            tree={tree}
            filter={filter}
            activePath={file?.path ?? null}
            cursorPath={cursorPath}
            onOpen={openFile}
          />
        </Section>
        <Section title="Open folders">
          <OpenFolders folders={openFolders} activeId={folderID} onSwitch={switchFolder} />
        </Section>
        <Section title="Recent (cross nvim)">
          <RecentFiles entries={recent} onOpen={openRecentFile} />
        </Section>
      </Sidebar>
      {view === 'highlights' ? (
        <HighlightsPanel ref={contentRef} highlights={highlights} />
      ) : (
        <MarkdownView ref={contentRef} file={file} error={fileError} />
      )}
      <div className="backdrop" onClick={() => setSidebarOpen(false)} />
      <Toast message={toastMsg} />
      <HelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  )
}
