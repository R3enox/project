export interface Character {
  id: number
  name: string
  status: string
  species: string
  image: string
}

interface CharactersResponse {
  results: Character[]
}

const DEFAULT_API_URL = 'https://rickandmortyapi.com/api'
const API_URL = (import.meta.env.VITE_API_URL || DEFAULT_API_URL).replace(/\/+$/, '')

export async function fetchCharacters(signal?: AbortSignal): Promise<Character[]> {
  const response = await fetch(`${API_URL}/character`, { signal })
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
  return characters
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
