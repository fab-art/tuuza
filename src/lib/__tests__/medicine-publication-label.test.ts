import { describe, expect, it } from 'vitest'
import { getMedicinePublicationLabel } from '../medicine-publication-label'

describe('medicine publication labels', () => {
  it('gives pharmacist review precedence over AI publication status', () => {
    const result = getMedicinePublicationLabel({ aiStatus: 'published', informationReviewedAt: '2026-12-02T10:00:00Z' })
    expect(result.label).toBe('Pharmacist reviewed')
    expect(result.pharmacistReviewed).toBe(true)
  })

  it('labels evidence-checked AI publication without implying pharmacist approval', () => {
    const result = getMedicinePublicationLabel({ aiStatus: 'published' })
    expect(result.label).toBe('AI-generated · Evidence checked')
    expect(result.canShowClinicalFields).toBe(true)
    expect(result.pharmacistReviewed).toBe(false)
  })

  it.each(['partial', 'quarantined', 'queued', 'failed', 'not_processed'])('withholds clinical fields for %s records', aiStatus => {
    const result = getMedicinePublicationLabel({ aiStatus })
    expect(result.canShowClinicalFields).toBe(false)
    expect(result.pharmacistReviewed).toBe(false)
  })
})
