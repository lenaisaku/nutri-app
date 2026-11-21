import { MEAL_TYPES } from '../constants'
import { useConfirm } from './ConfirmDialog'
import './MealList.css'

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

  if (meals.length === 0) return <p className="empty">Još nema unosa.</p>

  return (
    <div className="meals">
      {MEAL_TYPES.map(type => {
        const items = meals.filter(m => m.mealType === type.value)
        if (items.length === 0) return null
        const sum = Math.round(items.reduce((s, m) => s + m.calories, 0))
        return (
          <div className="meals__group" key={type.value}>
            <div className="meals__head">
              <strong>{type.label}</strong>
              <span className="badge">{sum} kcal</span>
            </div>
            <ul className="list">
              {items.map(m => (
                <li key={m.id}>
                  <span>
                    {m.name} <small className="meals__grams">{m.grams} g</small>
                  </span>
                  <span className="meals__right">
                    <span>{Math.round(m.calories)} kcal</span>
                    <button className="btn btn--outline-danger btn--sm" onClick={() => remove(m)}>Obriši</button>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )
      })}
    </div>
  )
}
