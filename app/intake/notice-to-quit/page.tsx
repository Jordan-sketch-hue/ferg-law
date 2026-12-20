'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function NoticeToQuitIntake() {
  const router = useRouter()
  const [form, setForm] = useState({ landlord: '', tenant: '', address: '', reason: '' })
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [upload, setUpload] = useState('')

  function update(key: string, value: string) { setForm((current) => ({ ...current, [key]: value })) }
  async function attach(file: File) { setUpload('Preparing secure upload…'); const r=await fetch('/api/storage/upload-url',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({filename:file.name,contentType:file.type})}); const d=await r.json(); if(!r.ok){setUpload(d.error||'Upload unavailable');return} const put=await fetch(d.uploadUrl,{method:'PUT',headers:{'content-type':file.type},body:file}); setUpload(put.ok?`Attached securely: ${file.name}`:'Upload failed') }

  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setMessage('')
    try {
      const response = await fetch('/api/matters', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ documentType: 'notice_to_quit', jurisdiction: 'Jamaica', intake: { ...form, supportingFile: upload } }) })
      if (!response.ok) throw new Error('Database is not configured for this preview.')
      const data = await response.json()
      setMessage(`Draft saved: ${data.matter.id}`)
      router.push('/?mode=client&saved=1')
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Unable to save draft.') }
    finally { setBusy(false) }
  }

  return <main><header><div className="logo">Document<span>Studio</span></div><small>Ferguson Law Jamaica · controlled pilot</small></header><div className="shell"><section className="card client intake"><label>NOTICE TO QUIT · JAMAICA</label><h1>Start with the essential facts.</h1><p className="muted">This guided draft is not released until the required information is reviewed and verified.</p><form onSubmit={submit}><label>Landlord / owner name<input required value={form.landlord} onChange={e => update('landlord', e.target.value)} /></label><label>Tenant name<input required value={form.tenant} onChange={e => update('tenant', e.target.value)} /></label><label>Property address<textarea required rows={3} value={form.address} onChange={e => update('address', e.target.value)} /></label><label>Reason for notice<textarea required rows={4} value={form.reason} onChange={e => update('reason', e.target.value)} /></label><label>Supporting document (optional)<input type="file" accept="application/pdf,.docx,image/png,image/jpeg" onChange={e=>e.target.files?.[0]&&attach(e.target.files[0])}/></label>{upload&&<p className="muted">{upload}</p>}<div className="notice">Next: save draft → AI gap check → lawyer rubric review → approved output.</div><button className="primary" disabled={busy}>{busy ? 'Saving…' : 'Save draft and continue'}</button>{message && <p className="saved">{message}</p>}</form></section></div></main>
}
