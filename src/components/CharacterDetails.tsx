import { useEffect, useId, useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import type { Character } from '../api/characters'

interface CharacterDetailsProps {
  character: Character
  onClose: () => void
}

// An empty string, only spaces, "unknown" in any case, 0 or a missing value: the field is hidden.
function hasValue(value: string | number | undefined): value is string | number {
  if (value === undefined) return false
  if (typeof value === 'number') return value > 0
  const text = value.trim()
  return text !== '' && text.toLowerCase() !== 'unknown'
}

export function CharacterDetails({ character, onClose }: CharacterDetailsProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const pressedBackdrop = useRef(false)
  const [imageFailed, setImageFailed] = useState(false)
  const titleId = useId()

  // showModal() gives Esc, the backdrop, inert page content and focus return to the card.
  // There is no close() in the cleanup: in StrictMode it would fire "close" and call onClose.
  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  // showModal() makes the page inert but does not stop it from scrolling under the backdrop,
  // where the infinite scroll would load more pages.
  useEffect(() => {
    const root = document.documentElement
    const previous = root.style.overflow
    root.style.overflow = 'hidden'
    return () => {
      root.style.overflow = previous
    }
  }, [])

  // The content fills the whole <dialog> and the <dialog> itself never scrolls (no scrollbar
  // of its own), so a click with the <dialog> itself as target is on the backdrop. Both press and release must be there: a text selection that started
  // inside and ended outside does not close the window.
  const handlePointerDown = (event: PointerEvent<HTMLDialogElement>) => {
    pressedBackdrop.current = event.target === event.currentTarget
  }
  const handleClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (pressedBackdrop.current && event.target === event.currentTarget) {
      event.currentTarget.close()
    }
    pressedBackdrop.current = false
  }

  const fields: { label: string; value: string | number | undefined }[] = [
    { label: 'Статус', value: character.status },
    { label: 'Вид', value: character.species },
    { label: 'Тип', value: character.type },
    { label: 'Стать', value: character.gender },
    { label: 'Походження', value: character.origin },
    { label: 'Поточна локація', value: character.location },
    { label: 'Кількість епізодів', value: character.episodeCount },
  ]
  const visibleFields = fields.filter(
    (field): field is { label: string; value: string | number } => hasValue(field.value),
  )

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      // Esc and close() fire "close" in a later task. App ignores a late "close" from a
      // window that is no longer the open one, so it cannot close a window opened after it.
      onClose={onClose}
      onPointerDown={handlePointerDown}
      onClick={handleClick}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-hidden rounded-xl bg-white text-slate-900 shadow-xl ring-1 ring-slate-200 backdrop:bg-slate-900/60 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-700"
    >
      {/* Outside the scrolling area, so it stays in view when the content scrolls. */}
      <button
        type="button"
        aria-label="Закрити"
        onClick={() => dialogRef.current?.close()}
        className="absolute top-3 right-5 z-10 flex size-10 cursor-pointer items-center justify-center rounded-full bg-white/90 text-slate-800 shadow-md hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 dark:bg-slate-800/90 dark:text-slate-100 dark:hover:bg-slate-800"
      >
        {/* An SVG, not the "×" character: the font draws that glyph below the middle of its line. */}
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>

      <div className="max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain">
        {imageFailed ? (
          <div
            data-testid="details-image-placeholder"
            className="flex aspect-square w-full items-center justify-center bg-slate-200 text-sm text-slate-600 dark:bg-slate-700 dark:text-slate-300"
          >
            Зображення недоступне
          </div>
        ) : (
          <img
            src={character.image}
            alt=""
            onError={() => setImageFailed(true)}
            className="aspect-square w-full object-cover"
          />
        )}

        <div className="space-y-3 p-6">
          <h2 id={titleId} className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
            {character.name}
          </h2>
          <dl className="space-y-1">
            {visibleFields.map((field) => (
              <div key={field.label} className="text-sm text-slate-600 dark:text-slate-300">
                <dt className="inline font-medium text-slate-800 dark:text-slate-100">{field.label}:</dt>{' '}
                <dd className="inline">{field.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </dialog>
  )
}
