import { useState } from 'react'
import { api } from './api.js'
import Grid from './Grid.jsx'

// phone photos often exceed 5 MB: resize before uploading
async function shrink(file) {
  if (file.type === 'application/pdf') return file
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, 2000 / Math.max(img.width, img.height))
  const canvas = Object.assign(document.createElement('canvas'), { width: img.width * scale, height: img.height * scale })
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise(done => canvas.toBlob(done, 'image/jpeg', 0.85))
  return new File([blob], 'receipt.jpg', { type: 'image/jpeg' })
}

export default function Home({ onSelect }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function upload(e) {
    const input = e.target
    if (!input.files[0]) return
    setBusy(true); setError('')
    try {
      const body = new FormData()
      body.append('image', await shrink(input.files[0]))
      onSelect((await api('/receipts', { method: 'POST', body })).id)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false); input.value = ''
    }
  }

  return (
    <>
      <div className="row">
        <label className="btn">Importer (image ou PDF)
          <input type="file" hidden accept="image/jpeg,image/png,application/pdf" onChange={upload} disabled={busy} />
        </label>
        <label className="btn camera">Prendre une photo
          <input type="file" hidden accept="image/*" capture="environment" onChange={upload} disabled={busy} />
        </label>
      </div>
      {busy && <p>Envoi…</p>}
      {error && <p className="error">{error}</p>}
      <Grid onSelect={onSelect} />
    </>
  )
}
