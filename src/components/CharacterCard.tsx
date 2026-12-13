import { useState } from 'react'
import type { Character } from '../api/characters'

interface CharacterCardProps {
  character: Character
}

export function CharacterCard({ character }: CharacterCardProps) {
  const [failedImage, setFailedImage] = useState<string | null>(null)
  const imageFailed = failedImage === character.image

  return (
    <article
      data-testid="character-card"
      className="overflow-hidden rounded-xl bg-white shadow-md ring-1 ring-slate-200"
    >
      {imageFailed ? (
        <div
          data-testid="image-placeholder"
          className="flex aspect-square w-full items-center justify-center bg-slate-200 text-sm text-slate-500"
        >
          Зображення недоступне
        </div>
      ) : (
        <img
          src={character.image}
          alt=""
          loading="lazy"
          onError={() => setFailedImage(character.image)}
          className="aspect-square w-full object-cover"
        />
      )}
      <div className="space-y-1 p-4">
        <h2 className="text-lg font-semibold text-slate-900">{character.name}</h2>
        <p className="text-sm text-slate-600">
          <span className="font-medium text-slate-800">Статус:</span> {character.status}
        </p>
        <p className="text-sm text-slate-600">
          <span className="font-medium text-slate-800">Вид:</span> {character.species}
        </p>
      </div>
    </article>
  )
}
