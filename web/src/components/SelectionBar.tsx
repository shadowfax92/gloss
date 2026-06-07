interface Props {
  x: number
  y: number
  onCopyRef: () => void
  onClip: () => void
  onSaveHighlight: () => void
}

export default function SelectionBar({ x, y, onCopyRef, onClip, onSaveHighlight }: Props) {
  return (
    // preventDefault on mousedown so clicking a button doesn't clear the selection
    <div className="selection-bar" style={{ left: x, top: y }} onMouseDown={(e) => e.preventDefault()}>
      <button onClick={onCopyRef} title="Copy with file:line ref (y)">
        ⎘ ref
      </button>
      <button onClick={onClip} title="Add to session clips (c)">
        ✂ clip
      </button>
      <button onClick={onSaveHighlight} title="Save highlight (*)">
        ★
      </button>
    </div>
  )
}
