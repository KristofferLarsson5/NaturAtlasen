import { SPECIES_PHOTOS } from '../data/speciesPhotos'

type TopTaxon = {
  label: string
  scientificName: string
  count: number
}

type TopTaxaProps = {
  taxa: TopTaxon[]
}

function capitalizeFirstLetter(value: string): string {
  const firstCharacter = value.charAt(0)
  return firstCharacter.toLocaleUpperCase('sv-SE') + value.slice(1)
}

export function TopTaxa({ taxa }: TopTaxaProps) {
  return (
    <section className="card list-card">
      <h2>15 vanligaste arterna</h2>

      {taxa.length === 0 ? (
        <p className="empty-state">Inga arter att visa för det valda området.</p>
      ) : (
        <ol className="taxa-list">
          {taxa.map((taxon, index) => {
            const photo = SPECIES_PHOTOS[taxon.scientificName]
            const label = capitalizeFirstLetter(taxon.label)

            return (
              <li key={`${taxon.label}-${index}`} className="taxa-item">
                {photo ? (
                  <figure className="taxa-photo">
                    <a href={photo.sourceUrl} target="_blank" rel="noreferrer">
                      <img
                        src={`${import.meta.env.BASE_URL}${photo.path}`}
                        alt={label}
                        loading="lazy"
                        decoding="async"
                      />
                    </a>
                    <figcaption className="taxa-photo__credit">
                      <a href={photo.sourceUrl} target="_blank" rel="noreferrer">
                        Foto: {photo.author} · beskuren
                      </a>
                      <a href={photo.licenseUrl} target="_blank" rel="noreferrer">
                        {photo.license}
                      </a>
                    </figcaption>
                  </figure>
                ) : (
                  <figure className="taxa-photo">
                    <div className="taxa-photo__placeholder" aria-hidden="true">
                      Bild saknas
                    </div>
                  </figure>
                )}
                <div className="taxa-item__details">
                  <span className="rank">#{index + 1}</span>
                  <strong>{label}</strong>
                  <span className="scientific-name">{taxon.scientificName}</span>
                </div>
                <span className="taxa-count">{taxon.count}</span>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
