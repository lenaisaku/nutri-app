import { useEffect, useState, useCallback } from 'react'
import { api } from '../api'
import './AuditLog.css'
import Pagination from '../components/Pagination'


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
  CLIENT_PREFS_UPDATED: 'Nutricionista izmenio ciljeve/alergije klijenta',
  ANNOUNCEMENT_SENT: 'Obaveštenje poslato',
  SESSIONS_REVOKED: 'Korisnik odjavljen',
  LOOKUP_ADJUST_UPDATED: 'Šifarnik: kalorijsko prilagođavanje',
}

export default function AuditLog() {
  const [error, setError] = useState('')
  const PAGE_SIZE = 15
  const [data, setData] = useState({ items: [], total: 0 })
  const [page, setPage] = useState(1)

  const load = useCallback(
    () => api.audit(page, PAGE_SIZE).then(setData).catch(e => setError(e.message)),
    [page]
  )
  useEffect(() => { load() }, [load])

  return (
    <>
      <div className="audit__top">
        <div>
          <h1>Dnevnik akcija</h1>
          <p className="page__subtitle">Poslednjih 1000 administrativnih akcija.</p>
        </div>
        <button className="btn btn--ghost" onClick={load}>Osveži</button>
      </div>

      {error && <div className="alert alert--error">{error}</div>}

      <section className="card">
        {data.items.length === 0 ? (
          <p className="empty">Još nema zapisa.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Vreme</th><th>Ko</th><th>Akcija</th><th>Na čemu</th><th>Detalji</th></tr></thead>
              <tbody>
                {data.items.map(e => (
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
        <Pagination page={page} pageSize={PAGE_SIZE} total={data.total} onChange={setPage} />
      </section>
    </>
  )
}