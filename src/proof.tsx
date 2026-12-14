import { useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import { usePrefs } from './i18n'

// Kecilkan foto di browser: sisi terpanjang 1280px, JPEG ~0.75. Biasanya 100-300 KB.
export async function compress(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file)
  const scale = Math.min(1, 1280 / Math.max(bmp.width, bmp.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bmp.width * scale)
  canvas.height = Math.round(bmp.height * scale)
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height)
  bmp.close()
  return new Promise((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error('Foto gagal diproses.'))), 'image/jpeg', 0.75))
}

export async function uploadProof(houseId: string, choreId: string, file: File): Promise<string> {
  const path = `${houseId}/${choreId}/${crypto.randomUUID()}.jpg`
  const { error } = await supabase.storage.from('proofs').upload(path, await compress(file), { contentType: 'image/jpeg' })
  if (error) throw new Error('Foto gagal diunggah. Coba lagi.')
  return path
}

export function ProofImage({ path, alt, small = false }: { path: string; alt: string; small?: boolean }) {
  const { t } = usePrefs()
  const [url, setUrl] = useState('')
  const [failed, setFailed] = useState(false)
  const dlg = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    let live = true
    supabase.storage.from('proofs').createSignedUrl(path, 3600).then(({ data, error }) => {
      if (!live) return
      if (error || !data) setFailed(true)
      else setUrl(data.signedUrl)
    })
    return () => { live = false }
  }, [path])
  if (failed) return <p className="caption muted">{t('Foto bukti tidak bisa dimuat.')}</p>
  if (!url) return <div className={`proof skeleton-thumb ${small ? 'small' : ''}`} aria-busy="true" />
  return (
    <>
      <button type="button" className={`proof ${small ? 'small' : ''}`} onClick={() => dlg.current?.showModal()} aria-label={t('Lihat {alt} lebih besar', { alt })}>
        <img src={url} alt={alt} loading="lazy" onError={() => setFailed(true)} />
      </button>
      <dialog ref={dlg} className="dialog photo" onClick={() => dlg.current?.close()}>
        <img src={url} alt={alt} />
        <p className="caption muted">{t('Ketuk di mana saja untuk menutup.')}</p>
      </dialog>
    </>
  )
}
