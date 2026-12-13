import { useEffect, useRef, useState } from 'react'
import { fetchCharacters, RETRY_DELAYS_MS, type Character } from './api/characters'
import { CharacterCard } from './components/CharacterCard'
import { CharacterDetails } from './components/CharacterDetails'
import { ErrorBoundary } from './components/ErrorBoundary'
import { SearchInput } from './components/SearchInput'
import { ThemeToggle } from './components/ThemeToggle'

const SEARCH_DELAY_MS = 300

type Status = 'loading' | 'idle' | 'error'

function App() {
  const [input, setInput] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [characters, setCharacters] = useState<Character[]>([])
  const [hasNextPage, setHasNextPage] = useState(false)
  const [status, setStatus] = useState<Status>('loading')
  const [attempt, setAttempt] = useState(0)
  const [resets, setResets] = useState(0)
  const [crashedGridKey, setCrashedGridKey] = useState<string | null>(null)
  // openId is new for every opening: it remounts the window and lets a late "close" event
  // from an earlier window be ignored.
  const [selected, setSelected] = useState<{ character: Character; openId: number } | null>(null)
  const nextOpenId = useRef(0)
  const sentinelRef = useRef<HTMLDivElement>(null)

  // A new search or a reset mounts a fresh ErrorBoundary.
  const gridKey = `${query}|${resets}`
  const gridCrashed = crashedGridKey === gridKey

  // Retry the request that failed: the current page.
  const retry = () => {
    setStatus('loading')
    setAttempt((value) => value + 1)
  }

  // After a render crash, load the list again from page 1, so no page is added twice.
  const resetList = () => {
    setPage(1)
    setCharacters([])
    setHasNextPage(false)
    setStatus('loading')
    setResets((value) => value + 1)
  }

  // Start a new search SEARCH_DELAY_MS after the last keystroke.
  useEffect(() => {
    const nextQuery = input.trim()
    if (nextQuery === query) return

    const timer = setTimeout(() => {
      setQuery(nextQuery)
      setPage(1)
      setCharacters([])
      setHasNextPage(false)
      setStatus('loading')
    }, SEARCH_DELAY_MS)

    return () => clearTimeout(timer)
  }, [input, query])

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    const load = async () => {
      for (const delay of RETRY_DELAYS_MS) {
        try {
          return await fetchCharacters({ name: query, page, signal })
        } catch (error) {
          // A 429 has no CORS header, so fetch rejects with a TypeError. HTTP status and
          // format errors are plain Errors from fetchCharacters: retrying them does not help.
          if (signal.aborted || !(error instanceof TypeError)) throw error
          console.warn(`Failed to load characters, retrying in ${delay} ms:`, error)
          await wait(delay, signal)
        }
      }
      return fetchCharacters({ name: query, page, signal })
    }

    load()
      .then((result) => {
        setCharacters((previous) =>
          page === 1 ? result.characters : [...previous, ...result.characters],
        )
        setHasNextPage(result.hasNextPage)
        setStatus('idle')
      })
      .catch((error: unknown) => {
        if (signal.aborted) return
        console.error('Failed to load characters:', error)
        setStatus('error')
      })

    return () => controller.abort()
  }, [query, page, attempt, resets])

  // Load the next page when the element under the grid scrolls into view.
  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel || status !== 'idle' || !hasNextPage || gridCrashed) return

    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      observer.disconnect()
      setStatus('loading')
      setPage((value) => value + 1)
    })
    observer.observe(sentinel)

    return () => observer.disconnect()
  }, [status, hasNextPage, gridCrashed])

  const isFirstPage = page === 1

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-8 dark:bg-slate-900">
      <div className="mx-auto max-w-6xl">
        <div className="mb-4 flex justify-end">
          <ThemeToggle />
        </div>

        <h1 className="mb-8 text-center text-3xl font-bold text-slate-900 dark:text-slate-100">
          Персонажі «Рік і Морті»
        </h1>

        <SearchInput value={input} onChange={setInput} />

        {status === 'loading' && isFirstPage && <Loading />}

        {status === 'error' && isFirstPage && <ErrorMessage onRetry={retry} />}

        {status === 'idle' && characters.length === 0 && (
          <p role="status" className="py-16 text-center text-slate-600 dark:text-slate-300">
            {query ? 'Нічого не знайдено' : 'Персонажів не знайдено.'}
          </p>
        )}

        {characters.length > 0 && !(isFirstPage && status !== 'idle') && (
          <ErrorBoundary
            key={gridKey}
            fallback={<ErrorMessage onRetry={resetList} />}
            onError={() => setCrashedGridKey(gridKey)}
          >
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {characters.map((character) => (
                <CharacterCard
                  key={character.id}
                  character={character}
                  onOpen={() => {
                    nextOpenId.current += 1
                    setSelected({ character, openId: nextOpenId.current })
                  }}
                />
              ))}
            </div>
          </ErrorBoundary>
        )}

        {status === 'loading' && !isFirstPage && <Loading />}

        {status === 'error' && !isFirstPage && (
          <div className="mt-8">
            <ErrorMessage onRetry={retry} />
          </div>
        )}

        <div ref={sentinelRef} aria-hidden="true" className="h-px" />
      </div>

      {selected && (
        <CharacterDetails
          key={selected.openId}
          character={selected.character}
          onClose={() => {
            const { openId } = selected
            setSelected((current) => (current?.openId === openId ? null : current))
          }}
        />
      )}
    </main>
  )
}

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms)
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer)
        reject(signal.reason)
      },
      { once: true },
    )
  })
}

function Loading() {
  return (
    <div role="status" className="flex flex-col items-center gap-3 py-16 text-slate-600 dark:text-slate-300">
      <div className="size-10 animate-spin rounded-full border-4 border-slate-300 border-t-emerald-500 dark:border-slate-600 dark:border-t-emerald-400" />
      <p>Завантаження…</p>
    </div>
  )
}

function ErrorMessage({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-center text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-200">
      <p role="alert">Не вдалося завантажити персонажів.</p>
      <button
        type="button"
        onClick={onRetry}
        className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 dark:focus-visible:outline-red-400"
      >
        Спробувати ще
      </button>
    </div>
  )
}

export default App
