export interface Character {
  id: number
  name: string
  status: string
  species: string
  image: string
}

interface CharactersResponse {
  info: { next: string | null }
  results: Character[]
}

export interface CharactersPage {
  characters: Character[]
  hasNextPage: boolean
}

export interface FetchCharactersOptions {
  name?: string
  page?: number
  signal?: AbortSignal
}

// The API rate limit answers with 429 and "Retry-After: 5", but in practice the block
// lasts about 10 s. The 429 response has no CORS header, so the browser cannot read it:
// after a failure, callers retry after each of these delays in turn.
export const RETRY_DELAYS_MS = [5000, 10000, 20000]

const DEFAULT_API_URL = 'https://rickandmortyapi.com/api'
const API_URL = (import.meta.env.VITE_API_URL || DEFAULT_API_URL).replace(/\/+$/, '')

export async function fetchCharacters({
  name = '',
  page = 1,
  signal,
}: FetchCharactersOptions = {}): Promise<CharactersPage> {
  const params = new URLSearchParams()
  if (name) params.set('name', name)
  if (page > 1) params.set('page', String(page))
  const query = params.toString()

  const response = await fetch(`${API_URL}/character${query ? `?${query}` : ''}`, { signal })
  // The API answers a name filter with no matches with 404 "There is nothing here".
  // Without a name filter a 404 means a wrong API address, so it stays an error.
  if (response.status === 404 && name) {
    return { characters: [], hasNextPage: false }
  }
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`)
  }
  const data = (await response.json()) as Partial<CharactersResponse> | null
  if (!Array.isArray(data?.results)) {
    throw new Error('Unexpected response format: "results" is not an array')
  }
  const characters = data.results.filter(isCharacter)
  const dropped = data.results.length - characters.length
  if (dropped > 0) {
    console.warn(
      `Dropped ${dropped} of ${data.results.length} characters with an unexpected format`,
      data.results.filter((item) => !isCharacter(item)),
    )
  }
  return { characters, hasNextPage: typeof data.info?.next === 'string' }
}

function isCharacter(value: unknown): value is Character {
  if (typeof value !== 'object' || value === null) return false
  const item = value as Record<string, unknown>
  return (
    typeof item.id === 'number' &&
    typeof item.name === 'string' &&
    typeof item.status === 'string' &&
    typeof item.species === 'string' &&
    typeof item.image === 'string'
  )
}
