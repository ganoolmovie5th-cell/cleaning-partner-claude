export type Gender = 'cowok' | 'cewek'
export type Member = { user_id: string; display_name: string; username: string; role: 'owner' | 'member'; gender: Gender | null; username_changed: boolean }
export type Chore = { id: string; name: string; turn_user: string; status: 'todo' | 'awaiting' | 'proposed' | 'rejected' | 'skip_requested'; proof_path: string | null; skip_reason: string | null; pending_turn: string | null; status_since: string }
export type Log = { id: string; chore_name: string; done_by: string; confirmed_by: string; created_at: string; kind: 'done' | 'skip'; proof_path: string | null; note: string | null }
export type House = { id: string; name: string; invite_code: string }
export type Rpc = (fn: string, args: Record<string, unknown>) => Promise<boolean>
export type Comment = { id: string; chore_id: string; author: string; body: string; created_at: string }
