import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { modules } from './modules'
import Resource from './Resource'
import { Overview, Receptionist } from './Pages'
import './index.css'

function App() {
  const [page, setPage] = useState(location.hash.slice(1) || 'overview')
  const [token, setToken] = useState(sessionStorage.getItem('token') ?? '')
  useEffect(() => { onhashchange = () => setPage(location.hash.slice(1) || 'overview') }, [])
  if (!token) return <form className="panel login" onSubmit={e => { e.preventDefault(); const t = String(new FormData(e.currentTarget).get('t')); sessionStorage.setItem('token', t); setToken(t) }}>
    <h1>ClinicFlow AI</h1><input name="t" type="password" placeholder="Staff access token" required /><button>Sign in</button></form>
  const mod = modules.find(m => m.table === page)
  const nav = [['overview', 'Overview'], ['receptionist', 'AI receptionist'], ...modules.map(m => [m.table, m.title])]
  return <div className="app"><nav><strong>ClinicFlow AI</strong>
    {nav.map(([id, title]) => <a key={id} href={`#${id}`} className={id === page ? 'on' : ''}>{title}</a>)}
    <button onClick={() => { sessionStorage.clear(); setToken('') }}>Sign out</button></nav>
    <main>{mod ? <Resource key={mod.table} mod={mod} /> : page === 'receptionist' ? <Receptionist /> : <Overview />}</main></div>
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
