import { FormEvent, useEffect, useState } from 'react'
import { api } from './api'
import './overview.css'

type Counts = Record<string, number>
type Stats = { appointments: Counts; enquiries: Counts; leads: Counts; tasks: Counts; money: Record<string, Counts>; low_stock: { id: number; name: string; quantity: number }[]; appointment_trend: Counts; enquiry_trend: Counts; recent: { id: number; action: string; table_name: string; created_at: string }[]; integrations: Record<string, string> }

const sum = (c: Counts) => Object.values(c).reduce((a, b) => a + b, 0)
const day = (d: Date) => d.toLocaleDateString('en-CA')
const words: Record<string, string> = { appointments: 'appointment', enquiries: 'enquiry', leads: 'telemedicine lead', tasks: 'task', finance: 'money entry', inventory: 'stock item', patients: 'patient', faqs: 'FAQ', settings: 'clinic detail', staff: 'staff member', stock_moves: 'stock change' }

function Breakdown({ title, data, link }: { title: string; data: Counts; link: string }) {
  const total = sum(data)
  return <section className="panel">
    <header><h2>{title}</h2><a href={link}>Open</a></header>
    {!total && <p className="muted">No records yet</p>}
    {Object.entries(data).map(([k, v]) => <div className="meter" key={k}>
      <span>{k.replace('_', ' ')}</span><b>{v}</b><i><em style={{ width: `${(v / total) * 100}%` }} /></i>
    </div>)}
  </section>
}

export function Overview() {
  const [s, set] = useState<Stats>()
  const [error, setError] = useState('')
  useEffect(() => { api<Stats>('stats').then(set).catch(e => setError(e.message)) }, [])
  if (!s) return <p>{error || 'Loading'}</p>

  const now = new Date()
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(now); d.setDate(d.getDate() - 6 + i); return d })
  const peak = Math.max(1, ...week.flatMap(d => [s.appointment_trend[day(d)] ?? 0, s.enquiry_trend[day(d)] ?? 0]))
  const open = sum(s.tasks) - (s.tasks.done ?? 0)
  const pending = s.appointments.pending ?? 0
  const money = s.money[day(now).slice(0, 7)] ?? { income: 0, expense: 0 }
  const attention = [
    pending && { text: `Appointment requests to approve: ${pending}`, link: '#appointments' },
    open && { text: `Open tasks: ${open}`, link: '#tasks' },
    ...s.low_stock.map(i => ({ text: `Low stock: ${i.name} (${i.quantity} left)`, link: '#inventory' })),
  ].filter(Boolean) as { text: string; link: string }[]
  const tiles = [
    ['Appointments today', s.appointment_trend[day(now)] ?? 0, '#appointments'],
    ['Waiting for approval', pending, '#appointments'],
    ['Enquiries', sum(s.enquiries), '#enquiries'],
    ['Telemedicine leads', sum(s.leads), '#leads'],
  ] as const

  return <div className="overview">
    <h1>Overview</h1>
    <p className="muted">{now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
    <div className="tiles">{tiles.map(([label, value, link]) => <a className="panel" href={link} key={label}><span>{label}</span><strong>{value}</strong></a>)}</div>
    <div className="split">
      <section className="panel">
        <header><h2>Last 7 days</h2><span className="key"><i /> Appointments <i className="alt" /> Enquiries</span></header>
        <div className="chart">{week.map(d => <div key={day(d)}>
          <div>{[s.appointment_trend, s.enquiry_trend].map((t, i) => <i key={i} className={i ? 'alt' : ''} title={`${t[day(d)] ?? 0}`} style={{ height: `${((t[day(d)] ?? 0) / peak) * 100}%` }} />)}</div>
          <small>{d.toLocaleDateString('en-GB', { weekday: 'short' })}</small>
        </div>)}</div>
      </section>
      <section className="panel">
        <header><h2>Needs attention</h2></header>
        {attention.length ? attention.map((a, i) => <a className="row" href={a.link} key={i}>{a.text}<span>›</span></a>) : <p className="muted">You're all caught up.</p>}
      </section>
    </div>
    <div className="thirds">
      <Breakdown title="Appointments" data={s.appointments} link="#appointments" />
      <Breakdown title="Enquiries" data={s.enquiries} link="#enquiries" />
      <Breakdown title="Tasks" data={s.tasks} link="#tasks" />
      <Breakdown title="Telemedicine" data={s.leads} link="#leads" />
      <section className="panel">
        <header><h2>Money this month</h2><a href="#finance">Open</a></header>
        {[['Income', money.income], ['Expenses', money.expense], ['Balance', money.income - money.expense]].map(([k, v]) => <div className="row" key={k}>{k}<b>{Number(v).toLocaleString('en-IN')}</b></div>)}
      </section>
      <section className="panel">
        <header><h2>Recent activity</h2></header>
        {!s.recent.length && <p className="muted">No activity yet</p>}
        {s.recent.slice(0, 5).map(a => <div className="row" key={a.id}>{`${a.action.startsWith('create') ? 'Added' : 'Updated'} ${words[a.table_name] ?? a.table_name}`}<span className="muted">{a.created_at.slice(11, 16)}</span></div>)}
      </section>
    </div>
    <p className="connections">{Object.entries(s.integrations).map(([k, v]) => <span key={k}><b>{k}</b> {v}</span>)}</p>
  </div>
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