import { describe, expect, it } from 'vitest'
import { medicineBrowseCategory, selectBestSingleSupplier } from '../wholesale-selection'

const offer = (id: string, unitPrice: number, overrides: Record<string, unknown> = {}) => ({
  id, unitPrice, currency: 'RWF', availableQuantity: 100, minimumOrderQuantity: 1,
  availabilityStatus: 'available', wholesaler: { id: 'w-' + id, name: 'Supplier ' + id },
  ...overrides,
})

describe('selectBestSingleSupplier', () => {
  it('selects the lowest priced supplier able to fulfil the entire requested quantity', () => {
    const result = selectBestSingleSupplier([offer('a', 120), offer('b', 95)], 20, '2026-12-02')
    expect(result?.offer.id).toBe('b')
    expect(result?.lineTotal).toBe(1900)
  })

  it('does not select a cheaper supplier that cannot fulfil the full quantity', () => {
    const result = selectBestSingleSupplier([offer('a', 50, { availableQuantity: 10 }), offer('b', 90)], 20, '2026-12-02')
    expect(result?.offer.id).toBe('b')
  })

  it('does not compare different currencies and prefers RWF when eligible', () => {
    const result = selectBestSingleSupplier([
      offer('usd', 0.01, { currency: 'USD' }),
      offer('rwf', 200, { currency: 'RWF' }),
    ], 2, '2026-12-02')
    expect(result?.offer.id).toBe('rwf')
  })

  it('rejects expired, unavailable, below-MOQ and invalid quantities', () => {
    expect(selectBestSingleSupplier([offer('expired', 1, { expiresOn: '2026-12-01' })], 2, '2026-12-02')).toBeNull()
    expect(selectBestSingleSupplier([offer('out', 1, { availabilityStatus: 'out_of_stock' })], 2, '2026-12-02')).toBeNull()
    expect(selectBestSingleSupplier([offer('moq', 1, { minimumOrderQuantity: 3 })], 2, '2026-12-02')).toBeNull()
    expect(selectBestSingleSupplier([offer('ok', 1)], 0, '2026-12-02')).toBeNull()
  })
})

describe('medicineBrowseCategory', () => {
  it('prefers MedlinePlus mapping then therapeutic then pharmacological category', () => {
    expect(medicineBrowseCategory({ medlineplusCategory: 'Antibiotics', therapeuticClass: 'Anti-infective' })).toBe('Antibiotics')
    expect(medicineBrowseCategory({ therapeuticClass: 'Cardiovascular' })).toBe('Cardiovascular')
    expect(medicineBrowseCategory({ pharmacologicalClass: 'Beta blocker' })).toBe('Beta blocker')
    expect(medicineBrowseCategory({ medlineplus_category: 'Antibiotics' })).toBe('Category mapping pending')
    expect(medicineBrowseCategory({ medlineplus_category: 'Antibiotics', medlineplus_category_status: 'ai_classified' })).toBe('Antibiotics')
    expect(medicineBrowseCategory({ therapeutic_class: 'Cardiovascular' })).toBe('Cardiovascular')
    expect(medicineBrowseCategory({ pharmacological_class: 'Beta blocker' })).toBe('Beta blocker')
    expect(medicineBrowseCategory({})).toBe('Category mapping pending')
  })
})
