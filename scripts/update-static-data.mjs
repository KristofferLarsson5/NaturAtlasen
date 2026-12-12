import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import areaDefinitions from '../config/areas.json' with { type: 'json' }
import localityDefinitions from '../config/localities.json' with { type: 'json' }

const collection = 'ahvenanmaa_points'
const pageLimit = 10000
const radii = [250, 500]
const outputDirectory = fileURLToPath(new URL('../public/data/', import.meta.url))
const updatedAt = new Date().toISOString()

function buildBoundingBox(latitude, longitude, radiusMeters) {
  const latitudeDelta = radiusMeters / 111320
  const longitudeDelta = radiusMeters / (111320 * Math.cos(latitude * Math.PI / 180))

  return [
    longitude - longitudeDelta,
    latitude - latitudeDelta,
    longitude + longitudeDelta,
    latitude + latitudeDelta,
  ]
}

function keepDisplayFields(feature) {
  const properties = feature.properties ?? {}

  return {
    type: 'Feature',
    id: feature.id ?? null,
    geometry: feature.geometry,
    properties: {
      Tieteellinen_nimi: properties.Tieteellinen_nimi ?? null,
      Alkuperainen_nimi: properties.Alkuperainen_nimi ?? null,
      Ruotsinkielinen_nimi: properties.Ruotsinkielinen_nimi ?? null,
      Elioryhma: properties.Elioryhma ?? null,
      Aika: properties.Aika ?? null,
      Keruu_aloitus_pvm: properties.Keruu_aloitus_pvm ?? null,
      Lataus_pvm: properties.Lataus_pvm ?? null,
      Kunta: properties.Kunta ?? null,
      Sijainti: properties.Sijainti ?? null,
    },
  }
}

function quoteCqlValue(value) {
  return `'${value.replace(/'/g, "''")}'`
}

async function fetchAreaFeatures(area, radiusMeters) {
  const bbox = buildBoundingBox(area.center.lat, area.center.lon, radiusMeters)
  const features = []
  let offset = 0
  let total = Infinity

  while (offset < total) {
    const params = new URLSearchParams({
      bbox: bbox.join(','),
      limit: String(pageLimit),
      offset: String(offset),
      f: 'json',
    })
    const response = await fetch(
      `https://ogcapi.laji.fi/collections/${collection}/items?${params.toString()}`,
    )

    if (!response.ok) {
      throw new Error(`FinBIF svarade med status ${response.status} för ${area.name} (${radiusMeters} m).`)
    }

    const page = await response.json()
    const pageFeatures = Array.isArray(page.features) ? page.features : []
    features.push(...pageFeatures)
    total = Number(page.numberMatched ?? page.total ?? features.length)

    const returned = Number(page.numberReturned ?? page.pageSize ?? pageFeatures.length)
    if (!Number.isFinite(total) || returned <= 0 || pageFeatures.length === 0) {
      break
    }

    offset += returned
  }

  return features.map(keepDisplayFields)
}

async function fetchLocalityFeatures(locality) {
  const features = []
  let offset = 0
  let total = Infinity

  while (offset < total) {
    const filter = `Kunta = ${quoteCqlValue(locality.municipality)} AND Sijainti = ${quoteCqlValue(locality.locality)}`
    const params = new URLSearchParams({
      'filter-lang': 'cql2-text',
      filter,
      limit: String(pageLimit),
      offset: String(offset),
      properties: 'Tieteellinen_nimi,Alkuperainen_nimi,Ruotsinkielinen_nimi,Elioryhma,Aika,Keruu_aloitus_pvm,Lataus_pvm,Kunta,Sijainti',
      f: 'json',
    })
    const response = await fetch(
      `https://ogcapi.laji.fi/collections/${collection}/items?${params.toString()}`,
    )

    if (!response.ok) {
      throw new Error(`FinBIF svarade med status ${response.status} för ${locality.name}.`)
    }

    const page = await response.json()
    const pageFeatures = Array.isArray(page.features) ? page.features : []
    features.push(...pageFeatures)
    total = Number(page.numberMatched ?? page.total ?? features.length)

    const returned = Number(page.numberReturned ?? page.pageSize ?? pageFeatures.length)
    if (!Number.isFinite(total) || returned <= 0 || pageFeatures.length === 0) {
      break
    }

    offset += returned
  }

  return features.map(keepDisplayFields)
}

await mkdir(outputDirectory, { recursive: true })

for (const area of Object.values(areaDefinitions)) {
  for (const radius of radii) {
    const features = await fetchAreaFeatures(area, radius)
    const filePath = new URL(`../public/data/${area.slug}-${radius}.json`, import.meta.url)
    await writeFile(
      filePath,
      `${JSON.stringify({ updatedAt, features })}\n`,
      'utf8',
    )
    console.log(`Saved ${features.length} observations: ${area.name} (${radius} m)`)
  }
}

for (const locality of localityDefinitions) {
  const features = await fetchLocalityFeatures(locality)
  const filePath = new URL(`../public/data/${locality.slug}.json`, import.meta.url)
  await writeFile(
    filePath,
    `${JSON.stringify({ updatedAt, features })}\n`,
    'utf8',
  )
  console.log(`Saved ${features.length} observations: ${locality.name}`)
}
