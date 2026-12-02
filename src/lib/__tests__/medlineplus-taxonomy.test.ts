import { describe, expect, it } from 'vitest'
import { classificationStatusLabel, isPublishedMedlinePlusClassification, normalizeMedicineName } from '../medlineplus-taxonomy'

describe('MedlinePlus library classification safeguards', () => {
  it('normalizes generic ingredient names without punctuation or case differences', () => {
    expect(normalizeMedicineName('Amoxicillin (as trihydrate)')).toBe('amoxicillintrihydrate')
    expect(normalizeMedicineName('APIXABAN')).toBe('apixaban')
  })

  it('does not present a category as classified unless the evidence status is published', () => {
    expect(isPublishedMedlinePlusClassification({ medlineplus_category: 'Antibiotics', medlineplus_category_status: 'ai_classified' })).toBe(true)
    expect(isPublishedMedlinePlusClassification({ medlineplus_category: 'Antibiotics', medlineplus_category_status: 'needs_review' })).toBe(false)
    expect(isPublishedMedlinePlusClassification({ medlineplus_category: 'Antibiotics', medlineplus_category_status: 'unclassified' })).toBe(false)
  })

  it('labels pending and review states distinctly', () => {
    expect(classificationStatusLabel('needs_review')).toBe('Needs review')
    expect(classificationStatusLabel('unclassified')).toBe('Not yet classified')
  })
})
