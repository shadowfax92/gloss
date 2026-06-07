import { useEffect, useRef } from 'react'

interface Props {
  open: boolean
  onClose: () => void
}

const SHORTCUTS: [string, string][] = [
  ['j / k', 'move file selection'],
  ['Enter', 'open selected file'],
  ['/', 'focus filter'],
  ['g / G', 'top / bottom of file'],
  ['b', 'toggle sidebar'],
  ['c', 'clip selection'],
  ['y', 'copy selection with file:line ref'],
  ['Y', 'copy selection plain'],
  ['*', 'save selection as highlight'],
  ['?', 'this dialog'],
]

export default function HelpDialog({ open, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog ref={ref} className="help-dialog" onClose={onClose}>
      <h3>Keyboard shortcuts</h3>
      <ul>
        {SHORTCUTS.map(([k, desc]) => (
          <li key={k}>
            <kbd>{k}</kbd> — {desc}
          </li>
        ))}
      </ul>
      <form method="dialog">
        <button>close</button>
      </form>
    </dialog>
  )
}
