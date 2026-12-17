import { useState } from 'react'
import { api } from './api.js'

export default function Auth({ onLogin }) {
  const [isNew, setIsNew] = useState(false)
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    setError('')
    const body = Object.fromEntries(new FormData(e.target))
    if (isNew) body.password_confirmation = body.password
    try {
      const { token } = await api(isNew ? '/register' : '/login', { method: 'POST', body })
      onLogin(token)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <form className="stack" onSubmit={submit}>
      {isNew && <input name="name" placeholder="Nom" required />}
      <input name="email" type="email" placeholder="E-mail" required />
      <input name="password" type="password" placeholder="Mot de passe (8 caractères min.)" minLength="8" required />
      {error && <p className="error">{error}</p>}
      <button>{isNew ? 'Créer le compte' : 'Se connecter'}</button>
      <button type="button" className="quiet" onClick={() => setIsNew(!isNew)}>
        {isNew ? 'J’ai déjà un compte' : 'Créer un compte'}
      </button>
    </form>
  )
}
