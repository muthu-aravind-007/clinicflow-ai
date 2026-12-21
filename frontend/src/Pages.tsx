import { FormEvent, useEffect, useState } from 'react'
import { api } from './api'

type Counts = Record<string, number>
type Stats = { appointments: Counts; enquiries: Counts; leads: Counts; tasks: Counts; money: Record<string, Counts>; low_stock: { id: number; name: string; quantity: number }[]; appointment_trend: Counts; enquiry_trend: Counts; recent: { id: number; action: string; table_name: string; created_at: string }[]; integrations: Record<string, string> }

function List({ title, data }: { title: string; data: Record<string, string | number> }) {
  return <section className="panel"><h2>{title}</h2>{Object.keys(data).length ? Object.entries(data).map(([k, v]) => <div className="line" key={k}><span>{k}</span><b>{v}</b></div>) : <p>Nothing yet.</p>}</section>
}

export function Overview() {
  const [s, set] = useState<Stats>()
  const [error, setError] = useState('')
  useEffect(() => { api<Stats>('stats').then(set).catch(e => setError(e.message)) }, [])
  if (!s) return <p>{error || 'Loading'}</p>
  const today = new Date().toLocaleDateString('en-CA')
  const sum = (c: Counts) => Object.values(c).reduce((a, b) => a + b, 0)
  return <><h1>Overview and reports</h1><div className="cards">
    <List title="Today" data={{ 'Appointments booked or requested': s.appointment_trend[today] ?? 0, 'Pending requests': s.appointments.pending ?? 0, 'Total enquiries': sum(s.enquiries), 'Telemedicine leads': sum(s.leads), 'Open tasks': sum(s.tasks) - (s.tasks.done ?? 0) }} />
    <List title="Appointments" data={s.appointments} /><List title="Enquiry conversion" data={s.enquiries} />
    <List title="Telemedicine leads" data={s.leads} /><List title="Task completion" data={s.tasks} />
    <List title="Low stock" data={Object.fromEntries(s.low_stock.map(i => [i.name, i.quantity]))} />
    <List title="Appointments by date" data={s.appointment_trend} /><List title="Enquiries by date" data={s.enquiry_trend} />
    <List title="Monthly income and expenses" data={Object.fromEntries(Object.entries(s.money).map(([m, v]) => [m, `+${v.income} / -${v.expense}`]))} />
    <List title="Recent activity" data={Object.fromEntries(s.recent.map(a => [`${a.action} ${a.table_name} #${a.id}`, a.created_at.slice(11, 16)]))} />
    <List title="Integrations" data={s.integrations} />
  </div></>
}

export function Receptionist() {
  const [history, set] = useState<{ role: 'user' | 'assistant'; content: string }[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  async function send(e: FormEvent) {
    e.preventDefault()
    if (!text.trim()) return
    const next = [...history, { role: 'user' as const, content: text }]
    set(next); setText(''); setBusy(true)
    try { const r = await api<{ reply: string }>('chat', 'POST', { history: next.slice(-19) }); set([...next, { role: 'assistant', content: r.reply }]) }
    catch (err) { set([...next, { role: 'assistant', content: (err as Error).message }]) }
    setBusy(false)
  }
  return <><h1>AI receptionist</h1><p>Use made-up details only. Messages are sent to Groq.</p>
    <div className="panel">{history.map((m, i) => <p key={i} className={m.role}>{m.content}</p>)}
      <form onSubmit={send} className="line"><input value={text} maxLength={1000} onChange={e => setText(e.target.value)} placeholder="Ask about hours or request a visit" /><button disabled={busy}>Send</button></form></div></>
}
