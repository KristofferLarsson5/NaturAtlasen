import { describe, expect, it } from 'vitest'
import { AREAS, LOCALITY_AREAS, RADIUS_AREAS } from './locations'

describe('location presets', () => {
  it('keeps the existing Mariehamn search areas', () => {
    expect(RADIUS_AREAS.map((area) => area.name)).toEqual([
      'Tullarns ängar',
      'Nabben',
      'Badhusparken',
    ])
  })

  it('includes the selected Åland localities with exact source labels', () => {
    expect(LOCALITY_AREAS).toHaveLength(15)
    expect(LOCALITY_AREAS[0]).toMatchObject({
      kind: 'locality',
      municipality: 'Lemland',
      locality: 'Lemland, Lågskär',
    })
    expect(AREAS).toHaveLength(18)
  })
})
