import React from 'react'
import { X, BookOpen, ShieldAlert, Info } from 'lucide-react'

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
}

export default function MedicineInformation({ medicine, onClose }: { medicine: MedicineInformationRecord; onClose: () => void }) {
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
    <section className="tu-medicine-dialog" role="dialog" aria-modal="true" aria-labelledby="tu-medicine-title">
      <header className="tu-medicine-dialog-head">
        <div><span className="tu-kicker">MEDICINE INFORMATION</span><h2 id="tu-medicine-title">{medicine.brand_name || medicine.generic_name}</h2><p>{medicine.generic_name}{medicine.strength ? ' · ' + medicine.strength : ''}{medicine.dosage_form ? ' · ' + medicine.dosage_form : ''}</p></div>
        <button type="button" onClick={onClose} aria-label="Close medicine information"><X size={20}/></button>
      </header>
      <div className="tu-medicine-meta">
        <div><small>Pharmacological class</small><b>{medicine.pharmacological_class || 'Not yet classified'}</b></div>
        <div><small>Therapeutic class</small><b>{medicine.therapeutic_class || 'Not yet recorded'}</b></div>
        <div><small>ATC code</small><b>{medicine.atc_code || 'Not yet recorded'}</b></div>
        <div><small>Manufacturer</small><b>{medicine.manufacturer || 'Not listed'}</b></div>
        <div><small>Pack</small><b>{medicine.pack_description || 'Not specified'}</b></div>
        <div><small>Catalogue status</small><b>{medicine.registration_status || 'Unverified'}</b></div>
      </div>
      <div className="tu-medicine-content">
        <div className="tu-medicine-notice"><Info size={17}/><p>This information panel is being populated and clinically reviewed. Blank sections mean details have not yet been verified. Always check the approved product information and local treatment guidelines before use.</p></div>
        {sections.map(([title, value]) => <article className="tu-medicine-info-section" key={title}><h3>{title}</h3><p>{value || 'Information not yet added or verified.'}</p></article>)}
        <div className="tu-medicine-source"><BookOpen size={16}/><span>Source: {medicine.information_source || 'No clinical information source recorded yet.'}</span>{medicine.information_reviewed_at && <small>Reviewed {new Date(medicine.information_reviewed_at).toLocaleDateString()}</small>}</div>
      </div>
    </section>
  </div>
}
