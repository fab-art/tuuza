export const MEDLINEPLUS_BROWSE_GROUPS = [
  { name: 'Anti-infectives', children: ['Antibiotics','Antivirals','Antifungals','Antiparasitics','Antituberculosis medicines'] },
  { name: 'Cardiovascular & blood', children: ['Blood pressure medicines','Heart medicines','Blood thinners','Cholesterol medicines','Blood disorders'] },
  { name: 'Endocrine & metabolic', children: ['Diabetes medicines','Hormones','Thyroid medicines','Corticosteroids','Metabolic medicines'] },
  { name: 'Nervous system & mental health', children: ['Antidepressants','Antipsychotics','Antiepileptics','Sedatives','Pain medicines','Anaesthetics'] },
  { name: 'Respiratory & allergy', children: ['Asthma medicines','Allergy medicines','Cold and cough medicines'] },
  { name: 'Gastrointestinal', children: ['Acid-reducing medicines','Antiemetics','Laxatives','Antidiarrhoeals'] },
  { name: 'Cancer & immune system', children: ['Cancer medicines','Immunosuppressants','Immunomodulators'] },
  { name: 'Reproductive & genitourinary', children: ['Contraceptives','Fertility medicines','Urological medicines'] },
  { name: 'Other medicine groups', children: ['Dermatology medicines','Eye and ear medicines','Vaccines and biologics','Vitamins and minerals','Other / Needs review'] },
] as const

export const MEDLINEPLUS_CLASSIFICATION_LABELS = MEDLINEPLUS_BROWSE_GROUPS.flatMap(group => group.children)
export type MedlinePlusBrowseLabel = typeof MEDLINEPLUS_CLASSIFICATION_LABELS[number]

export const normalizeMedicineName = (value: string) => value
  .toLowerCase()
  .normalize('NFKD')
  .replace(/[\\u0300-\\u036f]/g, '')
  .replace(/\\b(as|equivalent to|usp|bp|ph\.?eur\.?)\\b/g, ' ')
  .replace(/[^a-z0-9]+/g, '')
  .trim()

export const classificationStatusLabel = (status?: string | null) => {
  if (status === 'ai_classified') return 'AI classification · evidence linked'
  if (status === 'needs_review') return 'Needs review'
  return 'Not yet classified'
}

export const isPublishedMedlinePlusClassification = (record: {
  medlineplus_category_status?: string | null
  medlineplus_category?: string | null
}) => record.medlineplus_category_status === 'ai_classified' && Boolean(record.medlineplus_category)
