import { afterEach, describe, expect, it, vi } from 'vitest'
import { LOCALITY_AREAS, TULLARNS_ANGAR } from '../data/locations'
import { fetchStaticObservations } from './staticObservations'

describe('static observations', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('loads the static file for the selected area and radius', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ features: [], updatedAt: '2026-12-05T00:00:00.000Z' })),
    )
    vi.stubGlobal('fetch', fetchMock)

    const result = await fetchStaticObservations(TULLARNS_ANGAR, 250)

    expect(String(fetchMock.mock.calls[0]?.[0])).toMatch(/data\/tullarns-angar-250\.json$/)
    expect(result.updatedAt).toBe('2026-12-05T00:00:00.000Z')
  })

  it('reports a missing static data file', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 404 })))

    await expect(fetchStaticObservations(TULLARNS_ANGAR, 250)).rejects.toThrow(
      'Kunde inte läsa observationsdata.',
    )
  })

  it('loads all static observations for a locality without a radius', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ features: [], updatedAt: '2026-12-05T00:00:00.000Z' })),
    )
    vi.stubGlobal('fetch', fetchMock)

    await fetchStaticObservations(LOCALITY_AREAS[0])

    expect(String(fetchMock.mock.calls[0]?.[0])).toMatch(/data\/ahvenanmaa-lagskar\.json$/)
  })
})
