import './Pagination.css'

function pageList(page, pages) {
  const nums = [...new Set([1, pages, page - 1, page, page + 1])]
    .filter(p => p >= 1 && p <= pages)
    .sort((a, b) => a - b)
  const out = []
  nums.forEach((p, i) => {
    if (i > 0 && p - nums[i - 1] > 1) out.push(`gap${p}`)
    out.push(p)
  })
  return out
}

export default function Pagination({ page, pageSize, total, onChange }) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  if (total <= pageSize) return null

  const from = (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, total)

  return (
    <div className="pager">
      <span className="pager__info">Prikazano {from}–{to} od {total}</span>
      <div className="pager__buttons">
        <button className="pager__btn" disabled={page <= 1} onClick={() => onChange(page - 1)}>←</button>
        {pageList(page, pages).map(p =>
          typeof p === 'string' ? (
            <span key={p} className="pager__gap">…</span>
          ) : (
            <button
              key={p}
              className={`pager__btn ${p === page ? 'pager__btn--on' : ''}`}
              onClick={() => onChange(p)}
            >
              {p}
            </button>
          )
        )}
        <button className="pager__btn" disabled={page >= pages} onClick={() => onChange(page + 1)}>→</button>
      </div>
    </div>
  )
}