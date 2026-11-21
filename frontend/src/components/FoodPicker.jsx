import { useEffect, useState } from 'react'
import { api } from '../api'
import './FoodPicker.css'

export default function FoodPicker({ selected, onSelect }) {
  const [q, setQ] = useState('')
  const [results, setResults] = useState([])
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const t = setTimeout(() => {
      api.searchFoods(q, 1, 6).then(r => setResults(r.items)).catch(() => setResults([]))
    }, 250)
    return () => clearTimeout(t)
  }, [q, open])

  function pick(food) {
    onSelect(food)
    setQ('')
    setOpen(false)
  }

  return (
    <div className="picker">
      <label className="field">
        <span>Namirnica</span>
        <input
          placeholder={selected ? selected.name : 'Pretraži namirnice...'}
          value={q}
          onChange={e => { setQ(e.target.value); setOpen(true) }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
        />
      </label>

      {selected && !open && (
        <span className="badge picker__selected">{selected.name} · {selected.caloriesPer100g} kcal/100 g</span>
      )}

      {open && (
        <ul className="picker__list">
          {results.length === 0 && <li className="picker__empty">Nema rezultata.</li>}
          {results.map(f => (
            <li key={f.id}>
              <button type="button" onMouseDown={() => pick(f)}>
                <span>{f.name}</span>
                <small>{f.caloriesPer100g} kcal</small>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
