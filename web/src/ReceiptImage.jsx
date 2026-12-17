import { useEffect, useState } from 'react'
import { api } from './api.js'

export default function ReceiptImage({ id }) {
  const [src, setSrc] = useState(null)
  const [missing, setMissing] = useState(false)

  useEffect(() => {
    let url, gone = false
    api(`/receipts/${id}/image`, { blob: true })
      .then(blob => { if (!gone) setSrc(url = URL.createObjectURL(blob)) })
      .catch(() => { if (!gone) setMissing(true) })
    return () => { gone = true; URL.revokeObjectURL(url) }
  }, [id])

  if (missing) return <p>Aucune image pour ce reçu.</p>
  if (!src) return null

  return (
    <details className="photo" open>
      <summary>Image du reçu</summary>
      <a href={src} target="_blank" rel="noreferrer" title="Ouvrir en grand">
        <img src={src} alt="Reçu d’origine" />
      </a>
    </details>
  )
}
