import { useEffect, useState } from 'react'
import { api } from '../api'
import Chip from './Chip'

const toggle = (list, name) => (list.includes(name) ? list.filter(x => x !== name) : [...list, name])

export default function AudiencePicker({ goals, safeFor, onGoals, onSafeFor }) {
  const [lk, setLk] = useState({ goals: [], allergens: [] })
  useEffect(() => { api.lookups().then(setLk).catch(() => {}) }, [])

  return (
    <div className="aud">
      <h4 className="foods__sub">Namenjeno za cilj</h4>
      <div className="chips">
        {lk.goals.map(g => (
          <Chip key={g} label={g} checked={goals.includes(g)} onChange={() => onGoals(toggle(goals, g))} />
        ))}
      </div>

      <h4 className="foods__sub">Bez alergena (pogodno za osobe alergične na)</h4>
      <div className="chips">
        {lk.allergens.map(a => (
          <Chip key={a} label={a} checked={safeFor.includes(a)} onChange={() => onSafeFor(toggle(safeFor, a))} />
        ))}
      </div>
      <p className="muted">Sistem odbija čuvanje ako sastojci sadrže alergen koji si označio kao izbegnut.</p>
    </div>
  )
}