import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { useConfirm } from '../components/ConfirmDialog'
import './Nutri.css'
import AudienceTags from '../components/AudienceTags'
import AudiencePicker from '../components/AudiencePicker'
export default function Plans() {
  const confirm = useConfirm()
  const [plans, setPlans] = useState([])
  const [error, setError] = useState('')

  const load = useCallback(
    () => api.plans().then(setPlans).catch(e => setError(e.message)),
    []
  )
  useEffect(() => { load() }, [load])

  async function remove(p) {
    const ok = await confirm({
      title: 'Brisanje plana',
      message: `Plan "${p.name}" biće obrisan i nestaje i kod klijenata kojima je dodeljen (${p.clients}).`,
      confirmText: 'Obriši',
      danger: true,
    })
    if (!ok) return
    try {
      await api.deletePlan(p.id)
      load()
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <>
      <div className="page-top">
        <div>
          <h1>Planovi ishrane</h1>
          <p className="page__subtitle">Nedeljni planovi koje dodeljuješ klijentima.</p>
        </div>
        <Link className="btn link-btn" to="/plans/new">+ Novi plan</Link>
      </div>

      {error && <div className="alert alert--error">{error}</div>}

      <section className="card">
        {plans.length === 0 ? (
          <p className="empty">Još nemaš planova.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Naziv</th><th>Stavki</th><th>Klijenata</th><th></th></tr></thead>
              <tbody>
                {plans.map(p => (
                  <tr key={p.id}>
                    <td>{p.name}<AudienceTags goals={p.goals} safeFor={p.safeFor} /></td>
                    <td>{p.items}</td>
                    <td>{p.clients}</td>
                    <td>
                      <div className="row-actions">
                        <Link className="btn btn--ghost btn--sm link-btn" to={`/plans/${p.id}/edit`}>Otvori</Link>
                        <button className="btn btn--outline-danger btn--sm" onClick={() => remove(p)}>Obriši</button>
                      </div>
                    </td>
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