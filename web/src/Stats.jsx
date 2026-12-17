import { useEffect, useState } from 'react'
import { api } from './api.js'

function Bars({ title, rows }) {
  const max = Math.max(...rows.map(r => Number(r.total)), 1)
  return (
    <section className="paper">
      <h2>{title}</h2>
      {rows.map(r => (
        <div className="bar" key={r.label}>
          <span>{r.label}</span>
          <i style={{ width: `${(r.total / max) * 100}%` }} />
          <span>{Number(r.total).toFixed(2)}</span>
        </div>
      ))}
    </section>
  )
}

export default function Stats() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => { api('/stats').then(setData).catch(e => setError(e.message)) }, [])

  if (!data) return <p>{error || 'Chargement…'}</p>
  if (!data.months.length) return <p>Aucune dépense à afficher.</p>

  // one set of graphs per currency: amounts in different currencies don't add up
  return [...new Set(data.months.map(m => m.currency))].map(cur => (
    <div key={cur ?? 'none'}>
      <Bars title={`Dépenses par mois (${cur ?? '?'})`} rows={data.months.filter(m => m.currency === cur)} />
      <Bars title="Principaux magasins" rows={data.stores.filter(s => s.currency === cur)} />
    </div>
  ))
}
