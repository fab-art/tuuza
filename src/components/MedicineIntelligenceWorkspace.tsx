import React, { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import { MEDICINE_INTELLIGENCE_FIELDS, isTrustedMedicineSourceUrl } from '../lib/medicine-intelligence-policy'
import { Activity, AlertTriangle, BrainCircuit, CheckCircle2, Database, Play, Plus, RefreshCw, ShieldCheck } from 'lucide-react'

type Medicine = { id: string; generic_name: string; brand_name: string | null; strength: string | null; dosage_form: string | null }
type Job = { id: string; status: string; created_at: string; confidence: number | null; published_fields: string[]; error_message: string | null; medicine?: { generic_name?: string; brand_name?: string | null } | null }
type SourceRow = { id: string; title: string; issuer: string; source_url: string; active: boolean; created_at: string; medicine?: { generic_name?: string; brand_name?: string | null } | null }

const fieldLabels: Record<string, string> = {
  pharmacological_class: 'Pharmacological class', therapeutic_class: 'Therapeutic class', atc_code: 'WHO ATC code',
  mechanism_of_action: 'Mechanism of action', approved_uses: 'Approved uses', contraindications: 'Contraindications',
  warnings: 'Warnings', common_side_effects: 'Common side effects', storage_instructions: 'Storage instructions',
  counselling_points: 'Counselling points',
}
const sourceTypes = [
  ['rwanda_fda_product_information', 'Rwanda FDA approved product information'],
  ['rwanda_fda_register', 'Rwanda FDA product register'],
  ['who_atc_index', 'WHO ATC/DDD Index'],
  ['rwanda_national_guideline', 'Rwanda national treatment guideline'],
  ['who_guideline', 'WHO guideline'],
  ['other_regulator_product_information', 'Other regulator approved product information'],
]

export default function MedicineIntelligenceWorkspace({ onNotify }: { onNotify: (message: string) => void }) {
  const db = supabase! as any
  const [jobs, setJobs] = useState<Job[]>([])
  const [sources, setSources] = useState<SourceRow[]>([])
  const [sourceCount, setSourceCount] = useState(0)
  const [loading, setLoading] = useState(false)
  const [medicineSearch, setMedicineSearch] = useState('')
  const [medicines, setMedicines] = useState<Medicine[]>([])
  const [medicineId, setMedicineId] = useState('')
  const [sourceType, setSourceType] = useState('rwanda_fda_product_information')
  const [issuer, setIssuer] = useState('Rwanda Food and Drugs Authority')
  const [title, setTitle] = useState('')
  const [sourceUrl, setSourceUrl] = useState('')
  const [version, setVersion] = useState('')
  const [exactMatch, setExactMatch] = useState(false)
  const [scope, setScope] = useState<string[]>(['pharmacological_class','therapeutic_class','mechanism_of_action','approved_uses','contraindications','warnings','common_side_effects','storage_instructions','counselling_points'])
  const [evidence, setEvidence] = useState('')

  const counts = useMemo(() => ({
    queued: jobs.filter(j => j.status === 'queued').length,
    running: jobs.filter(j => j.status === 'running').length,
    completed: jobs.filter(j => j.status === 'completed').length,
    quarantined: jobs.filter(j => j.status === 'quarantined').length,
    failed: jobs.filter(j => j.status === 'failed').length,
  }), [jobs])

  const refresh = async () => {
    setLoading(true)
    const [{ data, error }, sourceResult, sourceRows] = await Promise.all([
      db.from('medicine_intelligence_jobs').select('id,status,created_at,confidence,published_fields,error_message,medicine:medicines(generic_name,brand_name)').order('created_at', { ascending: false }).limit(40),
      db.from('medicine_intelligence_sources').select('id', { count: 'exact', head: true }),
      db.from('medicine_intelligence_sources').select('id,title,issuer,source_url,active,created_at,medicine:medicines(generic_name,brand_name)').order('created_at', { ascending: false }).limit(30),
    ])
    setLoading(false)
    if (error) onNotify('Could not refresh AI jobs: ' + error.message)
    else setJobs((data || []) as Job[])
    if (sourceResult.error) onNotify('Could not count evidence sources: ' + sourceResult.error.message)
    else setSourceCount(sourceResult.count || 0)
    if (sourceRows.error) onNotify('Could not load evidence sources: ' + sourceRows.error.message)
    else setSources((sourceRows.data || []) as SourceRow[])
  }

  useEffect(() => { void refresh() }, [])

  const searchMedicines = async () => {
    if (medicineSearch.trim().length < 2) { onNotify('Enter at least two characters to search the catalogue.'); return }
    const { data, error } = await db.from('medicines').select('id,generic_name,brand_name,strength,dosage_form')
      .or('generic_name.ilike.%' + medicineSearch.trim() + '%,brand_name.ilike.%' + medicineSearch.trim() + '%')
      .order('generic_name').limit(20)
    if (error) onNotify(error.message)
    else setMedicines((data || []) as Medicine[])
  }

  const toggleScope = (field: string) => setScope(old => old.includes(field) ? old.filter(x => x !== field) : [...old, field])

  const saveSource = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!medicineId) { onNotify('Select the exact medicine record first.'); return }
    if (!isTrustedMedicineSourceUrl(sourceUrl)) { onNotify('Use HTTPS from an approved Rwanda FDA, WHO, Rwanda MoH or RBC domain.'); return }
    if (!exactMatch) { onNotify('Confirm the source matches the exact product or active ingredient before saving.'); return }
    if (scope.length === 0) { onNotify('Select at least one field this evidence supports.'); return }
    if (evidence.trim().length < 40 || evidence.trim().length > 20000) { onNotify('Evidence text must be between 40 and 20,000 characters.'); return }
    setLoading(true)
    const bytes = new TextEncoder().encode(evidence.trim())
    const digest = await crypto.subtle.digest('SHA-256', bytes)
    const evidenceSha = [...new Uint8Array(digest)].map(x => x.toString(16).padStart(2, '0')).join('')
    const jurisdiction = sourceType === 'rwanda_fda_product_information' || sourceType === 'rwanda_fda_register' || sourceType === 'rwanda_national_guideline' ? 'RW' : 'INTL'
    const { error } = await db.from('medicine_intelligence_sources').insert({
      medicine_id: medicineId, source_type: sourceType, issuer: issuer.trim(), title: title.trim(),
      source_url: sourceUrl.trim(), source_version: version.trim() || null, jurisdiction,
      exact_product_match: exactMatch, field_scope: scope, evidence_text: evidence.trim(),
      evidence_sha256: evidenceSha, created_by: (await db.auth.getUser()).data.user?.id,
    })
    setLoading(false)
    if (error) { onNotify('Could not save evidence source: ' + error.message); return }
    onNotify('Evidence source saved. It is now available to the AI worker.')
    setTitle(''); setSourceUrl(''); setVersion(''); setEvidence(''); setExactMatch(false); setMedicines([]); setMedicineSearch(''); setMedicineId('')
    await refresh()
  }

  const deactivateSource = async (id: string) => {
    if (!window.confirm('Deactivate this evidence source? It will remain in the audit trail but cannot be used for new AI jobs.')) return
    const { error } = await db.rpc('deactivate_medicine_intelligence_source', { p_source_id: id })
    if (error) onNotify('Could not deactivate evidence source: ' + error.message)
    else { onNotify('Evidence source deactivated. Existing audit history is preserved.'); await refresh() }
  }

  const queueBatch = async () => {
    setLoading(true)
    const { data, error } = await db.rpc('enqueue_medicine_intelligence', { p_medicine_id: null, p_limit: 20 })
    setLoading(false)
    if (error) { onNotify('Queue request failed: ' + error.message); return }
    onNotify('Queued ' + Number(data || 0) + ' medicine record(s) with eligible source evidence.')
    await refresh()
  }

  const processBatch = async () => {
    setLoading(true)
    const { data, error } = await db.functions.invoke('medicine-intelligence', { body: { action: 'process', limit: 3 } })
    setLoading(false)
    if (error) { onNotify('AI worker did not complete: ' + error.message); return }
    if (data?.error) { onNotify(data.message || data.error); return }
    onNotify('AI worker processed ' + Number(data?.processed || 0) + ' job(s). Review the field-level results and quarantine list.')
    await refresh()
  }

  return <div className="tu-mi-workspace">
    <div className="tu-mi-banner"><BrainCircuit/><div><b>Autonomous AI with evidence-gated publication</b><p>The AI may publish eligible catalogue fields without per-record approval. It cannot change Rwanda registration status, create dosage advice, or publish unsupported clinical claims. Ambiguous records are quarantined automatically.</p></div></div>
    <div className="tu-mi-stats">
      <div><span>Evidence sources</span><b>{sourceCount}</b></div>
      <div><span>Queued</span><b>{counts.queued}</b></div>
      <div><span>Running</span><b>{counts.running}</b></div>
      <div><span>Completed</span><b>{counts.completed}</b></div>
      <div><span>Quarantined</span><b>{counts.quarantined}</b></div>
      <div><span>Failed</span><b>{counts.failed}</b></div>
    </div>
    <section className="tu-panel">
      <div className="tu-mi-head"><div><Database/><div><h2>Register trusted evidence</h2><p>Attach source extracts to the exact catalogue medicine. The AI uses only these source records.</p></div></div></div>
      <form className="tu-mi-source-form" onSubmit={saveSource}>
        <div className="tu-mi-search"><input value={medicineSearch} onChange={e=>setMedicineSearch(e.target.value)} placeholder="Search generic or brand name…"/><button type="button" className="tu-secondary" onClick={searchMedicines}>Find medicine</button></div>
        {medicines.length > 0 && <label>Exact catalogue medicine<select required value={medicineId} onChange={e=>setMedicineId(e.target.value)}><option value="">Select medicine</option>{medicines.map(m=><option key={m.id} value={m.id}>{m.brand_name || m.generic_name} · {m.generic_name} · {m.strength || 'strength n/a'} · {m.dosage_form || 'form n/a'}</option>)}</select></label>}
        <div className="tu-mi-fields">
          <label>Source type<select value={sourceType} onChange={e=>{setSourceType(e.target.value);setIssuer(e.target.value.startsWith('rwanda_fda')?'Rwanda Food and Drugs Authority':e.target.value.startsWith('who_')?'World Health Organization':'Rwanda Ministry of Health')}}>{sourceTypes.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
          <label>Issuing authority<input required value={issuer} onChange={e=>setIssuer(e.target.value)}/></label>
          <label>Document title<input required value={title} onChange={e=>setTitle(e.target.value)} placeholder="Approved product information / ATC entry"/></label>
          <label>Official source URL<input required type="url" value={sourceUrl} onChange={e=>setSourceUrl(e.target.value)} placeholder="https://…"/></label>
          <label>Version / date<input value={version} onChange={e=>setVersion(e.target.value)} placeholder="Edition, revision or publication date"/></label>
        </div>
        <div className="tu-mi-scope"><b>Fields supported by this source</b><div>{MEDICINE_INTELLIGENCE_FIELDS.map(field=><label key={field}><input type="checkbox" checked={scope.includes(field)} onChange={()=>toggleScope(field)}/>{fieldLabels[field]}</label>)}</div></div>
        <label className="tu-mi-match"><input type="checkbox" checked={exactMatch} onChange={e=>setExactMatch(e.target.checked)}/> I have checked that this source matches the exact product / active ingredient, strength and formulation as applicable.</label>
        <label>Evidence extract<textarea required rows={5} value={evidence} onChange={e=>setEvidence(e.target.value)} placeholder="Paste the relevant text from the official source. Keep source wording and qualifications intact."/></label>
        <p className="tu-mi-help">Evidence is hashed at capture time. The hash protects extract integrity; it does not authenticate the source. Verify the official document and exact medicine/formulation before attesting. Model confidence is a heuristic, not a calibrated probability. Do not paste patient data.</p>
        <button className="tu-primary" disabled={loading}><Plus size={15}/> Save evidence source</button>
      </form>
    </section>
    <section className="tu-panel">
      <div className="tu-mi-head"><div><Database/><div><h2>Registered evidence sources</h2><p>Evidence records are append-only. Incorrect sources can be deactivated, not deleted.</p></div></div></div>
      {sources.length === 0 ? <p className="tu-mi-help">No evidence sources registered yet.</p> : <div className="tu-mi-source-list">{sources.map(source=><article key={source.id} className="tu-mi-source-row"><div><b>{source.title}</b><small>{source.medicine?.brand_name || source.medicine?.generic_name || 'Medicine'} · {source.issuer}</small><a href={source.source_url} target="_blank" rel="noreferrer">{source.source_url}</a></div><span className={'tu-mi-source-state '+(source.active?'active':'inactive')}>{source.active?'Active':'Inactive'}</span>{source.active&&<button className="tu-secondary" onClick={()=>deactivateSource(source.id)}>Deactivate</button>}</article>)}</div>}
    </section>
    <section className="tu-panel">
      <div className="tu-mi-head"><div><Activity/><div><h2>Autonomous processing queue</h2><p>Only records with active, hash-verified official evidence can be queued.</p></div></div><button className="tu-secondary" onClick={refresh} disabled={loading}><RefreshCw size={14}/> Refresh</button></div>
      <div className="tu-mi-actions"><button className="tu-primary" onClick={queueBatch} disabled={loading}><Plus size={15}/> Queue next 20 eligible medicines</button><button className="tu-primary" onClick={processBatch} disabled={loading}><Play size={15}/> Process next AI batch (3)</button></div>
      <div className="tu-mi-safety"><ShieldCheck/><span>Automatic publication threshold: at least 98.5% model-reported field confidence and 99.5% model-reported exact-identity confidence. These scores are heuristic, not calibrated probabilities. Product-specific clinical claims require Rwanda FDA-approved product information. Registration status is never AI-published.</span></div>
      {jobs.length === 0 ? <div className="tu-empty"><AlertTriangle/><h3>No AI jobs yet</h3><p>Register source evidence for a medicine, then queue it for enrichment.</p></div> : <div className="tu-mi-jobs"><div className="tu-mi-job-row tu-mi-job-header"><span>Medicine</span><span>Status</span><span>Model confidence</span><span>Published fields</span><span>Created</span></div>{jobs.map(job=><div className="tu-mi-job-row" key={job.id}><span><b>{job.medicine?.brand_name || job.medicine?.generic_name || job.id.slice(0,8)}</b><small>{job.medicine?.generic_name || 'Catalogue medicine'}</small></span><span className={'tu-mi-status '+job.status}>{job.status}</span><span>{job.confidence == null ? '—' : (Number(job.confidence)*100).toFixed(1)+'%'}</span><span>{job.published_fields?.length || 0}</span><span>{new Date(job.created_at).toLocaleString()}</span></div>)}</div>}
      <p className="tu-mi-help">The first release uses curated official evidence extracts. Automated source discovery, PDF ingestion and scheduled unattended processing are the next connector phase; the worker does not invent or web-search citations.</p>
    </section>
  </div>
}
