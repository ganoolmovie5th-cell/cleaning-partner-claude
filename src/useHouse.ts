import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { usePrefs } from './i18n'
import type { Chore, Comment, House, Log, Member } from './types'

// Muat semua data rumah, refresh tiap 15 detik dan saat tab kembali aktif.
export function useHouse() {
  const { t } = usePrefs()
  const [loading, setLoading] = useState(true)
  const [house, setHouse] = useState<House | null>(null)
  const [members, setMembers] = useState<Member[]>([])
  const [chores, setChores] = useState<Chore[]>([])
  const [logs, setLogs] = useState<Log[]>([])
  const [comments, setComments] = useState<Comment[]>([])
  const [err, setErr] = useState('')

  const load = useCallback(async () => {
    const [h, m, c, l, n] = await Promise.all([
      supabase.from('households').select('id,name,invite_code').maybeSingle(),
      supabase.from('members').select('user_id,display_name,username,role,gender,username_changed').order('created_at'),
      supabase.from('chores').select('id,name,turn_user,status,proof_path,skip_reason,pending_turn,status_since').order('created_at'),
      supabase.from('logs').select('id,chore_name,done_by,confirmed_by,created_at,kind,proof_path,note').order('created_at', { ascending: false }).limit(300),
      supabase.from('comments').select('id,chore_id,author,body,created_at').order('created_at').limit(1000),
    ])
    const e = h.error || m.error || c.error || l.error || n.error
    if (e) setErr(/does not exist|could not find/i.test(e.message)
      ? 'Database belum diperbarui. Pemilik situs perlu menjalankan ulang supabase/schema.sql di Supabase SQL Editor.'
      : e.message)
    setHouse(h.data as House | null)
    setMembers((m.data ?? []) as Member[])
    setChores((c.data ?? []) as Chore[])
    setLogs((l.data ?? []) as Log[])
    setComments((n.data ?? []) as Comment[])
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
    const id = setInterval(load, 15000)
    const vis = () => document.visibilityState === 'visible' && load()
    document.addEventListener('visibilitychange', vis)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', vis) }
  }, [load])

  const rpc = async (fn: string, args: Record<string, unknown>) => {
    setErr('')
    const { error } = await supabase.rpc(fn, args)
    if (error) setErr(error.message)
    await load()
    return !error
  }

  return { loading, house, members, chores, logs, comments, err: err ? t(err) : '', setErr, rpc }
}
