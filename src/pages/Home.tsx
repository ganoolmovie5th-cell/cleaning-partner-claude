import { useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { useMeta } from '../meta'
import Logo from '../Logo'
import { Icon } from '../Icon'
import { Avatar } from '../Avatar'
import { Footer } from '../App'
import { k, usePrefs } from '../i18n'
import { useHouse } from '../useHouse'
import Onboarding from './Onboarding'
import { GenderGate } from './GenderGate'
import Chores from './Chores'
import Confirm from './Confirm'
import History from './History'
import Rumah, { CopyCode } from './Rumah'

type Tab = 'tugas' | 'konfirmasi' | 'riwayat' | 'rumah'
const TABS: { key: Tab; label: string; icon: 'tugas' | 'inbox' | 'clock' | 'home' }[] = [
  { key: 'tugas', label: k('Tugas'), icon: 'tugas' },
  { key: 'konfirmasi', label: k('Konfirmasi'), icon: 'inbox' },
  { key: 'riwayat', label: k('Riwayat'), icon: 'clock' },
  { key: 'rumah', label: k('Rumah'), icon: 'home' },
]

export default function Home({ session }: { session: Session }) {
  useMeta('Giliran tugas | Gantian', 'Daftar giliran tugas rumah tangga kamu dan partner.', true)
  const { t } = usePrefs()
  const me = session.user.id
  const { loading, house, members, chores, logs, comments, err, setErr, rpc } = useHouse()
  const [tab, setTab] = useState<Tab>('tugas')

  const name = (id: string) => (id === me ? t('Kamu') : members.find((x) => x.user_id === id)?.display_name ?? 'Partner')
  const meMember = members.find((x) => x.user_id === me)
  const isOwner = meMember?.role === 'owner'
  const partner = members.find((x) => x.user_id !== me)
  const pending = chores.filter((c) =>
    (!isOwner && (c.status === 'proposed' || (c.pending_turn && c.status === 'todo'))) ||
    ((c.status === 'skip_requested' || c.status === 'awaiting') && c.turn_user !== me)).length

  if (loading) return <div className="page" aria-busy="true"><div className="skeleton" /><div className="skeleton" /><div className="skeleton" /></div>
  if (!house) return <Onboarding session={session} rpc={rpc} err={err} />
  if (meMember && !meMember.gender) return <GenderGate taken={partner?.gender ?? null} rpc={rpc} err={err} />

  return (
    <>
      <header className="topbar">
        <div className="row grow">
          <Logo size={36} />
          <div className="grow">
            <p className="caption muted">{t('Rumah')}</p>
            <h1 className="house">{house.name}</h1>
          </div>
        </div>
        <button type="button" className="me" onClick={() => setTab('rumah')} aria-label={t('Profil {name}', { name: meMember?.display_name ?? '' })}>
          <span className="me-text"><span className="caption muted">{t('Halo,')}</span><strong>{meMember?.display_name}</strong></span>
          <Avatar gender={meMember?.gender} size={36} />
        </button>
      </header>
      <nav className="tabbar" aria-label={t('Menu utama')}>
        <div className="tabs" role="tablist">
          {TABS.map((x) => (
            <button key={x.key} role="tab" aria-selected={tab === x.key} className="tab" onClick={() => setTab(x.key)}>
              <Icon name={x.icon} size={22} />
              <span>{t(x.label)}</span>
              {x.key === 'konfirmasi' && pending > 0 && <span className="badge" aria-label={t('{n} menunggu', { n: pending })}>{pending}</span>}
            </button>
          ))}
        </div>
      </nav>
      <main className="page">
        {isOwner && !partner && (
          <div className="notice stack">
            <span>{t('Partner belum gabung. Kirim kode undangan ini:')}</span>
            <div className="row between"><span className="code">{house.invite_code}</span><CopyCode code={house.invite_code} /></div>
          </div>
        )}
        {err && <p className="error" role="alert">{err}</p>}
        {tab === 'tugas' && <Chores houseId={house.id} setErr={setErr} chores={chores} comments={comments} members={members} me={me} isOwner={!!isOwner} name={name} rpc={rpc} goConfirm={() => setTab('konfirmasi')} />}
        {tab === 'konfirmasi' && <Confirm chores={chores} me={me} isOwner={!!isOwner} ownerName={members.find((x) => x.role === 'owner')?.display_name ?? t('Pemilik rumah')} name={name} rpc={rpc} />}
        {tab === 'riwayat' && <History logs={logs} members={members} me={me} name={name} />}
        {tab === 'rumah' && <Rumah house={house} members={members} me={me} isOwner={!!isOwner} session={session} rpc={rpc} />}
      </main>
      <Footer />
    </>
  )
}
