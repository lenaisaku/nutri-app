import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import Thumb from './Thumb'
import './Suggestions.css'

export default function RecipesForYou() {
  const [items, setItems] = useState([])
  useEffect(() => {
    api.recipes('', false, true, 1, 3).then(r => setItems(r.items)).catch(() => {})
  }, [])

  if (items.length === 0) return null

  return (
    <section className="card dash__section">
      <div className="sug__head">
        <h3>Recepti za tebe</h3>
        <Link className="link" to="/recipes">Svi recepti</Link>
      </div>
      <ul className="list">
        {items.map(r => (
          <li key={r.id}>
            <Link className="sug__recipe" to={`/recipes/${r.id}`}>
              <Thumb src={r.imageUrl} alt={r.name} />
              <span>{r.name}</span>
            </Link>
            <span className="badge">{Math.round(r.perServing.calories)} kcal</span>
          </li>
        ))}
      </ul>
    </section>
  )
}