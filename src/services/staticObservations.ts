import type { AreaConfig } from '../data/locations'
import type { ObservationFeature } from '../types/observation'

export type StaticObservationData = {
  features: ObservationFeature[]
  updatedAt: string
}

export async function fetchStaticObservations(
  area: AreaConfig,
  radiusMeters?: number,
): Promise<StaticObservationData> {
  const fileName =
    area.kind === 'locality'
      ? `${area.slug}.json`
      : radiusMeters === undefined
        ? null
        : `${area.slug}-${radiusMeters}.json`

  if (fileName === null) {
    throw new Error('En sökradie krävs för det valda området.')
  }

  const response = await fetch(
    `${import.meta.env.BASE_URL}data/${fileName}`,
  )

  if (!response.ok) {
    throw new Error('Kunde inte läsa observationsdata. Försök igen senare.')
  }

  const data = (await response.json()) as Partial<StaticObservationData>
  if (!Array.isArray(data.features) || typeof data.updatedAt !== 'string') {
    throw new Error('Observationsfilen har ett ogiltigt format.')
  }

  return {
    features: data.features,
    updatedAt: data.updatedAt,
  }
}
