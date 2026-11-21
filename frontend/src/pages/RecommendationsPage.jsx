import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'

export default function RecommendationsPage() {
    const [recs, setRecs] = useState([])

    useEffect(() => {
        api.recommendations()
            .then(setRecs)
            .catch(() => setRecs([]))
    }, [])

    return (
        <>
            <h1>Preporuke za tebe</h1>
            <p className="page__subtitle">Namirnice i obroci prilagođeni tvom cilju.</p>

            <section className="card dash__section">
                {recs.length === 0 ? (
                    <p className="empty">
                        Nema preporuka. <Link to="/profile">Izaberi cilj u profilu</Link>.
                    </p>
                ) : (
                    <ul className="list">
                        {recs.map(r => (
                            <li key={r.name}>
                                <span>{r.name}</span>
                                <span className="badge">{r.score.toFixed(1)}</span>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </>
    )
}