import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import Chip from '../components/Chip'
import { useConfirm } from '../components/ConfirmDialog'
import './Codebooks.css'
import { useAuth } from '../auth/AuthContext'
import Pagination from '../components/Pagination'

const KINDS = [
  { key: 'allergens', label: 'Alergeni' },
  { key: 'goals', label: 'Ciljevi' },
  { key: 'categories', label: 'Kategorije' },
]
const NUTRIENTS = ['Protein', 'Ugljeni hidrati', 'Masti', 'Vlakna']
const toggle = (list, name) => (list.includes(name) ? list.filter(x => x !== name) : [...list, name])
const adjustLabel = p => (!p ? 'održavanje (0%)' : p < 0 ? `deficit ${Math.abs(p)}%` : `suficit ${p}%`)
export default function Codebooks() {
  const { user } = useAuth()
  const isAdmin = user.role === 'Admin'
  const isStaff = user.role === 'Admin' || user.role === 'Nutritionist'
  const [kind, setKind] = useState('allergens')
  const [items, setItems] = useState([])
  const [name, setName] = useState('')
  const [nutrients, setNutrients] = useState([])
  const [msg, setMsg] = useState(null)
  const confirm = useConfirm()
  const [editing, setEditing] = useState(null)
  const [nutrientEditing, setNutrientEditing] = useState(null)
  const [page, setPage] = useState(1)
  const PAGE_SIZE = 10
  const [adjust, setAdjust] = useState('')
  const load = useCallback(
    () => api.adminLookups(kind).then(setItems).catch(() => setItems([])),
    [kind]
  )
  useEffect(() => { load() }, [load])

  function switchKind(k) {
    setKind(k)
    setPage(1)
    setNutrientEditing(null)
    setName('')
    setNutrients([])
    setMsg(null)
    setAdjust('')
  }

  async function run(action, okText) {
    setMsg(null)
    try {
      await action()
      if (okText) setMsg({ type: 'ok', text: okText })
      load()
    } catch (err) {
      setMsg({ type: 'error', text: err.message })
    }
  }

  async function add(e) {
    e.preventDefault()
    await run(
      () => api.addLookup(kind, name, kind === 'goals' ? nutrients : null,
        kind === 'goals' && adjust !== '' ? Number(adjust) : null),
      'Dodato.')
    setName('')
    setNutrients([])
    setAdjust('')
  }

  async function saveRename() {
    const next = editing.value.trim()
    if (!next || next === editing.name) return setEditing(null)
    await run(() => api.renameLookup(kind, editing.name, next), 'Preimenovano.')
    setEditing(null)
  }

  async function saveNutrients() {
    if (!nutrientEditing) return
    const { name, nutrients, adjust } = nutrientEditing
    await run(async () => {
      await api.updateLookupNutrients('goals', name, nutrients)
      await api.updateLookupCalorieAdjust(name, Number(adjust) || 0)
    }, 'Cilj je sačuvan.')
    setNutrientEditing(null)
  }

  async function remove(item) {
    const ok = await confirm({
      title: 'Brisanje stavke',
      message: `Stavka "${item.name}" biće obrisana.`,
      confirmText: 'Obriši',
      danger: true,
    })
    if (ok) run(() => api.deleteLookup(kind, item.name), 'Obrisano.')
  }

  return (
    <>
      <h1>Šifarnici</h1>
      <p className="page__subtitle">{isAdmin ? 'Upravljaj alergenima, ciljevima, kategorijama i favorizovanim nutrijentima.' : 'Možeš da dodaješ stavke i menjaš nutrijente koje ciljevi favorizuju. Izmenu naziva i brisanje radi administrator.'}</p>

      <div className="tabs">
        {KINDS.map(k => (
          <button key={k.key} className={`tabs__tab ${kind === k.key ? 'tabs__tab--on' : ''}`} onClick={() => switchKind(k.key)}>
            {k.label}
          </button>
        ))}
      </div>

      <form className="card codebooks__form" onSubmit={add}>
        <h3>Nova stavka</h3>
        <div className="codebooks__row">
          <input className="codebooks__input" placeholder="Naziv" value={name} onChange={e => setName(e.target.value)} required minLength={2} maxLength={60} />
          <button className="btn" type="submit">Dodaj</button>
        </div>
        {kind === 'goals' && (
          <>
            <h4 className="codebooks__sub">Koje nutrijente cilj favorizuje (za preporuke)</h4>
            <div className="chips">
              {NUTRIENTS.map(n => (
                <Chip key={n} label={n} checked={nutrients.includes(n)} onChange={() => setNutrients(toggle(nutrients, n))} />
              ))}
            </div>
            <label className="codebooks__adjust">
              Kalorije (%):
              <input type="number" min="-30" max="30" step="1" placeholder="0" value={adjust} onChange={e => setAdjust(e.target.value)} />
              <span className="muted">negativno = deficit (gubitak), pozitivno = suficit (masa), prazno = održavanje</span>
            </label>
          </>
        )}
      </form>

      {msg && <div className={`alert alert--${msg.type} codebooks__msg`}>{msg.text}</div>}

      <section className="card">
        {items.length === 0 ? (
          <p className="empty">Nema stavki.</p>
        ) : (
          <table className="table">
            <thead><tr><th>Naziv</th><th>Koristi se</th><th></th></tr></thead>
            <tbody>
              {items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map(i => (
                <tr key={i.name}>
                  <td>
                    {editing?.name === i.name ? (
                      <input
                        className="inline-input"
                        autoFocus
                        value={editing.value}
                        maxLength={60}
                        onChange={e => setEditing({ ...editing, value: e.target.value })}
                        onKeyDown={e => {
                          if (e.key === 'Enter') saveRename()
                          if (e.key === 'Escape') setEditing(null)
                        }}
                      />
                    ) : i.name}
                    {kind === 'goals' && i.nutrients?.length > 0 && <div className="muted">Favorizuje: {i.nutrients.join(', ')}</div>}
                    {kind === 'goals' && <div className="muted">Kalorije: {adjustLabel(i.calorieAdjust)}</div>}
                    {kind === 'goals' && nutrientEditing?.name === i.name && (
                      <>
                        <div className="chips codebooks__nutrients">
                          {NUTRIENTS.map(n => <Chip key={n} label={n} checked={nutrientEditing.nutrients.includes(n)} onChange={() => setNutrientEditing(v => ({ ...v, nutrients: toggle(v.nutrients, n) }))} />)}
                        </div>
                        <label className="codebooks__adjust">
                          Kalorije (%):
                          <input type="number" min="-30" max="30" step="1" value={nutrientEditing.adjust}
                            onChange={e => setNutrientEditing(v => ({ ...v, adjust: e.target.value }))} />
                          <span className="muted">negativno = deficit, pozitivno = suficit</span>
                        </label>
                      </>
                    )}
                  </td>
                  <td>{i.used}</td>
                  <td>
                    {(isStaff || isAdmin) && (
                      <div className="row-actions">
                        {isStaff && kind === 'goals' && nutrientEditing?.name === i.name ? (<>
                          <button className="btn btn--sm" onClick={saveNutrients}>Sačuvaj nutrijente</button>
                          <button className="btn btn--ghost btn--sm" onClick={() => setNutrientEditing(null)}>Otkaži</button>
                        </>) : isAdmin && editing?.name === i.name ? (
                          <>
                            <button className="btn btn--sm" onClick={saveRename}>Sačuvaj</button>
                            <button className="btn btn--ghost btn--sm" onClick={() => setEditing(null)}>Otkaži</button>
                          </>
                        ) : (
                          <>
                            {isStaff && kind === 'goals' && <button className="btn btn--ghost btn--sm" onClick={() => setNutrientEditing({ name: i.name, nutrients: i.nutrients || [], adjust: i.calorieAdjust ?? 0 })}>Podesi cilj</button>}
                            {isAdmin && <>
                              <button className="btn btn--ghost btn--sm" onClick={() => setEditing({ name: i.name, value: i.name })}>Preimenuj</button>
                              <button className="btn btn--outline-danger btn--sm" disabled={i.used > 0} onClick={() => remove(i)}>Obriši</button>
                            </>}
                          </>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <Pagination page={page} pageSize={PAGE_SIZE} total={items.length} onChange={setPage} />
    </>
  )
}