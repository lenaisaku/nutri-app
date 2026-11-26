export default function AudienceTags({ goals, safeFor }) {
  const g = goals ?? []
  const s = safeFor ?? []
  if (g.length === 0 && s.length === 0) return null
  return (
    <div className="tags">
      {g.map(x => <span key={`g${x}`} className="badge">Cilj: {x}</span>)}
      {s.map(x => <span key={`s${x}`} className="badge badge--ok">Bez: {x}</span>)}
    </div>
  )
}