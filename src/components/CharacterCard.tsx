import { useEffect, useState } from 'react'
import { RETRY_DELAYS_MS, type Character } from '../api/characters'

interface CharacterCardProps {
  character: Character
}

// failures: how many loads of this image have failed.
// waiting: true while the next retry waits for RETRY_DELAYS_MS[failures - 1].
type ImageFailure = { image: string; failures: number; waiting: boolean }

export function CharacterCard({ character }: CharacterCardProps) {
  const [failure, setFailure] = useState<ImageFailure | null>(null)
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

  return (
    <article
      data-testid="character-card"
      className="overflow-hidden rounded-xl bg-white shadow-md ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700"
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
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{character.name}</h2>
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
