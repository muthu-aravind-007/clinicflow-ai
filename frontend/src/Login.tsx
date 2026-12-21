import { FormEvent, useState } from 'react'
import { supabase } from './supabase'
import './login.css'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [create, setCreate] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function google() {
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: location.origin } })
    if (error) setMessage(error.message)
  }
  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true); setMessage('')
    const { data, error } = create
      ? await supabase.auth.signUp({ email, password, options: { emailRedirectTo: location.origin } })
      : await supabase.auth.signInWithPassword({ email, password })
    if (error) setMessage(error.message)
    else if (!data.session) setMessage('Check your email to confirm your account.')
    setBusy(false)
  }

  return <div className="signin">
    <aside>
      <strong>ClinicFlow AI</strong>
      <div>
        <h1>Run the clinic day from one place</h1>
        <ul>
          <li>Approve appointment requests before they are confirmed</li>
          <li>Follow up enquiries and telemedicine leads</li>
          <li>Keep an eye on tasks, stock and accounts</li>
        </ul>
      </div>
      <small>Test version. Use made-up patient details only.</small>
    </aside>
    <main>
      <form onSubmit={submit}>
        <h2>{create ? 'Create your account' : 'Sign in'}</h2>
        <p>Use the email your clinic approved.</p>
        <button type="button" className="google" onClick={google}>Continue with Google</button>
        <p className="or">or use email</p>
        <label htmlFor="email">Email</label>
        <input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
        <label htmlFor="password">Password</label>
        <input id="password" type="password" minLength={8} value={password} onChange={e => setPassword(e.target.value)} required />
        {message && <p className="error" role="alert">{message}</p>}
        <button disabled={busy}>{create ? 'Create account' : 'Sign in'}</button>
        <button type="button" className="link" onClick={() => { setCreate(!create); setMessage('') }}>{create ? 'I already have an account' : 'Create an account'}</button>
      </form>
    </main>
  </div>
}
