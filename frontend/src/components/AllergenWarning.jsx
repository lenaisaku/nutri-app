import './AllergenWarning.css'

export default function AllergenWarning({ check, onPick }) {
  if (!check?.hasConflict) return null

  return (
    <div className="allergen" role="alert">
      <strong>⚠ Upozorenje na alergene</strong>
      <p>Ova namirnica sadrži: {check.allergens.join(', ')}. To je u tvom profilu navedeno kao alergen.</p>

      {check.alternatives.length > 0 ? (
        <>
          <span className="allergen__label">Bezbedne alternative:</span>
          <div className="chips">
            {check.alternatives.map(a => (
              <button type="button" key={a.id} className="chip" onClick={() => onPick(a)}>
                {a.name} · {a.caloriesPer100g} kcal
              </button>
            ))}
          </div>
        </>
      ) : (
        <p>Nema pronađenih bezbednih alternativa.</p>
      )}
    </div>
  )
}
