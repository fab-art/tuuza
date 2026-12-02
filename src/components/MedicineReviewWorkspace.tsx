import React, { useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
import { BookOpen, Search, Save, ShieldCheck, UserPlus } from 'lucide-react'

type Medicine = {
  id: string
  generic_name: string
  brand_name?: string | null
  strength?: string | null
  dosage_form?: string | null
  pharmacological_class?: string | null
  therapeutic_class?: string | null
  atc_code?: string | null
  mechanism_of_action?: string | null
  approved_uses?: string | null
  contraindications?: string | null
  warnings?: string | null
  common_side_effects?: string | null
  storage_instructions?: string | null
  counselling_points?: string | null
  information_source?: string | null
}

type Fields = Omit<Medicine, 'id' | 'generic_name' | 'brand_name' | 'strength' | 'dosage_form'>
type AuditEntry = { id: string; source: string; reviewed_at: string; reviewer_id: string; medicine?: { generic_name?: string; brand_name?: string | null } | null }

const emptyFields: Fields = {
  pharmacological_class: '', therapeutic_class: '', atc_code: '', mechanism_of_action: '',
  approved_uses: '', contraindications: '', warnings: '', common_side_effects: '',
  storage_instructions: '', counselling_points: '', information_source: '',
}

const fieldRows: Array<[keyof Fields, string, string]> = [
  ['pharmacological_class', 'Pharmacological class', 'e.g. Selective beta-2 adrenergic agonist'],
  ['therapeutic_class', 'Therapeutic class', 'Clinical or therapeutic category'],
  ['atc_code', 'WHO ATC code', 'e.g. R03AC02'],
  ['mechanism_of_action', 'Mechanism of action', 'Explain the pharmacological action'],
  ['approved_uses', 'Approved uses', 'Use the approved product information; specify formulation where relevant'],
  ['contraindications', 'Contraindications', 'List sourced contraindications'],
  ['warnings', 'Warnings and precautions', 'Include important precautions and monitoring'],
  ['common_side_effects', 'Common side effects', 'Use product-specific sourced information'],
  ['storage_instructions', 'Storage instructions', 'Use the product label or approved leaflet'],
  ['counselling_points', 'Counselling points', 'Practical patient advice supported by the source'],
  ['information_source', 'Source reference (required)', 'Document title, issuer, version/date and URL or reference'],
]

export default function MedicineReviewWorkspace({ isPlatformAdmin, onNotify }: { isPlatformAdmin: boolean; onNotify: (message: string) => void }) {
  const db = supabase! as any
  const onNotifyRef = useRef(onNotify)
  onNotifyRef.current = onNotify
  const [isReviewer, setIsReviewer] = useState(false)
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [results, setResults] = useState<Medicine[]>([])
  const [selected, setSelected] = useState<Medicine | null>(null)
  const [fields, setFields] = useState<Fields>(emptyFields)
  const [reviewerId, setReviewerId] = useState('')
  const [qualification, setQualification] = useState('')
  const [registrationReference, setRegistrationReference] = useState('')
  const [active, setActive] = useState(true)
  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>([])
  const [auditLoading, setAuditLoading] = useState(false)

  useEffect(() => {
    db.rpc('is_medicine_information_reviewer').then(({ data, error }: { data: any; error: any }) => {
      if (error) onNotifyRef.current('Could not check medicine reviewer access: ' + error.message)
      else setIsReviewer(Boolean(data))
    })
  }, [db])

  const loadAudit = async () => {
    if (!isPlatformAdmin) return
    setAuditLoading(true)
    const { data, error } = await db.from('medicine_information_audit')
      .select('id,source,reviewed_at,reviewer_id,medicine:medicines(generic_name,brand_name)')
      .order('reviewed_at', { ascending: false }).limit(50)
    setAuditLoading(false)
    if (error) onNotifyRef.current('Could not load medicine review audit: ' + error.message)
    else setAuditEntries((data || []) as AuditEntry[])
  }

  useEffect(() => {
    if (isPlatformAdmin) loadAudit()
  }, [db, isPlatformAdmin])

  const findMedicines = async (event: React.FormEvent) => {
    event.preventDefault()
    if (search.trim().length < 2) { onNotify('Enter at least two characters to search.'); return }
    setLoading(true)
    const { data, error } = await db.from('medicines')
      .select('id,generic_name,brand_name,strength,dosage_form,pharmacological_class,therapeutic_class,atc_code,mechanism_of_action,approved_uses,contraindications,warnings,common_side_effects,storage_instructions,counselling_points,information_source')
      .or('generic_name.ilike.%' + search.trim() + '%,brand_name.ilike.%' + search.trim() + '%')
      .order('generic_name').limit(30)
    setLoading(false)
    if (error) onNotify(error.message)
    else setResults((data || []) as Medicine[])
  }

  const chooseMedicine = (medicine: Medicine) => {
    setSelected(medicine)
    const next = { ...emptyFields }
    for (const key of Object.keys(next) as Array<keyof Fields>) next[key] = medicine[key] || ''
    setFields(next)
  }

  const nominateReviewer = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!reviewerId.trim() || !qualification.trim()) { onNotify('User ID and qualification are required.'); return }
    setLoading(true)
    const { error } = await db.rpc('set_medicine_information_reviewer', {
      p_user_id: reviewerId.trim(),
      p_qualification: qualification.trim(),
      p_registration_reference: registrationReference.trim() || null,
      p_active: active,
    })
    setLoading(false)
    if (error) onNotify(error.message)
    else { onNotify('Medicine information reviewer access updated.'); setReviewerId(''); setQualification(''); setRegistrationReference('') }
  }

  const publish = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!selected) return
    const atc = fields.atc_code?.trim()
    if (atc && !/^[A-Z][0-9]{2}[A-Z]{2}[0-9]{2}$/.test(atc)) {
      onNotify('Check the ATC code format (for example, R03AC02).')
      return
    }
    if (!fields.information_source?.trim()) { onNotify('A traceable source is required before publishing.'); return }
    setLoading(true)
    const { error } = await db.rpc('publish_medicine_information', {
      p_medicine_id: selected.id,
      p_pharmacological_class: fields.pharmacological_class || null,
      p_therapeutic_class: fields.therapeutic_class || null,
      p_atc_code: atc || null,
      p_mechanism_of_action: fields.mechanism_of_action || null,
      p_approved_uses: fields.approved_uses || null,
      p_contraindications: fields.contraindications || null,
      p_warnings: fields.warnings || null,
      p_common_side_effects: fields.common_side_effects || null,
      p_storage_instructions: fields.storage_instructions || null,
      p_counselling_points: fields.counselling_points || null,
      p_information_source: fields.information_source,
    })
    setLoading(false)
    if (error) onNotify(error.message)
    else {
      onNotify('Medicine information published and audit-recorded.')
      setSelected(null)
      setResults([])
      setFields(emptyFields)
      setSearch('')
      if (isPlatformAdmin) await loadAudit()
    }
  }

  if (!isReviewer && !isPlatformAdmin) return <div className="tu-empty"><ShieldCheck/><h3>Reviewer access required</h3><p>This workspace is restricted to reviewers nominated by a Tuuza platform administrator. Clinical information cannot be published by ordinary marketplace users.</p></div>

  return <div className="tu-medicine-review">
    <div className="tu-info-banner"><ShieldCheck/><div><b>Controlled clinical-information publishing</b><p>Only publish information supported by an authoritative, product-appropriate source. Every save records the reviewer and an audit snapshot.</p></div></div>
    {isPlatformAdmin && <section className="tu-panel">
      <div className="tu-review-section-head"><UserPlus/><div><h2>Nominate a medicine reviewer</h2><p>Use the user UUID from the registered Tuuza account. Record relevant professional qualifications and registration details.</p></div></div>
      <form className="tu-reviewer-form" onSubmit={nominateReviewer}>
        <label>Registered user UUID<input required value={reviewerId} onChange={e=>setReviewerId(e.target.value)} placeholder="Supabase Auth user ID"/></label>
        <label>Qualification<input required value={qualification} onChange={e=>setQualification(e.target.value)} placeholder="e.g. Registered pharmacist"/></label>
        <label>Professional registration reference<input value={registrationReference} onChange={e=>setRegistrationReference(e.target.value)} placeholder="Registration number (if applicable)"/></label>
        <label className="tu-reviewer-active"><input type="checkbox" checked={active} onChange={e=>setActive(e.target.checked)}/> Active reviewer</label>
        <button className="tu-primary" disabled={loading}>Save reviewer access</button>
      </form>
    </section>}
    <section className="tu-panel">
      <div className="tu-review-section-head"><BookOpen/><div><h2>Review medicine information</h2><p>Search the shared catalogue and select one medicine record to review.</p></div></div>
      <form className="tu-review-search" onSubmit={findMedicines}><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search generic or brand name…"/><button className="tu-primary" disabled={loading}><Search size={16}/> Search</button></form>
      {results.length > 0 && <div className="tu-review-results">{results.map(m=><button type="button" key={m.id} className={selected?.id===m.id?'selected':''} onClick={()=>chooseMedicine(m)}><b>{m.brand_name || m.generic_name}</b><span>{m.generic_name} · {m.strength || 'Strength not specified'} · {m.dosage_form || 'Form not specified'}</span><small>{m.information_source ? 'Previously reviewed' : 'Not yet reviewed'}</small></button>)}</div>}
      {selected && <form className="tu-review-editor" onSubmit={publish}>
        <div className="tu-review-selected"><b>{selected.brand_name || selected.generic_name}</b><span>{selected.generic_name} · {selected.strength || 'Strength not specified'} · {selected.dosage_form || 'Form not specified'}</span></div>
        {fieldRows.map(([key, label, placeholder])=><label key={key}>{label}{key==='atc_code'?<input value={fields[key] || ''} onChange={e=>setFields(old=>({...old,[key]:e.target.value.toUpperCase()}))} placeholder={placeholder}/>:key==='pharmacological_class'||key==='therapeutic_class'?<input value={fields[key] || ''} onChange={e=>setFields(old=>({...old,[key]:e.target.value}))} placeholder={placeholder}/>:<textarea rows={key==='information_source'?3:4} value={fields[key] || ''} onChange={e=>setFields(old=>({...old,[key]:e.target.value}))} placeholder={placeholder}/>}</label>)}
        <div className="tu-review-submit"><small>Saving publishes these details to the medicine information panel and records the previous and new values in the audit history.</small><button className="tu-primary" disabled={loading}><Save size={16}/> {loading?'Publishing…':'Publish reviewed information'}</button></div>
      </form>}
    </section>
    {isPlatformAdmin && <section className="tu-panel">
      <div className="tu-review-section-head"><ShieldCheck/><div><h2>Medicine review audit trail</h2><p>Latest 50 publishing events. This history is restricted to platform administrators.</p></div><button type="button" className="tu-secondary" onClick={loadAudit} disabled={auditLoading}>{auditLoading ? 'Refreshing…' : 'Refresh audit'}</button></div>
      {auditEntries.length === 0 ? <p className="tu-review-audit-empty">{auditLoading ? 'Loading audit history…' : 'No medicine information has been published yet.'}</p> : <div className="tu-review-audit-list">
        {auditEntries.map(entry => <article key={entry.id} className="tu-review-audit-entry">
          <div><b>{entry.medicine?.brand_name || entry.medicine?.generic_name || 'Medicine record'}</b><span>{entry.medicine?.generic_name || 'Catalogue entry'} · Reviewer {entry.reviewer_id}</span></div>
          <div><small>{new Date(entry.reviewed_at).toLocaleString()}</small><p>{entry.source}</p></div>
        </article>)}
      </div>}
    </section>}
  </div>
}
