import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from './api.js'

function Thumb({ receipt }) {
  const [src, setSrc] = useState('/placeholder.svg')
  useEffect(() => {
    if (!receipt.has_image) return
    let url, gone = false
    api(`/receipts/${receipt.id}/image`, { blob: true }).then(b => {
      if (!gone) setSrc(url = URL.createObjectURL(b))
    }).catch(() => {})
    return () => { gone = true; URL.revokeObjectURL(url) }
  }, [receipt.id])
  return <img src={src} alt="" />
}

// page and filters live in the URL, so back/forward and bookmarks work
export default function Grid() {
  const [params] = useSearchParams()
  const [list, setList] = useState(null)
  const [error, setError] = useState('')
  const query = params.toString()
  const page = Number(params.get('page') ?? 1)

  useEffect(() => {
    let stale = false
    api(`/receipts?${query}`)
      .then(d => { if (!stale) { setList(d); setError('') } })
      .catch(e => setError(e.message))
    return () => { stale = true }
  }, [query])

  const toPage = n => {
    const next = new URLSearchParams(params)
    next.set('page', n)
    return { search: next.toString() }
  }

  return (
    <>
      {error && <p className="error" role="alert">{error}</p>}
      {list?.data.length === 0 && <p>Aucun reçu.</p>}
      <div className="grid">
        {list?.data.map(r => (
          <Link className="card" key={r.id} to={`/receipts/${r.id}`}>
            <Thumb receipt={r} />
            <strong>{r.store ?? `Reçu n° ${r.id}`}</strong>
            <span>{r.total ? `${Number(r.total).toFixed(2)} ${r.currency ?? ''}` : r.status}</span>
          </Link>
        ))}
      </div>
      {list?.last_page > 1 && (
        <nav className="row" aria-label="Pagination">
          {page > 1 && <Link to={toPage(page - 1)}>Précédent</Link>}
          <span>{page} / {list.last_page}</span>
          {page < list.last_page && <Link to={toPage(page + 1)}>Suivant</Link>}
        </nav>
      )}
    </>
  )
}
