import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import Chip from '../components/Chip'
import './Codebooks.css'

const KINDS = [
  { key: 'allergens', label: 'Alergeni' },
  { key: 'goals', label: 'Ciljevi' },
  { key: 'categories', label: 'Kategorije' },
]
const NUTRIENTS = ['Protein', 'Ugljeni hidrati', 'Masti', 'Vlakna']
const toggle = (list, name) => (list.includes(name) ? list.filter(x => x !== name) : [...list, name])

export default function Codebooks() {
  const [kind, setKind] = useState('allergens')
  const [items, setItems] = useState([])
  const [name, setName] = useState('')
  const [nutrients, setNutrients] = useState([])
  const [msg, setMsg] = useState(null)

  const load = useCallback(
    () => api.adminLookups(kind).then(setItems).catch(() => setItems([])),
    [kind]
  )
  useEffect(() => { load() }, [load])

  function switchKind(k) {
    setKind(k)
    setName('')
    setNutrients([])
    setMsg(null)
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
    await run(() => api.addLookup(kind, name, kind === 'goals' ? nutrients : null), 'Dodato.')
    setName('')
    setNutrients([])
  }

  function rename(item) {
    const next = window.prompt('Novi naziv:', item.name)
    if (next && next.trim() && next.trim() !== item.name)
      run(() => api.renameLookup(kind, item.name, next.trim()), 'Preimenovano.')
  }

  function remove(item) {
    if (window.confirm(`Obrisati "${item.name}"?`))
      run(() => api.deleteLookup(kind, item.name), 'Obrisano.')
  }

  return (
    <>
      <h1>Šifarnici</h1>
      <p className="page__subtitle">Alergeni, ciljevi i kategorije koje korisnici i namirnice koriste.</p>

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
              {items.map(i => (
                <tr key={i.name}>
                  <td>{i.name}</td>
                  <td>{i.used}</td>
                  <td>
                    <div className="row-actions">
                      <button className="btn btn--ghost btn--sm" onClick={() => rename(i)}>Preimenuj</button>
                      <button className="btn btn--outline-danger btn--sm" disabled={i.used > 0} onClick={() => remove(i)} title={i.used > 0 ? 'Stavka je u upotrebi' : ''}>
                        Obriši
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  )
}