import { Avatar } from '../Avatar'
import { usePrefs } from '../i18n'
import { ProofImage } from '../proof'
import type { Log, Member } from '../types'
import Weekly from './Weekly'

export default function History({ logs, members, me, name }: { logs: Log[]; members: Member[]; me: string; name: (id: string) => string }) {
  const { t, locale } = usePrefs()
  const fmt = (iso: string) => new Date(iso).toLocaleString(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
  return (
    <section className="stack">
      <Weekly logs={logs} members={members} me={me} name={name} />
      <h2>{t('Hitungan adil')}</h2>
      <Fair logs={logs} members={members} me={me} name={name} />
      <h2>{t('Riwayat')}</h2>
      {logs.length === 0 && <p className="card muted">{t('Belum ada riwayat. Riwayat muncul setelah satu tugas dikonfirmasi.')}</p>}
      {logs.map((l) => (
        <div className="card" key={l.id}>
          <div className="row between"><h3>{l.chore_name}</h3><span className="caption muted">{fmt(l.created_at)}</span></div>
          {l.kind === 'skip'
            ? <p className="muted"><span className="chip idle">{t('Dilewati')}</span> {t('{name} minta dilewati', { name: name(l.done_by) })}{l.note ? ` (${l.note})` : ''}. {t('Disetujui {name}.', { name: name(l.confirmed_by) })}</p>
            : <p className="muted">{t('Dikerjakan oleh {a}. Dikonfirmasi oleh {b}.', { a: name(l.done_by), b: name(l.confirmed_by) })}</p>}
          {l.proof_path && <ProofImage small path={l.proof_path} alt={t('Foto bukti {task}', { task: l.chore_name })} />}
        </div>
      ))}
    </section>
  )
}

function Fair({ logs, members, me, name }: { logs: Log[]; members: Member[]; me: string; name: (id: string) => string }) {
  const { t } = usePrefs()
  const b = members.find((m) => m.user_id !== me)?.user_id
  const gOf = (id?: string) => members.find((m) => m.user_id === id)?.gender
  const count = (list: Log[], id?: string) => list.filter((l) => l.done_by === id).length
  const done = logs.filter((l) => l.kind !== 'skip')
  const byChore = [...new Set(done.map((l) => l.chore_name))]
  const row = (title: string, list: Log[]) => {
    const ca = count(list, me), cb = count(list, b), total = ca + cb || 1
    return (
      <div className="card" key={title}>
        <h3>{title}</h3>
        <div className="bar" role="img" aria-label={`${name(me)} ${ca}, ${b ? name(b) : 'Partner'} ${cb}`}>
          <span className="a" style={{ width: `${(ca / total) * 100}%` }} /><span className="b" style={{ width: `${(cb / total) * 100}%` }} />
        </div>
        <div className="legend caption">
          <span><Avatar gender={gOf(me)} size={18} />{name(me)}: {ca}</span>
          <span><Avatar gender={gOf(b)} size={18} />{b ? name(b) : 'Partner'}: {cb}</span>
        </div>
      </div>
    )
  }
  if (done.length === 0) return <p className="card muted">{t('Hitungan muncul setelah tugas pertama dikonfirmasi.')}</p>
  return <>{row(t('Semua tugas'), done)}{byChore.map((n) => row(n, done.filter((l) => l.chore_name === n)))}</>
}
