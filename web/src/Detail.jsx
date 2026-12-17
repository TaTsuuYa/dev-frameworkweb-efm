import { useEffect, useState } from 'react'
import { api } from './api.js'

const fields = [
  ['store', 'Magasin', 'text'], ['store_address', 'Adresse', 'text'], ['store_phone', 'Téléphone', 'text'], ['store_tax_id', 'ICE / N° fiscal', 'text'], ['receipt_number', 'N° de reçu', 'text'], ['payment_method', 'Paiement', 'text'], ['purchased_at', 'Date', 'datetime-local'], ['currency', 'Devise', 'text'],
  ['subtotal', 'Sous-total', 'number'], ['discount', 'Remise', 'number'], ['tax', 'Taxes', 'number'], ['service_charge', 'Service', 'number'], ['tip', 'Pourboire', 'number'], ['other_fees', 'Autres frais', 'number'], ['total', 'Total', 'number'], ['amount_paid', 'Montant payé', 'number'], ['change_due', 'Monnaie rendue', 'number'],
]
const columns = [['name', 'Article'], ['quantity', 'Qté'], ['unit_price', 'P.U.'], ['discount', 'Remise'], ['line_total', 'Montant']]

export default function Detail({ id, onClose }) {
  const [r, setR] = useState(null)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [version, setVersion] = useState(0)

  // reload every 2 s while the scan is pending
  useEffect(() => {
    let timer, stopped = false
    async function load() {
      try {
        const data = await api(`/receipts/${id}`)
        if (stopped) return
        setR({ ...data, purchased_at: data.purchased_at?.slice(0, 16) })
        if (data.status === 'pending') timer = setTimeout(load, 2000)
      } catch (e) {
        setError(e.message)
      }
    }
    load()
    return () => { stopped = true; clearTimeout(timer) }
  }, [id, version])

  const run = action => async e => {
    e.preventDefault()
    setError('')
    try { await action() } catch (err) { setError(err.message) }
  }
  const edit = patch => { setSaved(false); setR({ ...r, ...patch }) }
  const editItem = (i, key, value) =>
    edit({ items: r.items.map((it, n) => (n === i ? { ...it, [key]: value } : it)) })

  const save = run(async () => {
    await api(`/receipts/${id}`, { method: 'PUT', body: r })
    setSaved(true)
    setVersion(v => v + 1)
  })
  const retry = run(async () => {
    await api(`/receipts/${id}/retry`, { method: 'POST' })
    setVersion(v => v + 1)
  })
  const remove = run(async () => {
    await api(`/receipts/${id}`, { method: 'DELETE' })
    onClose()
  })

  return (
    <>
      <div className="row">
        <button className="quiet" onClick={onClose}>Retour</button>
        {r && <button className="quiet" onClick={remove}>Supprimer</button>}
      </div>
      {error && <p className="error">{error}</p>}
      {r?.status === 'pending' && <p className="paper">Analyse en cours…</p>}
      {r?.status === 'failed' && (
        <div className="paper">
          <p>L’analyse a échoué.</p>
          <button onClick={retry}>Réessayer</button>
        </div>
      )}
      {['ready', 'confirmed'].includes(r?.status) && (
        <form className="paper" onSubmit={save}>
          {r.amount_mismatch && <p className="error">Les montants ne concordent pas. Vérifiez les lignes.</p>}
          {fields.map(([key, label, type]) => (
            <label key={key}>
              {label}
              <input type={type} step="any" value={r[key] ?? ''} onChange={e => edit({ [key]: e.target.value || null })} />
            </label>
          ))}
          <hr />
          {r.items.map((item, i) => (
            <div className="line" key={i}>
              {columns.map(([key, label]) => (
                <input key={key} aria-label={label} placeholder={label} required={key === 'name'}
                  type={key === 'name' ? 'text' : 'number'} step="any" value={item[key] ?? ''}
                  onChange={e => editItem(i, key, e.target.value || null)} />
              ))}
              <button type="button" className="quiet" aria-label="Retirer l’article"
                onClick={() => edit({ items: r.items.filter((_, n) => n !== i) })}>×</button>
            </div>
          ))}
          <div className="row">
            <button type="button" className="quiet" onClick={() => edit({ items: [...r.items, { name: '' }] })}>Ajouter un article</button>
            <button>Confirmer</button>
            {saved && <span>Reçu confirmé.</span>}
          </div>
        </form>
      )}
    </>
  )
}
