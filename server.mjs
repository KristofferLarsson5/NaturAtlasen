import { mkdirSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import express from 'express'
import { createServer as createViteServer } from 'vite'

const isProduction = process.env.NODE_ENV === 'production'
const port = Number(process.env.PORT ?? 5173)
const collection = 'ahvenanmaa_points'
const defaultLimit = 10000
const areas = {
  'Tullarns ängar': { lat: 60.09512, lon: 19.94753 },
  Nabben: { lat: 60.1137829, lon: 19.9472856 },
  Badhusparken: { lat: 60.0987919, lon: 19.9267776 },
}

mkdirSync('data', { recursive: true })
const database = new DatabaseSync('data/naturatlasen.sqlite')

database.exec(`
  CREATE TABLE IF NOT EXISTS observations (
    cache_key TEXT PRIMARY KEY,
    features TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )
`)

const app = express()
app.use(express.json({ limit: '2mb' }))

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

async function fetchAllFeatures(areaName, radiusMeters) {
  const area = areas[areaName]
  if (!area) {
    throw new Error(`Okänt område: ${areaName}`)
  }

  const bbox = buildBoundingBox(area.lat, area.lon, radiusMeters)
  const features = []
  let offset = 0
  let total = Infinity

  while (offset < total) {
    const params = new URLSearchParams({
      bbox: bbox.join(','),
      limit: String(defaultLimit),
      offset: String(offset),
      f: 'json',
    })
    const response = await fetch(
      `https://ogcapi.laji.fi/collections/${collection}/items?${params.toString()}`,
    )

    if (!response.ok) {
      throw new Error(`FinBIF svarade med status ${response.status}.`)
    }

    const data = await response.json()
    const page = Array.isArray(data.features) ? data.features : []
    features.push(...page)

    total = Number(data.numberMatched ?? data.total ?? features.length)
    const returned = Number(data.numberReturned ?? data.pageSize ?? page.length)
    if (returned <= 0 || page.length === 0) {
      break
    }

    offset += returned
  }

  return features
}

app.get('/api/observations/:areaName/:radius', (request, response) => {
  const cacheKey = `${request.params.areaName}:${request.params.radius}`
  const record = database.prepare(
    'SELECT features, updated_at AS updatedAt FROM observations WHERE cache_key = ?',
  ).get(cacheKey)

  if (!record) {
    response.status(404).json({ error: 'Ingen sparad data finns ännu.' })
    return
  }

  response.json({
    features: JSON.parse(record.features),
    updatedAt: record.updatedAt,
  })
})

app.post('/api/observations/:areaName/:radius', async (request, response) => {
  const radius = Number(request.params.radius)
  if (!Number.isFinite(radius) || radius <= 0) {
    response.status(400).json({ error: 'Ogiltig radie.' })
    return
  }

  try {
    const features = await fetchAllFeatures(request.params.areaName, radius)
    const updatedAt = new Date().toISOString()
    const cacheKey = `${request.params.areaName}:${radius}`

    database.prepare(`
      INSERT INTO observations (cache_key, features, updated_at)
      VALUES (?, ?, ?)
      ON CONFLICT(cache_key) DO UPDATE SET
        features = excluded.features,
        updated_at = excluded.updated_at
    `).run(cacheKey, JSON.stringify(features), updatedAt)

    response.json({ features, updatedAt })
  } catch (error) {
    response.status(502).json({
      error: error instanceof Error ? error.message : 'Kunde inte uppdatera data från FinBIF.',
    })
  }
})

if (isProduction) {
  app.use(express.static('dist'))
  app.use((_request, response) => {
    response.sendFile(`${process.cwd()}/dist/index.html`)
  })
} else {
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  })
  app.use(vite.middlewares)
}

app.listen(port, '0.0.0.0', () => {
  console.log(`NaturAtlasen körs på http://localhost:${port}`)
})
