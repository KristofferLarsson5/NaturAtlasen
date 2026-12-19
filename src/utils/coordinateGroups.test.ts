import { describe, expect, it } from 'vitest'
import type { Observation } from '../types/observation'
import { groupObservationsByCoordinate } from './coordinateGroups'

function observation(id: string, latitude: number, longitude: number): Observation {
  return {
    id,
    scientificName: `Scientific ${id}`,
    swedishName: `Art ${id}`,
    group: 'Fåglar',
    date: '2026-01-01',
    year: 2026,
    latitude,
    longitude,
    distance: null,
  }
}

describe('coordinate groups', () => {
  it('groups observations at the same coordinate', () => {
    const groups = groupObservationsByCoordinate([
      observation('1', 60.280466, 19.827017),
      observation('2', 60.280466, 19.827017),
      observation('3', 60.278000, 19.834800),
    ])

    expect(groups).toHaveLength(2)
    expect(groups[0].observations).toHaveLength(2)
  })

  it('groups coordinates that differ only beyond six decimals', () => {
    const groups = groupObservationsByCoordinate([
      observation('1', 60.2804661, 19.8270171),
      observation('2', 60.2804662, 19.8270172),
    ])

    expect(groups).toHaveLength(1)
  })
})
