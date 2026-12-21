import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { modules } from './modules'
import Resource from './Resource'
import { Overview, Receptionist } from './Pages'
import Login from './Login'
import { api } from './api'
import { supabase } from './supabase'
import './index.css'

function App() {
  const [page, setPage] = useState(location.hash.slice(1) || 'overview')
  const [email, setEmail] = useState<string | null>()
  const [denied, setDenied] = useState('')
  useEffect(() => supabase.auth.onAuthStateChange((_e, s) => setEmail(s?.user.email ?? null)).data.subscription.unsubscribe, [])
  useEffect(() => { setDenied(''); if (email) api('stats').catch(e => setDenied(e.message)) }, [email])
  useEffect(() => { onhashchange = () => setPage(location.hash.slice(1) || 'overview') }, [])
  if (email === undefined) return <p>Loading</p>
  if (!email) return <Login />
  if (denied) return <div className="panel login"><p>{denied}</p><p>Signed in as {email}</p><button onClick={() => supabase.auth.signOut()}>Sign out</button></div>
  const mod = modules.find(m => m.table === page)
  const nav = [['overview', 'Overview'], ['receptionist', 'AI receptionist'], ...modules.map(m => [m.table, m.title])]
  return <div className="app"><nav><strong>ClinicFlow AI</strong>
    {nav.map(([id, title]) => <a key={id} href={`#${id}`} className={id === page ? 'on' : ''}>{title}</a>)}
    <button onClick={() => supabase.auth.signOut()}>Sign out</button></nav>
    <main>{mod ? <Resource key={mod.table} mod={mod} /> : page === 'receptionist' ? <Receptionist /> : <Overview />}</main></div>
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
