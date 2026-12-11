import { createClient } from '@supabase/supabase-js'

const raw = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim()
const url = raw ? new URL(raw).origin : undefined // buang path/slash berlebih
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim()

export const configured = Boolean(url && key)
export const supabase = createClient(url || 'http://localhost:54321', key || 'missing-key')
