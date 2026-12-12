import type { AreaConfig } from '../data/locations'

type HeaderProps = {
  areas: AreaConfig[]
  selectedArea: AreaConfig
  onAreaChange: (areaName: string) => void
  radius: number
  onRadiusChange: (value: number) => void
  loading: boolean
}

export function Header({
  areas,
  selectedArea,
  onAreaChange,
  radius,
  onRadiusChange,
  loading,
}: HeaderProps) {
  const radiusOptions = [250, 500]
  const radiusAreas = areas.filter((area) => area.kind === 'radius')
  const localityAreas = areas.filter((area) => area.kind === 'locality')

  return (
    <header className="page-header">
      <div>
        <p className="eyebrow">Naturatlasen</p>
        <h1>Upptäck naturen och den biologiska mångfalden nära Mariehamn.</h1>
      </div>

      <div className="header-meta">
        <label className="area-picker">
          <span>Välj plats</span>
          <select
            value={selectedArea.name}
            onChange={(event) => onAreaChange(event.target.value)}
            disabled={loading}
          >
            <optgroup label="Mariehamn · sökradie">
              {radiusAreas.map((area) => (
                <option key={area.name} value={area.name}>
                  {area.name}
                </option>
              ))}
            </optgroup>
            <optgroup label="Åland · platsangivelser">
              {localityAreas.map((area) => (
                <option key={area.name} value={area.name}>
                  {area.name}
                </option>
              ))}
            </optgroup>
          </select>
        </label>

        {selectedArea.kind === 'radius' ? (
          <div className="radius-picker" aria-label="Välj sökradie">
            {radiusOptions.map((option) => (
              <button
                key={option}
                type="button"
                className={option === radius ? 'radius-button is-active' : 'radius-button'}
                onClick={() => onRadiusChange(option)}
                disabled={loading}
              >
                {option} meter
              </button>
            ))}
          </div>
        ) : (
          <p className="area-mode-note">Visar alla rapporter med denna platsangivelse.</p>
        )}
      </div>
    </header>
  )
}
