import { useSearchParams } from 'react-router-dom'
import Grid from './Grid.jsx'

const filters = [['q', 'Magasin / reçu', 'search'], ['item', 'Article', 'search'], ['min', 'Total min.', 'number'], ['max', 'Total max.', 'number']]

export default function Search() {
  const [params, setParams] = useSearchParams()

  function change(key, value) {
    const next = new URLSearchParams(params)
    value ? next.set(key, value) : next.delete(key)
    next.delete('page')
    setParams(next, { replace: true }) // no history entry per keystroke
  }

  return (
    <>
      <div className="row">
        {filters.map(([key, label, type]) => (
          <input key={key} type={type} step="any" placeholder={label} aria-label={label}
            value={params.get(key) ?? ''} onChange={e => change(key, e.target.value)} />
        ))}
      </div>
      <Grid />
    </>
  )
}
