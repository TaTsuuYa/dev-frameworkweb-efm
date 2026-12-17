import { useEffect, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import { api } from './api.js'
import Auth from './Auth.jsx'
import Home from './Receipts.jsx'
import Search from './Search.jsx'
import Stats from './Stats.jsx'
import Detail from './Detail.jsx'
import ReceiptImage from './ReceiptImage.jsx'

const titles = { '/': 'Accueil', '/search': 'Recherche', '/stats': 'Statistiques' }

function HomePage() {
  const navigate = useNavigate()
  return <Home onSelect={id => navigate(`/receipts/${id}`)} />
}

function ReceiptPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { key } = useLocation()
  // opened directly (new tab, bookmark): there is no previous page, go home
  return <><ReceiptImage key={`img-${id}`} id={id} /><Detail key={id} id={id} onClose={() => (key === 'default' ? navigate('/') : navigate(-1))} /></>
}

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token'))
  const [user, setUser] = useState(null)
  const [message, setMessage] = useState('')
  const { pathname } = useLocation()
  const navigate = useNavigate()

  useEffect(() => { document.title = `${titles[pathname] ?? 'Reçu'} · Scanner de reçus` }, [pathname])

  const check = () => api('/user').then(setUser).catch(e => setMessage(e.message))
  useEffect(() => {
    // keep tabs in sync when one logs in or out
    const sync = () => { setToken(localStorage.getItem('token')); setUser(null) }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])
  useEffect(() => {
    if (!token) return
    check()
    window.addEventListener('focus', check)
    return () => window.removeEventListener('focus', check)
  }, [token])

  function login(t) { localStorage.setItem('token', t); setToken(t) }
  async function logout() {
    await api('/logout', { method: 'POST' }).catch(() => {})
    localStorage.removeItem('token')
    setToken(null); setUser(null); setMessage('')
    navigate('/')
  }
  const resend = () => api('/email/resend', { method: 'POST' })
    .then(() => setMessage('E-mail envoyé.')).catch(e => setMessage(e.message))

  let content = <p>{message || 'Chargement…'}</p>
  if (!token) content = <Auth onLogin={login} />
  else if (user && !user.verified) content = (
    <div className="stack">
      <p>Confirmez votre adresse : un lien a été envoyé à {user.email}.</p>
      <button onClick={check}>J’ai confirmé</button>
      <button className="quiet" onClick={resend}>Renvoyer l’e-mail</button>
      <p role="status">{message}</p>
    </div>
  )
  else if (user) content = (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/search" element={<Search />} />
      <Route path="/stats" element={<Stats />} />
      <Route path="/receipts/:id" element={<ReceiptPage />} />
      <Route path="*" element={<p>Page introuvable. <Link to="/">Retour à l’accueil</Link></p>} />
    </Routes>
  )

  return (
    <main>
      <header>
        <h1>Scanner de reçus</h1>
        {token && <button className="quiet" onClick={logout}>Se déconnecter</button>}
      </header>
      {user?.verified && (
        <nav className="row">
          {Object.entries(titles).map(([to, name]) => <NavLink key={to} to={to} end>{name}</NavLink>)}
        </nav>
      )}
      {content}
    </main>
  )
}
