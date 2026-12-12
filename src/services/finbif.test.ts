import { describe, expect, it } from 'vitest'
import { LOCALITY_AREAS, TULLARNS_ANGAR } from '../data/locations'
import { getFinbifSourceUrl, mapFeatureToObservation } from './finbif'

describe('FinBIF observation mapping', () => {
  it('uses the Swedish common name when FinBIF provides one', () => {
    const observation = mapFeatureToObservation(
      {
        geometry: { coordinates: [19.94753, 60.09512] },
        properties: {
          Tieteellinen_nimi: 'Species example',
          Ruotsinkielinen_nimi: 'Svenskt namn',
          Yleiskielinen_nimi: 'Suomenkielinen nimi',
        },
      },
      TULLARNS_ANGAR.center.lat,
      TULLARNS_ANGAR.center.lon,
    )

    expect(observation?.swedishName).toBe('Svenskt namn')
  })

  it('does not treat Finnish common names as Swedish names', () => {
    const observation = mapFeatureToObservation(
      {
        geometry: { coordinates: [19.94753, 60.09512] },
        properties: {
          Tieteellinen_nimi: 'Species example',
          Ruotsinkielinen_nimi: 'None',
          Yleiskielinen_nimi: 'Suomenkielinen nimi',
          Suomenkielinen_nimi: 'Toinen suomenkielinen nimi',
        },
      },
      TULLARNS_ANGAR.center.lat,
      TULLARNS_ANGAR.center.lon,
    )

    expect(observation?.swedishName).toBeNull()
  })

  it('maps locality records without inventing a distance from a search center', () => {
    const observation = mapFeatureToObservation({
      geometry: { coordinates: [19.920746, 59.83909] },
      properties: { Tieteellinen_nimi: 'Species example' },
    })

    expect(observation?.distance).toBeNull()
  })

  it('builds a FINBIF URL filtered by exact locality and municipality', () => {
    const url = new URL(getFinbifSourceUrl(LOCALITY_AREAS[0]))

    expect(url.searchParams.get('filter-lang')).toBe('cql2-text')
    expect(url.searchParams.get('filter')).toBe(
      "Kunta = 'Lemland' AND Sijainti = 'Lemland, Lågskär'",
    )
  })
})
