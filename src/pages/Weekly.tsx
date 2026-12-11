import { Avatar } from '../Avatar'
import type { Log, Member } from '../types'

// Awal minggu = Senin 00:00 waktu lokal.
function weekStart(d: Date) {
  const s = new Date(d)
  s.setHours(0, 0, 0, 0)
  s.setDate(s.getDate() - ((s.getDay() + 6) % 7))
  return s
}

export default function Weekly({ logs, members, me, name }: { logs: Log[]; members: Member[]; me: string; name: (id: string) => string }) {
  const now = weekStart(new Date())
  const prev = new Date(now); prev.setDate(prev.getDate() - 7)
  const inRange = (l: Log, a: Date, b?: Date) => { const t = new Date(l.created_at); return t >= a && (!b || t < b) }
  const thisWeek = logs.filter((l) => inRange(l, now))
  const lastWeek = logs.filter((l) => inRange(l, prev, now))
  const done = (list: Log[], id: string) => list.filter((l) => l.kind !== 'skip' && l.done_by === id).length
  const people = members.length ? members : [{ user_id: me, gender: null } as Member]
  const skips = thisWeek.filter((l) => l.kind === 'skip').length

  const top = Object.entries(thisWeek.filter((l) => l.kind !== 'skip').reduce<Record<string, number>>((a, l) => ({ ...a, [l.chore_name]: (a[l.chore_name] ?? 0) + 1 }), {}))
    .sort((a, b) => b[1] - a[1])[0]

  const counts = people.map((m) => ({ id: m.user_id, g: m.gender, now: done(thisWeek, m.user_id), before: done(lastWeek, m.user_id) }))
  const lead = counts.length === 2 && counts[0].now !== counts[1].now ? (counts[0].now > counts[1].now ? counts[0] : counts[1]) : null
  const range = `${now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })} sampai hari ini`

  return (
    <section className="card weekly" aria-labelledby="wk">
      <div className="row between"><h2 id="wk">Minggu ini</h2><span className="caption muted">{range}</span></div>
      <div className="wk-grid">
        {counts.map((c) => {
          const diff = c.now - c.before
          return (
            <div className="wk-person" key={c.id}>
              <Avatar gender={c.g} size={40} />
              <div>
                <p className="caption muted">{name(c.id)}</p>
                <p className="wk-num">{c.now}<span className="caption muted"> tugas</span></p>
                <p className={`caption ${diff > 0 ? 'ok-text' : 'muted'}`}>{diff === 0 ? 'Sama dengan minggu lalu' : `${diff > 0 ? '+' : ''}${diff} dari minggu lalu`}</p>
              </div>
            </div>
          )
        })}
      </div>
      <ul className="wk-facts">
        {thisWeek.length === 0 && <li>Belum ada tugas yang dikonfirmasi minggu ini.</li>}
        {lead && <li><strong>{lead.id === me ? 'Kamu' : name(lead.id)}</strong> paling banyak mengerjakan minggu ini.</li>}
        {!lead && thisWeek.length > 0 && counts.length === 2 && <li>Seimbang. Kalian mengerjakan jumlah yang sama.</li>}
        {top && <li>Paling sering: <strong>{top[0]}</strong> ({top[1]}x)</li>}
        {skips > 0 && <li>{skips} giliran dilewati minggu ini.</li>}
      </ul>
    </section>
  )
}
