import type { Observation } from '../types/observation'

export type CoordinateGroup = {
  latitude: number
  longitude: number
  observations: Observation[]
}

export function groupObservationsByCoordinate(
  observations: Observation[],
): CoordinateGroup[] {
  const groups = new Map<string, CoordinateGroup>()

  for (const observation of observations) {
    const key = `${observation.latitude.toFixed(6)},${observation.longitude.toFixed(6)}`
    const existing = groups.get(key)

    if (existing) {
      existing.observations.push(observation)
    } else {
      groups.set(key, {
        latitude: observation.latitude,
        longitude: observation.longitude,
        observations: [observation],
      })
    }
  }

  return [...groups.values()]
}
