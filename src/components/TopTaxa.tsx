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
          {taxa.map((taxon, index) => (
            <li key={`${taxon.label}-${index}`} className="taxa-item">
              <div>
                <span className="rank">#{index + 1}</span>
                <strong>{capitalizeFirstLetter(taxon.label)}</strong>
                <span className="scientific-name">{taxon.scientificName}</span>
              </div>
              <span className="taxa-count">{taxon.count}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
