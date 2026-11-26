import { MEAL_TYPES } from '../constants'
import { useConfirm } from './ConfirmDialog'
import './MealList.css'
import AudienceTags from '../components/AudienceTags'
import AudiencePicker from './AudiencePicker'
const kcal = list => Math.round(list.reduce((s, m) => s + m.calories, 0))

export default function MealList({ meals, onRemove }) {
  const confirm = useConfirm()

  async function remove(m) {
    const ok = await confirm({
      title: 'Brisanje unosa',
      message: `Unos "${m.name}" (${m.grams} g) biće obrisan.`,
      confirmText: 'Obriši',
      danger: true,
    })
    if (ok) onRemove(m.id)
  }

  async function removeGroup(source, items) {
    const ok = await confirm({
      title: 'Brisanje grupe unosa',
      message: `"${source}" (${items.length} unosa) biće obrisano iz ovog obroka.`,
      confirmText: 'Obriši sve',
      danger: true,
    })
    if (!ok) return
    for (const m of items) await onRemove(m.id)
  }

  if (meals.length === 0) return <p className="empty">Još nema unosa.</p>

  const row = m => (
    <li key={m.id}>
      <span>{m.name} <small className="meals__grams">{m.grams} g</small></span>
      <span className="meals__right">
        <span>{Math.round(m.calories)} kcal</span>
        <button className="btn btn--outline-danger btn--sm" onClick={() => remove(m)}>Obriši</button>
      </span>
    </li>
  )

  return (
    <div className="meals">
      {MEAL_TYPES.map(type => {
        const items = meals.filter(m => m.mealType === type.value)
        if (items.length === 0) return null

        const manual = items.filter(m => !m.source)
        const sources = [...new Set(items.filter(m => m.source).map(m => m.source))]

        return (
          <div className="meals__group" key={type.value}>
            <div className="meals__head">
              <strong>{type.label}</strong>
              <span className="badge">{kcal(items)} kcal</span>
            </div>

            {manual.length > 0 && <ul className="list">{manual.map(row)}</ul>}

            {sources.map(src => {
              const group = items.filter(m => m.source === src)
              return (
                <div className="meals__source" key={src}>
                  <div className="meals__source-head">
                    <span className="badge">{src}</span>
                    <span className="meals__right">
                      <span className="muted">{kcal(group)} kcal</span>
                      <button className="btn btn--outline-danger btn--sm" onClick={() => removeGroup(src, group)}>
                        Obriši sve
                      </button>
                    </span>
                  </div>
                  <ul className="list">{group.map(row)}</ul>
                </div>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}