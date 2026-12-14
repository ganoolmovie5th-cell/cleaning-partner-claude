import { useState } from 'react'
import Slide from '../Slide'
import { Icon } from '../Icon'
import { usePrefs } from '../i18n'
import { uploadProof } from '../proof'
import type { Chore, Rpc } from '../types'

// Isi kartu saat giliran kamu: foto bukti opsional, geser selesai, minta lewati.
export default function MyTurn({ c, houseId, hasOther, rpc, setErr, onSkip }: { c: Chore; houseId: string; hasOther: boolean; rpc: Rpc; setErr: (m: string) => void; onSkip: () => void }) {
  const { t } = usePrefs()
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null)
  const pick = (file?: File) => setPhoto((p) => { if (p) URL.revokeObjectURL(p.url); return file ? { file, url: URL.createObjectURL(file) } : null })
  const finish = async () => {
    let proof: string | null = null
    if (photo) {
      try { proof = await uploadProof(houseId, c.id, photo.file) } catch (e) { setErr(t((e as Error).message)); return }
    }
    if (await rpc('mark_done', { c_id: c.id, proof })) pick()
  }
  return (
    <>
      <div className="row photo-row">
        {photo ? (
          <>
            <img className="thumb" src={photo.url} alt={t('Foto bukti {task}', { task: c.name })} />
            <span className="caption muted grow">{t('Foto bukti siap dikirim.')}</span>
            <button type="button" className="linkbtn" onClick={() => pick()}>{t('Hapus foto')}</button>
          </>
        ) : (
          <label className="btn small ghost file">
            <Icon name="camera" size={18} />{t('Tambah foto bukti')}
            <input type="file" accept="image/*" capture="environment" onChange={(e) => pick(e.target.files?.[0])} />
          </label>
        )}
        <span className="caption muted">{t('Opsional')}</span>
      </div>
      <Slide label={t('Geser kalau sudah selesai')} doneLabel={t('Selesai')} onDone={finish} />
      {hasOther && <button type="button" className="linkbtn" style={{ justifySelf: 'start' }} onClick={onSkip}>{t('Nggak bisa sekarang? Minta lewati giliran')}</button>}
    </>
  )
}
