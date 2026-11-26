import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth/AuthContext'
import { STAFF_ROLES } from '../constants'
import Thumb from '../components/Thumb'
import AudiencePicker from '../components/AudiencePicker'
import Pagination from '../components/Pagination'
import './Nutri.css'
import AudienceTags from '../components/AudienceTags'
const PAGE_SIZE = 9

export default function Recipes() {
  const { user } = useAuth()
  const isStaff = STAFF_ROLES.includes(user.role)
  const [data, setData] = useState({ items: [], total: 0 })
  const [q, setQ] = useState('')
  const [mine, setMine] = useState(false)
  const [safeOnly, setSafeOnly] = useState(false)
  const [page, setPage] = useState(1)
const [goal, setGoal] = useState('')
const [goalList, setGoalList] = useState([])
const [myGoals, setMyGoals] = useState([])

useEffect(() => {
  api.lookups().then(l => setGoalList(l.goals)).catch(() => {})
  api.getProfile().then(p => setMyGoals(p.goals ?? [])).catch(() => {})
}, [])
  const load = useCallback(
    () => api.recipes(q, mine, safeOnly, page, PAGE_SIZE, goal).then(setData).catch(() => setData({ items: [], total: 0 })),
    [q, mine, safeOnly, page, goal]
  )

  useEffect(() => {
    const t = setTimeout(load, 250)
    return () => clearTimeout(t)
  }, [load])

  const reset = fn => v => { fn(v); setPage(1) }

  return (
    <>
      <div className="page-top">
        <div>
          <h1>Recepti</h1>
          <p className="page__subtitle">Nutrijenti i alergeni se računaju iz sastojaka.</p>
        </div>
        {isStaff && <Link className="btn link-btn" to="/recipe-new">+ Novi recept</Link>}
      </div>

      <div className="toolbar">
        <input placeholder="Pretraga recepata..." value={q} onChange={e => reset(setQ)(e.target.value)} />
        {isStaff && (
          <label className="chip-toggle">
            <input type="checkbox" checked={mine} onChange={e => reset(setMine)(e.target.checked)} /> Samo moji
          </label>
        )}
        <label className="chip-toggle">
          <input type="checkbox" checked={safeOnly} onChange={e => reset(setSafeOnly)(e.target.checked)} /> Bez mojih alergena
        </label>
        <select value={goal} onChange={e => { setGoal(e.target.value); setPage(1) }}>
  <option value="">Svi ciljevi</option>
  {goalList.map(g => <option key={g} value={g}>{g}</option>)}
</select>
      </div>

      {data.items.length === 0 ? (
        <section className="card"><p className="empty">Nema recepata.</p></section>
      ) : (
        <div className="cards">
          {data.items.map(r => (
            <Link key={r.id} to={`/recipes/${r.id}`} className="card tile">
              <Thumb src={r.imageUrl} alt={r.name} size="cover" />
              <h3>{r.name}</h3>
              {r.description && <p className="muted">{r.description}</p>}
              <div className="tile__macros">
                <span className="badge">{Math.round(r.perServing.calories)} kcal</span>
                <span className="badge">P {Math.round(r.perServing.protein)} g</span>
                <span className="badge">UH {Math.round(r.perServing.carbs)} g</span>
                <span className="badge">M {Math.round(r.perServing.fat)} g</span>
              </div>
              <span className="muted">po porciji · {r.servings} {r.servings === 1 ? 'porcija' : 'porcija'} · {r.authorName}</span>
              {r.containsMyAllergens && <span className="badge badge--red">Sadrži tvoje alergene</span>}
            <AudienceTags goals={r.goals} safeFor={r.safeFor} />
{r.goals?.some(g => myGoals.includes(g)) && <span className="badge badge--mine">Za tvoj cilj</span>}
            </Link>
            
          ))}
        </div>
      )}
      <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onChange={setPage} />
    </>
  )
}