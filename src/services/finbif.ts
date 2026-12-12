import { buildBoundingBox } from '../data/locations'
import type { AreaConfig } from '../data/locations'
import type { Observation, ObservationFeature } from '../types/observation'
import { calculateDistanceKm } from '../utils/distance'

const DEFAULT_LIMIT = 10000
const FINBIF_COLLECTION = 'ahvenanmaa_points'
const FINBIF_ITEMS_URL = `https://ogcapi.laji.fi/collections/${FINBIF_COLLECTION}/items`

function quoteCqlValue(value: string): string {
  return `'${value.replace(/'/g, "''")}'`
}

export function getFinbifSourceUrl(area: AreaConfig, radiusMeters?: number): string {
  if (area.kind === 'locality') {
    const filter = `Kunta = ${quoteCqlValue(area.municipality)} AND Sijainti = ${quoteCqlValue(area.locality)}`
    const params = new URLSearchParams({
      'filter-lang': 'cql2-text',
      filter,
      limit: String(DEFAULT_LIMIT),
      offset: '0',
      f: 'json',
    })

    return `${FINBIF_ITEMS_URL}?${params.toString()}`
  }

  if (radiusMeters === undefined) {
    throw new Error('En sökradie krävs för det valda området.')
  }

  const params = new URLSearchParams({
    bbox: buildBoundingBox(area.center.lat, area.center.lon, radiusMeters).join(','),
    limit: String(DEFAULT_LIMIT),
    offset: '0',
    f: 'json',
  })

  return `${FINBIF_ITEMS_URL}?${params.toString()}`
}

function normalizeText(value: unknown): string | null {
  if (typeof value === 'string') {
    const cleaned = value.trim()
    return cleaned.length > 0 && cleaned.toLowerCase() !== 'none' ? cleaned : null
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value)
  }

  return null
}

function getYearFromValue(value: unknown): number | null {
  const text = normalizeText(value)
  if (!text) {
    return null
  }

  const date = new Date(text)
  if (Number.isNaN(date.getTime())) {
    return null
  }

  const year = date.getFullYear()
  return Number.isFinite(year) ? year : null
}

function translateFinnishGroupName(groupName: string | null): string {
  const groupMap: Record<string, string> = {
    Linnut: 'Fåglar',
    'Hyönteiset ja hämähäkkieläimet': 'Insekter och spindeldjur',
    Putkilokasvit: 'Kärlväxter',
    'Matelijat ja sammakkoeläimet': 'Kräldjur och groddjur',
    Nisäkkäät: 'Däggdjur',
    Nilviäiset: 'Blötdjur',
    Kalat: 'Fiskar',
    Sienet: 'Svampar',
    'Lehtisammalet': 'Lummer',
    'Sammalet': 'Mossor',
  }

  return groupMap[groupName ?? ''] ?? groupName ?? 'Okänd grupp'
}

export function mapFeatureToObservation(
  feature: ObservationFeature,
  centerLatitude?: number,
  centerLongitude?: number,
): Observation | null {
  const properties = feature.properties ?? {}
  const coordinates = feature.geometry?.coordinates ?? []

  const latitude = Number(coordinates[1])
  const longitude = Number(coordinates[0])

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return null
  }

  const scientificName =
    normalizeText(properties.Tieteellinen_nimi) ??
    normalizeText(properties.Alkuperainen_nimi) ??
    'Okänt taxon'

  const swedishName = normalizeText(properties.Ruotsinkielinen_nimi)

  const group = translateFinnishGroupName(normalizeText(properties.Elioryhma))
  const dateValue =
    normalizeText(properties.Aika) ??
    normalizeText(properties.Keruu_aloitus_pvm) ??
    normalizeText(properties.Lataus_pvm) ??
    'Okänt datum'

  const year = getYearFromValue(properties.Aika) ?? getYearFromValue(properties.Keruu_aloitus_pvm)
  const distance =
    centerLatitude !== undefined && centerLongitude !== undefined
      ? Math.round(calculateDistanceKm(centerLatitude, centerLongitude, latitude, longitude) * 1000)
      : null

  return {
    id: normalizeText(feature.id) ?? `${latitude}-${longitude}-${dateValue}`,
    scientificName,
    swedishName,
    group,
    date: dateValue,
    year,
    latitude,
    longitude,
    distance,
  }
}

