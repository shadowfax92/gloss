import { useEffect, useRef } from 'react'

export interface KeyHandlers {
  onDown?: () => void
  onUp?: () => void
  onOpen?: () => void
  onFilter?: () => void
  onTop?: () => void
  onBottom?: () => void
  onToggleSidebar?: () => void
  onClip?: () => void
  onCopyRef?: () => void
  onCopyPlain?: () => void
  onSaveHighlight?: () => void
  onHelp?: () => void
}

/** Global key bindings. Handlers are read via a ref so the listener attaches
 *  once; typing in inputs is never intercepted (except Escape to blur). */
export function useKeyboard(handlers: KeyHandlers) {
  const ref = useRef(handlers)
  ref.current = handlers

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        if (e.key === 'Escape') target.blur()
        return
      }
      const h = ref.current
      switch (e.key) {
        case 'j':
          e.preventDefault()
          h.onDown?.()
          break
        case 'k':
          e.preventDefault()
          h.onUp?.()
          break
        case 'Enter':
          e.preventDefault()
          h.onOpen?.()
          break
        case '/':
          e.preventDefault()
          h.onFilter?.()
          break
        case 'g':
          h.onTop?.()
          break
        case 'G':
          h.onBottom?.()
          break
        case 'b':
          h.onToggleSidebar?.()
          break
        case 'c':
          h.onClip?.()
          break
        case 'y':
          h.onCopyRef?.()
          break
        case 'Y':
          h.onCopyPlain?.()
          break
        case '*':
          h.onSaveHighlight?.()
          break
        case '?':
          h.onHelp?.()
          break
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])
}
