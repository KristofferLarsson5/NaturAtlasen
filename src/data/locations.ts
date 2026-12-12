import areaDefinitions from '../../config/areas.json'
import localityDefinitions from '../../config/localities.json'

type AreaBase = {
  name: string
  slug: string
  description: string
}

export type RadiusAreaConfig = AreaBase & {
  kind: 'radius'
  center: {
    lat: number
    lon: number
  }
}

export type LocalityAreaConfig = AreaBase & {
  kind: 'locality'
  municipality: string
  locality: string
}

export type AreaConfig = RadiusAreaConfig | LocalityAreaConfig

function createRadiusArea(
  area: (typeof areaDefinitions)[keyof typeof areaDefinitions],
): RadiusAreaConfig {
  return {
    ...area,
    kind: 'radius',
  }
}

export const TULLARNS_ANGAR = createRadiusArea(areaDefinitions.tullarnsAngar)
export const NABBEN = createRadiusArea(areaDefinitions.nabben)
export const BADHUSPARKEN = createRadiusArea(areaDefinitions.badhusparken)
export const RADIUS_AREAS: RadiusAreaConfig[] = [TULLARNS_ANGAR, NABBEN, BADHUSPARKEN]
export const LOCALITY_AREAS: LocalityAreaConfig[] = localityDefinitions.map((place) => ({
  ...place,
  kind: 'locality',
  description: `Visar alla observationer med platsangivelsen "${place.locality}".`,
}))
export const AREAS: AreaConfig[] = [...RADIUS_AREAS, ...LOCALITY_AREAS]

export function buildBoundingBox(
  latitude: number,
  longitude: number,
  radiusMeters: number,
): [number, number, number, number] {
  const latDelta = radiusMeters / 1000 / 111.32
  const lonDelta = radiusMeters / 1000 / (111.32 * Math.cos((latitude * Math.PI) / 180))

  return [
    longitude - lonDelta,
    latitude - latDelta,
    longitude + lonDelta,
    latitude + latDelta,
  ]
}
