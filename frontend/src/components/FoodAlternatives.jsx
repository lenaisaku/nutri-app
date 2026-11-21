import { useEffect, useState } from 'react'
import { api } from '../api'

export default function FoodAlternatives({ foodId, onPick }) {
    const [items, setItems] = useState(null)

    useEffect(() => {
        let alive = true
        setItems(null)
        api.alternatives(foodId)
            .then(r => alive && setItems(Array.isArray(r) ? r : (r?.items ?? [])))
            .catch(() => alive && setItems([]))
        return () => { alive = false }
    }, [foodId])

    if (items === null) return <p className="muted">Tražim zamenu…</p>
    if (!items.length) return <p className="empty">Nema bezbedne zamene.</p>

    return (
        <ul className="list">
            {items.map(f => (
                <li key={f.id}>
                    <span>
                        {f.name} <small className="muted">{f.caloriesPer100g} kcal</small>
                    </span>
                    <span>
                        {f.score != null && <span className="badge">{Number(f.score).toFixed(2)}</span>}{' '}
                        <button type="button" className="btn btn--sm" onClick={() => onPick(f)}>
                            Izaberi
                        </button>
                    </span>
                </li>
            ))}
        </ul>
    )
}