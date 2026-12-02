export type MedicineAiStatus = 'not_processed' | 'queued' | 'published' | 'partial' | 'quarantined' | 'failed' | string

export type MedicinePublicationLabel = {
  label: string
  tone: 'neutral' | 'info' | 'success' | 'warning'
  description: string
  canShowClinicalFields: boolean
  pharmacistReviewed: boolean
}

export function getMedicinePublicationLabel(input: {
  aiStatus?: MedicineAiStatus | null
  informationReviewedAt?: string | null
}): MedicinePublicationLabel {
  if (input.informationReviewedAt) {
    return {
      label: 'Pharmacist reviewed',
      tone: 'success',
      description: 'A qualified, authorised reviewer has approved this medicine information.',
      canShowClinicalFields: true,
      pharmacistReviewed: true,
    }
  }

  switch (input.aiStatus) {
    case 'published':
      return {
        label: 'AI-generated · Evidence checked',
        tone: 'info',
        description: 'Automated checks found supporting source extracts. This is not pharmacist approval.',
        canShowClinicalFields: true,
        pharmacistReviewed: false,
      }
    case 'partial':
      return {
        label: 'AI-generated · Partial',
        tone: 'warning',
        description: 'Only eligible fields may be shown. Unsupported clinical information remains withheld.',
        canShowClinicalFields: false,
        pharmacistReviewed: false,
      }
    case 'quarantined':
      return {
        label: 'AI-generated · Quarantined',
        tone: 'warning',
        description: 'The record needs further source or identity checks. Clinical information is withheld.',
        canShowClinicalFields: false,
        pharmacistReviewed: false,
      }
    case 'queued':
      return {
        label: 'AI processing queued',
        tone: 'neutral',
        description: 'This catalogue record is waiting for evidence-gated processing.',
        canShowClinicalFields: false,
        pharmacistReviewed: false,
      }
    case 'failed':
      return {
        label: 'AI processing failed',
        tone: 'warning',
        description: 'No AI-generated clinical information is available for this record.',
        canShowClinicalFields: false,
        pharmacistReviewed: false,
      }
    default:
      return {
        label: 'Not yet reviewed',
        tone: 'neutral',
        description: 'No pharmacist-reviewed or evidence-checked AI information is available.',
        canShowClinicalFields: false,
        pharmacistReviewed: false,
      }
  }
}
