export type Row = Record<string, string | number | null> & { id: number }
const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'
import { supabase } from './supabase'
export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const token = (await supabase.auth.getSession()).data.session?.access_token ?? ''
  const res = await fetch(`${BASE}/api/${path}`, {
    method, body: body ? JSON.stringify(body) : undefined,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'Request failed')
  return data as T
}
