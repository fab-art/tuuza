export type IntelligenceSource = {
  id: string
  source_type: string
  source_url: string
  jurisdiction: string
  exact_product_match: boolean
  field_scope: string[]
  evidence_text: string
}

export type FieldCandidate = {
  value: string | null
  confidence: number
  evidence_source_ids: string[]
  evidence_quotes: string[]
  rationale: string
}

export const MEDICINE_INTELLIGENCE_FIELDS = [
  'pharmacological_class', 'therapeutic_class', 'atc_code', 'mechanism_of_action',
  'approved_uses', 'contraindications', 'warnings', 'common_side_effects',
  'storage_instructions', 'counselling_points',
] as const

export type MedicineIntelligenceField = typeof MEDICINE_INTELLIGENCE_FIELDS[number]

const TRUSTED_HOSTS = [
  'monitoring.rwandafda.gov.rw', 'rwandafda.gov.rw', 'atcddd.fhi.no',
  'who.int', 'iris.who.int', 'moh.gov.rw', 'rbc.gov.rw',
]

const RWANDA_PRODUCT_FIELDS = new Set<MedicineIntelligenceField>([
  'mechanism_of_action', 'approved_uses', 'contraindications', 'warnings',
  'common_side_effects', 'storage_instructions', 'counselling_points',
])

export function isTrustedMedicineSourceUrl(raw: string): boolean {
  try {
    const url = new URL(raw)
    return url.protocol === 'https:' && TRUSTED_HOSTS.some(host =>
      url.hostname === host || url.hostname.endsWith('.' + host),
    )
  } catch {
    return false
  }
}

export function evaluateMedicineField(
  field: MedicineIntelligenceField,
  candidate: FieldCandidate,
  sources: IntelligenceSource[],
): { allowed: boolean; reason: string } {
  const value = candidate.value?.trim()
  if (!value) return { allowed: false, reason: 'No supported value was extracted.' }
  if (value.length > 4000) return { allowed: false, reason: 'Candidate exceeds the field length limit.' }
  if (!Number.isFinite(candidate.confidence) || candidate.confidence < 0.985 || candidate.confidence > 1) {
    return { allowed: false, reason: 'Confidence is below the autonomous publication threshold (98.5%).' }
  }
  if (!candidate.evidence_source_ids.length) return { allowed: false, reason: 'No field-level evidence source was cited.' }
  if (!Array.isArray(candidate.evidence_quotes) || candidate.evidence_quotes.length === 0) return { allowed: false, reason: 'No verbatim evidence quote was supplied.' }

  const cited = candidate.evidence_source_ids.map(id => sources.find(source => source.id === id))
  if (cited.some(source => !source)) return { allowed: false, reason: 'One or more cited evidence records are missing.' }
  const valid = cited as IntelligenceSource[]
  if (valid.some(source => !isTrustedMedicineSourceUrl(source.source_url))) {
    return { allowed: false, reason: 'Evidence includes a source outside the trusted official-domain allowlist.' }
  }
  if (valid.some(source => !source.exact_product_match)) {
    return { allowed: false, reason: 'Evidence has not been marked as an exact product/ingredient match.' }
  }
  if (valid.some(source => !source.field_scope.includes(field))) {
    return { allowed: false, reason: 'At least one cited source is not scoped to this field.' }
  }
  const normalise = (text: string) => text.toLocaleLowerCase().replace(/\\s+/g, ' ').trim()
  const quoteSupported = candidate.evidence_quotes.some(quote => {
    const q = typeof quote === 'string' ? normalise(quote) : ''
    return q.length >= 12 && valid.some(source => source.field_scope.includes(field) && normalise(source.evidence_text).includes(q))
  })
  if (!quoteSupported) return { allowed: false, reason: 'No verbatim evidence quote could be matched to the cited source extract.' }
  if (field === 'atc_code') {
    if (!/^[A-Z][0-9]{2}[A-Z]{2}[0-9]{2}$/.test(value)) {
      return { allowed: false, reason: 'ATC code does not match the WHO seven-character format.' }
    }
    if (valid.some(source => source.source_type !== 'who_atc_index')) {
      return { allowed: false, reason: 'ATC codes may only be published from the WHO ATC/DDD Index.' }
    }
  }
  if (RWANDA_PRODUCT_FIELDS.has(field) && valid.some(source => source.source_type !== 'rwanda_fda_product_information')) {
    return { allowed: false, reason: 'Product-specific clinical fields require Rwanda FDA-approved product information.' }
  }
  if (field === 'therapeutic_class' && valid.some(source => !['who_atc_index', 'rwanda_fda_product_information'].includes(source.source_type))) {
    return { allowed: false, reason: 'Therapeutic class requires WHO ATC or Rwanda FDA product information.' }
  }
  if (field === 'pharmacological_class' && valid.some(source => !['rwanda_fda_product_information', 'other_regulator_product_information'].includes(source.source_type))) {
    return { allowed: false, reason: 'Pharmacological class requires an approved product-information source.' }
  }
  if (RWANDA_PRODUCT_FIELDS.has(field) && valid.some(source => source.jurisdiction !== 'RW')) {
    return { allowed: false, reason: 'Non-Rwanda sources cannot autonomously publish clinical information for Rwanda.' }
  }
  return { allowed: true, reason: 'Field passed source, match, scope and confidence checks.' }
}

export function validateMedicineIdentity(identityMatch: boolean, confidence: number, conflicts: string[]) {
  if (!identityMatch) return { allowed: false, reason: 'AI could not confirm the exact medicine identity.' }
  if (!Number.isFinite(confidence) || confidence < 0.995 || confidence > 1) {
    return { allowed: false, reason: 'Medicine identity confidence is below 99.5%.' }
  }
  if (conflicts.length) return { allowed: false, reason: 'Conflicting identity evidence: ' + conflicts.slice(0, 5).join('; ') }
  return { allowed: true, reason: 'Exact medicine identity passed the autonomous matching threshold.' }
}
