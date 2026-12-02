import { describe, expect, it } from 'vitest'
import {
  groupCartBySupplierAndCurrency,
  validateCartLine,
  type CartOfferLine,
} from './procurement-cart'

const line = (overrides: Partial<CartOfferLine> = {}): CartOfferLine => ({
  offerId: 'offer-1',
  supplierId: 'supplier-a',
  currency: 'RWF',
  quantity: 5,
  unitPrice: 1200,
  minimumOrderQuantity: 2,
  availableQuantity: 20,
  ...overrides,
})

describe('validateCartLine', () => {
  it('accepts a whole-number quantity within supplier minimum and available stock', () => {
    expect(validateCartLine(line())).toBeNull()
  })

  it('rejects zero, negative and fractional quantities', () => {
    expect(validateCartLine(line({ quantity: 0 }))).toMatch(/positive whole number/)
    expect(validateCartLine(line({ quantity: -1 }))).toMatch(/positive whole number/)
    expect(validateCartLine(line({ quantity: 1.5 }))).toMatch(/positive whole number/)
  })

  it('enforces the supplier minimum order quantity', () => {
    expect(validateCartLine(line({ quantity: 1 }))).toMatch(/minimum order quantity/)
  })

  it('prevents ordering more than currently available stock', () => {
    expect(validateCartLine(line({ quantity: 21 }))).toMatch(/available stock/)
  })

  it('rejects expired supplier stock', () => {
    expect(validateCartLine(line({ expiresOn: '2026-11-30' }), '2026-12-01')).toMatch(/expired/)
  })

  it('accepts stock that expires today or later', () => {
    expect(validateCartLine(line({ expiresOn: '2026-12-01' }), '2026-12-01')).toBeNull()
  })
})

describe('groupCartBySupplierAndCurrency', () => {
  it('groups multiple medicine lines for the same supplier into one order', () => {
    const groups = groupCartBySupplierAndCurrency([
      line({ offerId: 'a', quantity: 2, unitPrice: 100 }),
      line({ offerId: 'b', quantity: 3, unitPrice: 200 }),
    ])

    expect(groups).toHaveLength(1)
    expect(groups[0].items.map(item => item.offerId)).toEqual(['a', 'b'])
    expect(groups[0].subtotal).toBe(800)
  })

  it('splits orders by supplier', () => {
    const groups = groupCartBySupplierAndCurrency([
      line({ supplierId: 'supplier-a' }),
      line({ offerId: 'b', supplierId: 'supplier-b' }),
    ])

    expect(groups).toHaveLength(2)
  })

  it('splits one supplier into separate orders when currencies differ', () => {
    const groups = groupCartBySupplierAndCurrency([
      line({ currency: 'RWF' }),
      line({ offerId: 'usd-offer', currency: 'USD' }),
    ])

    expect(groups).toHaveLength(2)
    expect(groups.map(group => group.currency).sort()).toEqual(['RWF', 'USD'])
  })
})
