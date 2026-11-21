import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api } from '../api'
import FoodPicker from '../components/FoodPicker'
import { useConfirm } from '../components/ConfirmDialog'
import './Nutri.css'
import './SimilarFoods.css'

export default function SimilarFoods() {
  const { id } = useParams()
  const confirm = useConfirm()
  const [food, setFood] = useState(null)
  const [linked, setLinked] = useState([])
  const [suggestions, setSuggestions] = useState([])
  const [scores, setScores] = useState({})   
  const [msg, setMsg] = useState(null)

  const load = useCallback(async () => {
    try {
      const [f, l, s] = await Promise.all([api.getFood(id), api.similar(id), api.similarSuggestions(id)])
      setFood(f)
      setLinked(l)
      setSuggestions(s)
      setScores(Object.fromEntries(l.map(x => [x.id, x.score])))
    } catch (e) {
      setMsg({ type: 'error', text: e.message })
    }
  }, [id])

  useEffect(() => { load() }, [load])

  async function link(otherId, score) {
    setMsg(null)
    try {
      await api.linkSimilar(id, otherId, score)
      await load()
    } catch (e) {
      setMsg({ type: 'error', text: e.message })
    }
  }

  async function unlink(item) {
    const ok = await confirm({
      title: 'Raskid veze',
      message: `"${item.name}" više neće biti predlog zamene za "${food.name}".`,
      confirmText: 'Ukloni',
      danger: true,
    })
    if (!ok) return
    try {
      await api.unlinkSimilar(id, item.id)
      load()
    } catch (e) {
      setMsg({ type: 'error', text: e.message })
    }
  }

  if (!food) return <p className="loading">{msg ? msg.text : 'Učitavanje...'}</p>

  return (
    <>
      <Link to="/foods" className="back">← Nazad na namirnice</Link>
      <h1>Slične namirnice: {food.name}</h1>
      <p className="page__subtitle">
        Ove namirnice korisnici dobijaju kao alternativu (npr. kad su alergični na polaznu).
        Veća ocena znači bolja zamena.
      </p>

      {msg && <div className={`alert alert--${msg.type}`}>{msg.text}</div>}

      <div className="stack">
        <section className="card">
          <h3>Povezano ({linked.length})</h3>
          {linked.length === 0 ? (
            <p className="empty">Još nema povezanih namirnica.</p>
          ) : (
            <ul className="list">
              {linked.map(s => (
                <li key={s.id} className="sim__row">
                  <span className="sim__name">{s.name} <small className="muted">{s.caloriesPer100g} kcal</small></span>
                  <span className="sim__score">
                    <input
                      type="range" min="0.1" max="1" step="0.05"
                      value={scores[s.id] ?? s.score}
                      onChange={e => setScores(p => ({ ...p, [s.id]: Number(e.target.value) }))}
                      onPointerUp={() => scores[s.id] !== s.score && link(s.id, scores[s.id])}
                      onKeyUp={() => scores[s.id] !== s.score && link(s.id, scores[s.id])}
                    />
                    <span className="badge">{Number(scores[s.id] ?? s.score).toFixed(2)}</span>
                  </span>
                  <button className="btn btn--outline-danger btn--sm" onClick={() => unlink(s)}>Ukloni</button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <h3>Dodaj ručno</h3>
          <FoodPicker selected={null} onSelect={f => link(f.id, 0.7)} />
          <p className="muted sim__hint">Izabrana namirnica se povezuje sa ocenom 0.70, koju posle možeš da promeniš klizačem.</p>
        </section>

        <section className="card">
          <h3>Predlozi iz iste kategorije</h3>
          {suggestions.length === 0 ? (
            <p className="empty">Nema predloga (namirnica nema kategoriju ili su sve već povezane).</p>
          ) : (
            <ul className="list">
              {suggestions.map(s => (
                <li key={s.id}>
                  <span>{s.name} <small className="muted">{s.caloriesPer100g} kcal</small></span>
                  <span className="sim__score">
                    <span className="badge">{s.score.toFixed(2)}</span>
                    <button className="btn btn--sm" onClick={() => link(s.id, s.score)}>Poveži</button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}