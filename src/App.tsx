import { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { GroupChart } from './components/GroupChart'
import { Header } from './components/Header'
import { StatCard } from './components/StatCard'
import { TopTaxa } from './components/TopTaxa'
import { YearChart } from './components/YearChart'
import { AREAS, RADIUS_AREAS, TULLARNS_ANGAR, type AreaConfig } from './data/locations'
import { getFinbifSourceUrl, mapFeatureToObservation } from './services/finbif'
import { fetchStaticObservations } from './services/staticObservations'
import type { Observation } from './types/observation'
import { groupObservationsByCoordinate } from './utils/coordinateGroups'
import { filterObservationsByRadius } from './utils/distance'
import { calculateObservationStats } from './utils/statistics'
import './App.css'

function mapStaticFeatures(
  features: Parameters<typeof mapFeatureToObservation>[0][],
  area: AreaConfig,
  radiusMeters: number,
) {
  const center = area.kind === 'radius' ? area.center : undefined

  return features
    .map((feature) => mapFeatureToObservation(feature, center?.lat, center?.lon))
    .filter((item): item is Observation => item !== null)
    .filter(
      (observation) =>
        area.kind === 'locality' ||
        (observation.distance !== null && observation.distance <= radiusMeters),
    )
}

function getGroupBreakdown(observations: Observation[]) {
  const groups = new Map<string, number>()

  for (const observation of observations) {
    groups.set(observation.group, (groups.get(observation.group) ?? 0) + 1)
  }

  return [...groups.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((left, right) => right.count - left.count)
}

function getYearBreakdown(observations: Observation[]) {
  const years = new Map<number, number>()

  for (const observation of observations) {
    if (typeof observation.year === 'number' && Number.isFinite(observation.year)) {
      years.set(observation.year, (years.get(observation.year) ?? 0) + 1)
    }
  }

  return [...years.entries()]
    .map(([year, count]) => ({ year, count }))
    .sort((left, right) => left.year - right.year)
}

function getTopTaxa(observations: Observation[]) {
  const taxa = new Map<string, { label: string; scientificName: string; count: number }>()

  for (const observation of observations) {
    const scientificName = observation.scientificName || 'Okänt taxon'
    const label = observation.swedishName || scientificName || 'Okänt taxon'
    const key = scientificName

    const existing = taxa.get(key) ?? {
      label,
      scientificName,
      count: 0,
    }

    existing.count += 1
    taxa.set(key, existing)
  }

  return [...taxa.values()]
    .sort((left, right) => right.count - left.count)
    .slice(0, 15)
}

function App() {
  const [selectedArea, setSelectedArea] = useState<AreaConfig>(TULLARNS_ANGAR)
  const [selectedRadius, setSelectedRadius] = useState<number>(250)
  const [observations, setObservations] = useState<Observation[]>([])
  const [loadedArea, setLoadedArea] = useState<AreaConfig | null>(null)
  const [fetchedRadius, setFetchedRadius] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const mapRef = useRef<HTMLDivElement | null>(null)
  const mapInstanceRef = useRef<L.Map | null>(null)
  const searchCircleRef = useRef<L.Circle | null>(null)
  const observationLayerRef = useRef<L.LayerGroup | null>(null)
  const areaMarkersRef = useRef(new Map<string, L.CircleMarker>())
  const resultsArea = loadedArea ?? selectedArea
  const resultsRadius = fetchedRadius ?? selectedRadius

  const filteredObservations = useMemo(
    () => {
      if (resultsArea.kind === 'locality') {
        return observations
      }

      return filterObservationsByRadius(
        observations,
        resultsArea.center.lat,
        resultsArea.center.lon,
        resultsRadius,
      )
    },
    [observations, resultsArea, resultsRadius],
  )

  const stats = useMemo(() => calculateObservationStats(filteredObservations), [filteredObservations])
  const groupData = useMemo(() => getGroupBreakdown(filteredObservations), [filteredObservations])
  const yearData = useMemo(() => getYearBreakdown(filteredObservations), [filteredObservations])
  const topTaxa = useMemo(() => getTopTaxa(filteredObservations), [filteredObservations])

  function handleAreaChange(areaName: string) {
    const nextArea = AREAS.find((area) => area.name === areaName)
    if (!nextArea) {
      return
    }

    setSelectedArea(nextArea)
    setError(null)
    setLoading(true)
  }

  function handleRadiusChange(radius: number) {
    setSelectedRadius(radius)
    setError(null)
    setLoading(true)
  }

  useEffect(() => {
    let active = true

    fetchStaticObservations(selectedArea, selectedRadius)
      .then((data) => {
        if (!active) {
          return
        }

        setObservations(mapStaticFeatures(data.features, selectedArea, selectedRadius))
        setLoadedArea(selectedArea)
        setFetchedRadius(selectedArea.kind === 'radius' ? selectedRadius : null)
      })
      .catch(() => {
        if (active) {
          setError('Kunde inte läsa den statiska observationsfilen.')
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [selectedArea, selectedRadius])

  useEffect(() => {
    if (!mapRef.current) {
      return
    }

    const map = L.map(mapRef.current, {
      zoomControl: false,
      attributionControl: true,
      scrollWheelZoom: false,
    }).setView([60.10, 19.95], 12)
    mapInstanceRef.current = map
    searchCircleRef.current = null
    areaMarkersRef.current.clear()

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map)
    observationLayerRef.current = L.layerGroup().addTo(map)

    return () => {
      map.remove()
      observationLayerRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapInstanceRef.current
    const observationLayer = observationLayerRef.current
    if (!map || !observationLayer) {
      return
    }

    observationLayer.clearLayers()

    if (selectedArea.kind === 'locality') {
      searchCircleRef.current?.remove()
      searchCircleRef.current = null
      areaMarkersRef.current.forEach((marker) => marker.remove())
      areaMarkersRef.current.clear()

      if (loadedArea?.slug !== selectedArea.slug) {
        map.setView([60, 20], 8)
        return
      }

      const bounds = L.latLngBounds([])
      groupObservationsByCoordinate(filteredObservations).forEach((group) => {
        const marker = L.circleMarker([group.latitude, group.longitude], {
          radius: Math.min(12, 4 + Math.log2(group.observations.length + 1)),
          color: '#ffffff',
          weight: 1,
          fillColor: '#4b8055',
          fillOpacity: 0.78,
        })
        const popup = document.createElement('div')
        popup.className = 'observation-popup'

        const heading = document.createElement('strong')
        heading.textContent = `${group.observations.length.toLocaleString('sv-SE')} observation${group.observations.length === 1 ? '' : 'er'} på denna plats`

        const taxa = new Map<string, { label: string; scientificName: string; count: number; id: string }>()
        group.observations.forEach((observation) => {
          const key = observation.scientificName
          const existing = taxa.get(key)
          if (existing) {
            existing.count += 1
          } else {
            taxa.set(key, {
              label: observation.swedishName ?? observation.scientificName,
              scientificName: observation.scientificName,
              count: 1,
              id: observation.id,
            })
          }
        })

        const list = document.createElement('ul')
        const sortedTaxa = [...taxa.values()]
          .sort((left, right) => right.count - left.count)
          .slice(0, 12)

        sortedTaxa.forEach((taxon) => {
            const item = document.createElement('li')
            const label = document.createElement('strong')
            label.textContent = taxon.label
            const details = document.createElement('span')
            details.textContent = `${taxon.scientificName} · ${taxon.count} observation${taxon.count === 1 ? '' : 'er'}`

            item.append(label, details)
            if (/^https?:\/\//i.test(taxon.id)) {
              const link = document.createElement('a')
              link.href = taxon.id
              link.target = '_blank'
              link.rel = 'noreferrer'
              link.textContent = 'Visa FinBIF-post'
              item.append(link)
            }
            list.append(item)
          })

        popup.append(heading, list)
        if (taxa.size > 12) {
          const remaining = document.createElement('div')
          remaining.className = 'observation-popup__remaining'
          remaining.textContent = `Och ${taxa.size - 12} ytterligare arter`
          popup.append(remaining)
        }
        marker.bindPopup(popup)
        observationLayer.addLayer(marker)
        bounds.extend([group.latitude, group.longitude])
      })

      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [28, 28], maxZoom: 14 })
      } else {
        map.setView([60, 20], 8)
      }
      return
    }

    const center: L.LatLngExpression = [selectedArea.center.lat, selectedArea.center.lon]
    if (searchCircleRef.current) {
      searchCircleRef.current.setLatLng(center)
      searchCircleRef.current.setRadius(selectedRadius)
    } else {
      searchCircleRef.current = L.circle(center, {
        radius: selectedRadius,
        color: '#1f5d48',
        weight: 2,
        fillColor: '#5d9077',
        fillOpacity: 0.18,
      }).addTo(map)
    }

    RADIUS_AREAS.forEach((area) => {
      const color = area.name === selectedArea.name ? '#1f5d48' : '#79a18d'
      const marker = areaMarkersRef.current.get(area.name)
      if (marker) {
        marker.setLatLng([area.center.lat, area.center.lon])
        marker.setRadius(area.name === selectedArea.name ? 9 : 7)
        marker.setStyle({ fillColor: color })
      } else {
        const newMarker = L.circleMarker([area.center.lat, area.center.lon], {
          radius: area.name === selectedArea.name ? 9 : 7,
          color: '#ffffff',
          weight: 2,
          fillColor: color,
          fillOpacity: 1,
        }).addTo(map)

        newMarker.bindPopup(`${area.name}<br>${area.center.lat.toFixed(7)}, ${area.center.lon.toFixed(7)}`)
        areaMarkersRef.current.set(area.name, newMarker)
      }
    })

    map.fitBounds(searchCircleRef.current.getBounds(), { padding: [24, 24] })
  }, [filteredObservations, loadedArea, selectedArea, selectedRadius])

  return (
    <div className="app-shell">
      <Header
        areas={AREAS}
        selectedArea={selectedArea}
        onAreaChange={handleAreaChange}
        radius={selectedRadius}
        onRadiusChange={handleRadiusChange}
        loading={loading}
      />

      <p className="site-note">
        {selectedArea.description}
        {loadedArea !== null ? (
          <> <a href={getFinbifSourceUrl(loadedArea, fetchedRadius ?? undefined)} target="_blank" rel="noreferrer">Visa data</a></>
        ) : null}
      </p>

      <p className="loading-status" role="status" aria-live="polite">
        {loading
          ? loadedArea !== null
            ? `Hämtar ${selectedArea.name}. Visar tills vidare resultat för ${loadedArea.name}${loadedArea.kind === 'radius' && fetchedRadius !== null ? `, ${fetchedRadius} m` : ''}.`
            : `Hämtar observationer för ${selectedArea.name}…`
          : ''}
      </p>

      {error ? (
        <div className="error-banner" role="alert">
          {error}
        </div>
      ) : null}

      <section className="stats-grid" aria-label="Statistiköversikt">
        <StatCard label="Totalt antal observationer" value={stats.total} accent="green" />
        <StatCard label="Antal unika arter" value={stats.uniqueTaxa} accent="sand" />
        <StatCard label="Antal organismgrupper" value={stats.groups} accent="green" />
        <StatCard label="Antal observationsår" value={stats.years} accent="blue" />
      </section>

      <section className="charts-grid">
        <GroupChart data={groupData} />
        <YearChart data={yearData} />
      </section>

      <section className="detail-panel">
        <TopTaxa taxa={topTaxa.map((taxon) => ({ ...taxon, label: taxon.label }))} />
      </section>

      <section className="map-panel card" aria-label="Översikt över koordinater">
        <div className="map-panel__header">
          <h2>{selectedArea.kind === 'radius' ? 'Sökområde på karta' : 'Observationsplatser på karta'}</h2>
          <span>
            {selectedArea.kind === 'radius'
              ? `${selectedArea.name} · ${selectedRadius} m radie (${selectedRadius * 2} m diameter)`
              : `${selectedArea.name} · ${filteredObservations.length.toLocaleString('sv-SE')} observationer`}
          </span>
        </div>

        <div
          ref={mapRef}
          className="map-viewport"
          role="img"
          aria-label={
            selectedArea.kind === 'radius'
              ? `Karta över ${selectedArea.name} med sökradie ${selectedRadius} meter`
              : `Karta med observationspunkter för ${selectedArea.name}`
          }
        />

        <div className="coordinate-list">
          {selectedArea.kind === 'locality' ? (
            <div className="coordinate-item">
              <div>
                <strong>{selectedArea.name}</strong>
                <span>{filteredObservations.length.toLocaleString('sv-SE')} observationer med denna platsangivelse.</span>
              </div>
            </div>
          ) : RADIUS_AREAS.map((area) => (
            <div key={area.name} className="coordinate-item">
              <div>
                <strong>{area.name}</strong>
                <span>{area.center.lat.toFixed(7)}, {area.center.lon.toFixed(7)}</span>
              </div>
              <a
                href={`https://www.openstreetmap.org/?mlat=${area.center.lat}&mlon=${area.center.lon}#map=15/${area.center.lat}/${area.center.lon}`}
                target="_blank"
                rel="noreferrer"
              >
                Öppna i karta
              </a>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

export default App
