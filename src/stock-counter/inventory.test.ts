import { describe, expect, it } from 'vitest'
import { buildExportRows, expiryStatus, productStock } from './inventory'
import type { Batch, Product } from './types'

const products: Product[] = [{ id: 'A1', name: 'Paracetamol', counted: true }, { id: 'A2', name: 'Amoxicillin', counted: false }]
const batches: Batch[] = [{ id: 1, productId: 'A1', batchNo: 'B01', quantity: 10, expiryDate: '2027-04-01', unitCost: 50, unitSellingPrice: 80, updatedAt: '2026-12-29' }]
describe('stock inventory calculations', () => {
  it('sums quantities across batches', () => expect(productStock('A1', [...batches, { ...batches[0], id: 2, quantity: 5 }])).toBe(15))
  it('exports products with no batches rather than dropping them', () => { const rows = buildExportRows(products, batches); expect(rows).toHaveLength(2); expect(rows[1]['Count Status']).toBe('Not counted') })
  it('exports one row per batch', () => expect(buildExportRows(products, [...batches, { ...batches[0], id: 2, batchNo: 'B02' }])).toHaveLength(3))
  it('classifies expired and near-expiry batches', () => { const today = new Date('2026-12-29T12:00:00'); expect(expiryStatus('2026-12-01', today)).toBe('expired'); expect(expiryStatus('2027-02-01', today)).toBe('soon') })
})
