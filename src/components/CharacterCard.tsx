import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import { RETRY_DELAYS_MS, type Character } from '../api/characters'

interface CharacterCardProps {
  character: Character
  onOpen: () => void
}

// failures: how many loads of this image have failed.
// waiting: true while the next retry waits for RETRY_DELAYS_MS[failures - 1].
type ImageFailure = { image: string; failures: number; waiting: boolean }

// A pointer that moved farther than this between press and click was dragging, not clicking.
const DRAG_DISTANCE_PX = 5

export function CharacterCard({ character, onOpen }: CharacterCardProps) {
  const [failure, setFailure] = useState<ImageFailure | null>(null)
  const pressRef = useRef<{ x: number; y: number } | null>(null)
  const current = failure?.image === character.image ? failure : null
  const failures = current?.failures ?? 0
  const waiting = current?.waiting ?? false
  const failed = failures > RETRY_DELAYS_MS.length

  useEffect(() => {
    if (!waiting) return
    const image = character.image
    const timer = setTimeout(
      () => setFailure({ image, failures, waiting: false }),
      RETRY_DELAYS_MS[failures - 1],
    )
    return () => clearTimeout(timer)
  }, [waiting, failures, character.image])

  const handleImageError = () => {
    const nextFailures = failures + 1
    setFailure({
      image: character.image,
      failures: nextFailures,
      waiting: nextFailures <= RETRY_DELAYS_MS.length,
    })
  }

  // A click anywhere on the card opens the details, but not the click that ends a drag which
  // selected text: the user can still select and copy the text on the card. A text selection
  // left from before does not block a later click.
  const handleCardPointerDown = (event: PointerEvent<HTMLElement>) => {
    pressRef.current = { x: event.clientX, y: event.clientY }
  }
  const handleCardClick = (event: MouseEvent<HTMLElement>) => {
    const press = pressRef.current
    pressRef.current = null
    const dragged =
      press !== null &&
      Math.hypot(event.clientX - press.x, event.clientY - press.y) > DRAG_DISTANCE_PX
    if (dragged && window.getSelection()?.toString()) return
    onOpen()
  }

  return (
    <article
      data-testid="character-card"
      onPointerDown={handleCardPointerDown}
      onClick={handleCardClick}
      className="cursor-pointer overflow-hidden rounded-xl bg-white shadow-md ring-1 ring-slate-200 transition-shadow hover:shadow-lg has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-emerald-500 dark:bg-slate-800 dark:ring-slate-700"
    >
      {waiting ? (
        <div aria-hidden="true" className="aspect-square w-full animate-pulse bg-slate-200 dark:bg-slate-700" />
      ) : failed ? (
        <div
          data-testid="image-placeholder"
          className="flex aspect-square w-full items-center justify-center bg-slate-200 text-sm text-slate-600 dark:bg-slate-700 dark:text-slate-300"
        >
          Зображення недоступне
        </div>
      ) : (
        <img
          src={failures > 0 ? withRetryParam(character.image, failures) : character.image}
          alt=""
          loading="lazy"
          onError={handleImageError}
          className="aspect-square w-full object-cover"
        />
      )}
      <div className="space-y-1 p-4">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          {/* The keyboard way in. Its click bubbles to the card's onClick, which opens the details. */}
          <button type="button" className="cursor-pointer text-left focus-visible:outline-hidden">
            {character.name}
          </button>
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          <span className="font-medium text-slate-800 dark:text-slate-100">Статус:</span> {character.status}
        </p>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          <span className="font-medium text-slate-800 dark:text-slate-100">Вид:</span> {character.species}
        </p>
      </div>
    </article>
  )
}

// A new URL makes the browser send a new request instead of reusing the failed one.
// An address that URL cannot parse is returned as is: it fails to load again and the
// card shows the placeholder, instead of the render crashing.
function withRetryParam(image: string, attempt: number): string {
  try {
    const url = new URL(image, window.location.href)
    url.searchParams.set('retry', String(attempt))
    return url.toString()
  } catch {
    return image
  }
}
