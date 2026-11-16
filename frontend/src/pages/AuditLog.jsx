import { useEffect, useState } from 'react'
import { api } from '../api'
import './AuditLog.css'

const LABELS = {
  ROLE_CHANGE: 'Promena uloge',
  NUTRITIONIST_APPROVED: 'Nutricionista odobren',
  NUTRITIONIST_REJECTED: 'Nutricionista odbijen',
  USER_BLOCKED: 'Nalog blokiran',
  USER_UNBLOCKED: 'Nalog odblokiran',
  USER_DELETED: 'Nalog obrisan',
  FOOD_CREATED: 'Namirnica dodata',
  FOOD_UPDATED: 'Namirnica izmenjena',
  FOOD_DELETED: 'Namirnica obrisana',
  LOOKUP_ADDED: 'Šifarnik: dodato',
  LOOKUP_RENAMED: 'Šifarnik: preimenovano',
  LOOKUP_DELETED: 'Šifarnik: obrisano',
}

export default function AuditLog() {
  const [entries, setEntries] = useState([])
  const [error, setError] = useState('')

  const load = () => api.audit(100).then(setEntries).catch(e => setError(e.message))
  useEffect(() => { load() }, [])

  return (
    <>
      <div className="audit__top">
        <div>
          <h1>Dnevnik akcija</h1>
          <p className="page__subtitle">Poslednjih 100 administrativnih akcija.</p>
        </div>
        <button className="btn btn--ghost" onClick={load}>Osveži</button>
      </div>

      {error && <div className="alert alert--error">{error}</div>}

      <section className="card">
        {entries.length === 0 ? (
          <p className="empty">Još nema zapisa.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Vreme</th><th>Ko</th><th>Akcija</th><th>Na čemu</th><th>Detalji</th></tr></thead>
              <tbody>
                {entries.map(e => (
                  <tr key={e.id}>
                    <td className="audit__time">{new Date(e.time).toLocaleString('sr-RS')}</td>
                    <td>{e.actor}</td>
                    <td><span className="badge">{LABELS[e.action] ?? e.action}</span></td>
                    <td>{e.target}</td>
                    <td className="audit__details">{e.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}