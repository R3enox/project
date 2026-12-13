import { useEffect, useState } from 'react'
import { fetchCharacters, type Character } from './api/characters'
import { CharacterCard } from './components/CharacterCard'
import { ErrorBoundary } from './components/ErrorBoundary'

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'success'; characters: Character[] }

function App() {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  const retry = () => {
    setState({ status: 'loading' })
    setAttempt((value) => value + 1)
  }

  useEffect(() => {
    const controller = new AbortController()

    fetchCharacters(controller.signal)
      .then((characters) => setState({ status: 'success', characters }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        console.error('Failed to load characters:', error)
        setState({ status: 'error' })
      })

    return () => controller.abort()
  }, [attempt])

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-8">
      <div className="mx-auto max-w-6xl">
        <h1 className="mb-8 text-center text-3xl font-bold text-slate-900">
          Персонажі «Рік і Морті»
        </h1>

        {state.status === 'loading' && (
          <div role="status" className="flex flex-col items-center gap-3 py-16 text-slate-600">
            <div className="size-10 animate-spin rounded-full border-4 border-slate-300 border-t-emerald-500" />
            <p>Завантаження…</p>
          </div>
        )}

        {state.status === 'error' && <ErrorMessage onRetry={retry} />}

        {state.status === 'success' && state.characters.length === 0 && (
          <p role="status" className="py-16 text-center text-slate-600">
            Персонажів не знайдено.
          </p>
        )}

        {state.status === 'success' && state.characters.length > 0 && (
          <ErrorBoundary key={attempt} fallback={<ErrorMessage onRetry={retry} />}>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {state.characters.map((character) => (
                <CharacterCard key={character.id} character={character} />
              ))}
            </div>
          </ErrorBoundary>
        )}
      </div>
    </main>
  )
}

function ErrorMessage({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-center text-red-700">
      <p role="alert">Не вдалося завантажити персонажів.</p>
      <button
        type="button"
        onClick={onRetry}
        className="rounded-md bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
      >
        Спробувати ще
      </button>
    </div>
  )
}

export default App
