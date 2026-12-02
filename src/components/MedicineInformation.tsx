import React from 'react'
import { X, BookOpen, ShieldAlert, Info, Sparkles, ShieldCheck, Clock3, ExternalLink } from 'lucide-react'
import { getMedicinePublicationLabel } from '../lib/medicine-publication-label'

export type MedicineInformationRecord = {
  id: string
  generic_name: string
  brand_name?: string | null
  strength?: string | null
  dosage_form?: string | null
  pack_description?: string | null
  manufacturer?: string | null
  registration_status?: string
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
  information_reviewed_at?: string | null
  ai_classification_status?: string | null
  ai_confidence?: number | string | null
  ai_last_processed_at?: string | null
  medlineplus_drug_name?: string | null
  medlineplus_drug_url?: string | null
  medlineplus_category?: string | null
  medlineplus_category_status?: string | null
  medlineplus_category_evidence_quote?: string | null
  medlineplus_match_status?: string | null
}

export default function MedicineInformation({ medicine, onClose }: { medicine: MedicineInformationRecord; onClose: () => void }) {
  const publication = getMedicinePublicationLabel({
    aiStatus: medicine.ai_classification_status,
    informationReviewedAt: medicine.information_reviewed_at,
  })
  const clinicalVisible = publication.canShowClinicalFields
  const sections = [
    ['What it does', medicine.mechanism_of_action],
    ['What it is used for', medicine.approved_uses],
    ['Who should avoid it', medicine.contraindications],
    ['Important warnings', medicine.warnings],
    ['Possible side effects', medicine.common_side_effects],
    ['How to store it', medicine.storage_instructions],
    ['Counselling information', medicine.counselling_points],
  ] as const

  return <div className="tu-medicine-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
    <section className="tu-medicine-dialog tu-medicine-dialog-ai" role="dialog" aria-modal="true" aria-labelledby="tu-medicine-title">
      <header className="tu-medicine-dialog-head">
        <div><span className="tu-kicker">TUUZA MEDICINE RECORD</span><h2 id="tu-medicine-title">{medicine.brand_name || medicine.generic_name}</h2><p>{medicine.generic_name}{medicine.strength ? ' · ' + medicine.strength : ''}{medicine.dosage_form ? ' · ' + medicine.dosage_form : ''}</p></div>
        <button type="button" onClick={onClose} aria-label="Close medicine information"><X size={20}/></button>
      </header>
      <div className="tu-medicine-ai-status">
        <span className={'tu-ai-publication-badge '+publication.tone}>{publication.pharmacistReviewed ? <ShieldCheck size={14}/> : <Sparkles size={14}/>} {publication.label}</span>
        <p>{publication.description}</p>
      </div>
      <div className="tu-medicine-meta">
        <div><small>Manufacturer</small><b>{medicine.manufacturer || 'Not listed'}</b></div>
        <div><small>Pack</small><b>{medicine.pack_description || 'Not specified'}</b></div>
        <div><small>Catalogue status</small><b>{medicine.registration_status || 'Unverified'}</b></div>
        <div><small>Pharmacological class</small><b>{clinicalVisible ? medicine.pharmacological_class || 'Not recorded' : 'Not published'}</b></div>
        <div><small>Therapeutic class</small><b>{clinicalVisible ? medicine.therapeutic_class || 'Not recorded' : 'Not published'}</b></div>
        <div><small>WHO ATC code</small><b>{clinicalVisible ? medicine.atc_code || 'Not recorded' : 'Not published'}</b></div>
      </div>
      <div className="tu-medicine-content">
        {!clinicalVisible ? <div className="tu-medicine-hold"><ShieldAlert size={20}/><div><b>Clinical information is not available for this record yet.</b><p>AI drafts, incomplete evidence and quarantined records are not presented as clinical guidance. Tuuza will show eligible information after its source and identity checks pass, or after an authorised pharmacist review.</p></div></div> :
          <div className={'tu-medicine-notice '+(publication.pharmacistReviewed?'reviewed':'ai')}><Info size={17}/><p>{publication.pharmacistReviewed ? 'This information has been reviewed by an authorised pharmacist. Always consult the current approved product information and local treatment guidelines.' : 'AI-generated information with supporting evidence extracts. Automated evidence checks do not equal pharmacist approval. Verify the current approved product information before use.'}</p></div>}
        {clinicalVisible && sections.map(([title, value]) => <article className="tu-medicine-info-section" key={title}><h3>{title}</h3><p>{value || 'No supported information has been published for this field.'}</p></article>)}
        <div className="tu-medicine-source"><BookOpen size={16}/><span>{clinicalVisible ? 'Evidence source: ' + (medicine.information_source || 'Source details not available in this view.') : 'No publishable clinical evidence is available.'}</span></div>\n        {medicine.medlineplus_drug_url && <div className="tu-medicine-medlineplus"><ExternalLink size={15}/><div><b>MedlinePlus drug reference</b><span>{medicine.medlineplus_drug_name || medicine.generic_name} · Source: MedlinePlus, National Library of Medicine</span><a href={medicine.medlineplus_drug_url} target="_blank" rel="noreferrer">Open drug monograph</a>{medicine.medlineplus_category && medicine.medlineplus_category_status === 'ai_classified' && <small>AI browse category: {medicine.medlineplus_category} · Not an official MedlinePlus or pharmacological classification</small>}</div></div>}
        <div className="tu-medicine-provenance">
          {medicine.ai_last_processed_at && <span><Clock3 size={13}/> AI processed {new Date(medicine.ai_last_processed_at).toLocaleString()}</span>}
          {medicine.ai_confidence != null && medicine.ai_classification_status === 'published' && <span>Model-reported confidence {(Number(medicine.ai_confidence) * 100).toFixed(1)}% · heuristic, not a calibrated probability</span>}
          {medicine.information_reviewed_at && <span><ShieldCheck size={13}/> Pharmacist review recorded {new Date(medicine.information_reviewed_at).toLocaleDateString()}</span>}
        </div>
      </div>
    </section>
  </div>
}
