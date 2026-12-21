import { FormEvent, useEffect, useState } from 'react'
import { api, Row } from './api'
import { Module } from './modules'

const types: Record<string, string> = { start: 'datetime-local', date: 'date', due: 'date', follow_up: 'date', duration: 'number', quantity: 'number', min_stock: 'number', unit_cost: 'number', amount: 'number', change: 'number', item_id: 'number' }
const options: Record<string, string[]> = { kind: ['income', 'expense'], priority: ['low', 'medium', 'high'], source: ['website', 'phone', 'sms', 'whatsapp', 'referral'] }
const label = (s: string) => (s[0].toUpperCase() + s.slice(1)).replace(/_/g, ' ')

export default function Resource({ mod }: { mod: Module }) {
  const [rows, setRows] = useState<Row[]>()
  const [form, setForm] = useState<Record<string, string>>({})
  const [edit, setEdit] = useState<number>()
  const [msg, setMsg] = useState('')
  const [query, setQuery] = useState('')
  const readOnly = mod.table === 'conversations'
  const load = () => api<Row[]>(mod.table).then(setRows).catch(e => setMsg(e.message))
  useEffect(() => { load() }, [])

  async function save(path: string, method: string, body: unknown) {
    try { await api(path, method, body); setMsg('Saved'); setForm({}); setEdit(undefined); await load() }
    catch (e) { setMsg((e as Error).message) }
  }
  const submit = (e: FormEvent) => { e.preventDefault(); save(edit ? `${mod.table}/${edit}` : mod.table, edit ? 'PATCH' : 'POST', form) }
  const overdue = (r: Row) => mod.table === 'tasks' && r.status !== 'done' && !!r.due && String(r.due) < new Date().toLocaleDateString('en-CA')
  const shown = rows?.filter(r => Object.values(r).join(' ').toLowerCase().includes(query.toLowerCase()))

  return <>
    <h1>{mod.title}</h1>
    {!readOnly && <form className="panel grid" onSubmit={submit}>
      {mod.fields.map(f => {
        const opts = f === 'status' ? mod.statuses : options[f]
        const props = { value: form[f] ?? '', onChange: (e: { target: { value: string } }) => setForm({ ...form, [f]: e.target.value }) }
        return <label key={f}>{label(f)}{opts
          ? <select {...props}><option value="">Select</option>{opts.map(o => <option key={o}>{o}</option>)}</select>
          : <input type={types[f] ?? 'text'} step="any" {...props} />}</label>
      })}
      <button>{edit ? 'Save changes' : 'Add record'}</button>
    </form>}
    <p role="status">{msg}</p>
    <input placeholder="Search" value={query} onChange={e => setQuery(e.target.value)} />
    {!shown ? <p>Loading</p> : !shown.length ? <p>No records yet.</p> : <div className="scroll"><table>
      <thead><tr>{mod.fields.map(f => <th key={f}>{label(f)}</th>)}<th>ID</th></tr></thead>
      <tbody>{shown.map(r => <tr key={r.id} className={overdue(r) ? 'late' : ''}>
        {mod.fields.map(f => <td key={f}>{r[f]}</td>)}
        <td>{r.id} {!readOnly && mod.table !== 'stock_moves' && <>
          <button onClick={() => { setEdit(r.id); setForm(Object.fromEntries(mod.fields.map(f => [f, String(r[f] ?? '')]))); scrollTo(0, 0) }}>{mod.table === 'appointments' ? 'Edit or reschedule' : 'Edit'}</button>
          {mod.table === 'appointments' && ['confirmed', 'rejected', 'cancelled'].map(s =>
            <button key={s} onClick={() => save(`appointments/${r.id}`, 'PATCH', { status: s })}>{{ confirmed: 'Confirm', rejected: 'Reject', cancelled: 'Cancel' }[s]}</button>)}
        </>}</td>
      </tr>)}</tbody>
    </table></div>}
  </>
}
