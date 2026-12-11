export type Gender = 'cowok' | 'cewek'
export type Member = { user_id: string; display_name: string; username: string; role: 'owner' | 'member'; gender: Gender | null; username_changed: boolean }
export type Chore = { id: string; name: string; turn_user: string; status: 'todo' | 'awaiting' | 'proposed' | 'rejected' }
export type Log = { id: string; chore_name: string; done_by: string; confirmed_by: string; created_at: string }
export type House = { id: string; name: string; invite_code: string }
export type Rpc = (fn: string, args: Record<string, unknown>) => Promise<boolean>
