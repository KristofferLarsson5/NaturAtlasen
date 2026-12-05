import areaDefinitions from '../../config/areas.json'

export type AreaConfig = {
  name: string
  slug: string
  center: {
    lat: number
    lon: number
  }
  description: string
}

export const TULLARNS_ANGAR: AreaConfig = areaDefinitions.tullarnsAngar
export const NABBEN: AreaConfig = areaDefinitions.nabben
export const BADHUSPARKEN: AreaConfig = areaDefinitions.badhusparken
export const AREAS: AreaConfig[] = [TULLARNS_ANGAR, NABBEN, BADHUSPARKEN]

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
