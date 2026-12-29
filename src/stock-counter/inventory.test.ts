import { describe, expect, it } from 'vitest'
import { buildExportRows, expiryStatus, parseExpiryDate, parseStockCatalogue, productStock } from './inventory'
import type { Batch, Product } from './types'

const products: Product[] = [{ id: 'A1', name: 'Paracetamol', counted: true }, { id: 'A2', name: 'Amoxicillin', counted: false }]
const batches: Batch[] = [{ id: 1, productId: 'A1', batchNo: 'B01', quantity: 10, expiryDate: '2027-04-01', unitCost: 50, unitSellingPrice: 80, updatedAt: '2026-12-29' }]

describe('stock inventory calculations', () => {
  it('sums quantities across batches', () => {
    expect(productStock('A1', [...batches, { ...batches[0], id: 2, quantity: 5 }])).toBe(15)
  })

  it('exports products with no batches rather than dropping them', () => {
    const rows = buildExportRows(products, batches)
    expect(rows).toHaveLength(2)
    expect(rows[1]['Count Status']).toBe('Not counted')
  })

  it('exports one row per batch', () => {
    expect(buildExportRows(products, [...batches, { ...batches[0], id: 2, batchNo: 'B02' }])).toHaveLength(3)
  })

  it('classifies expired and near-expiry batches by calendar day', () => {
    const today = new Date('2026-12-29T12:00:00')
    expect(expiryStatus('2026-12-01', today)).toBe('expired')
    expect(expiryStatus('2027-02-01', today)).toBe('soon')
    expect(expiryStatus('2027-04-01', today)).toBe('ok')
  })

  it('rejects impossible calendar dates', () => {
    expect(parseExpiryDate('20270231')).toBe('')
    expect(expiryStatus('2027-02-31', new Date('2026-12-29T12:00:00'))).toBe('unknown')
  })

  it('parses the workbook YYYYMMDD date format whether stored as text or a number', () => {
    expect(parseExpiryDate('20270401')).toBe('2027-04-01')
    expect(parseExpiryDate(20270401)).toBe('2027-04-01')
  })

  it('parses Excel serial dates', () => {
    expect(parseExpiryDate(46023)).toBe('2026-01-01')
  })

  it('imports item code and product name from the supplied workbook columns', () => {
    const parsed = parseStockCatalogue([
      ['', '', 'ITEM NAME', 'QTY', 'BATCHNO', 'EXPIRY DATE (YYYYMMDD)', 'UNIT COST PRICE', 'UNIT SELLING PRICE'],
      [1, 'RW2NTU0000001', 'DEPAKINE 300mg tablet', 12, 'B-01', 20270401, 50, 80],
      [2, 'RW2NTU0000002', 'DEPAKINE 500mg tablet', '', '', '', '', ''],
    ])
    expect(parsed.products).toHaveLength(2)
    expect(parsed.products[0]).toMatchObject({ id: 'RW2NTU0000001', name: 'DEPAKINE 300mg tablet' })
    expect(parsed.batches).toHaveLength(1)
    expect(parsed.batches[0]).toMatchObject({ productId: 'RW2NTU0000001', quantity: 12, expiryDate: '2027-04-01' })
  })

  it('does not turn an empty quantity into zero for a batch row', () => {
    const parsed = parseStockCatalogue([
      ['', '', 'ITEM NAME', 'QTY', 'BATCHNO', 'EXPIRY DATE (YYYYMMDD)', 'UNIT COST PRICE', 'UNIT SELLING PRICE'],
      [1, 'A1', 'Paracetamol', '', 'B-01', 20270401, 10, 20],
    ])
    expect(parsed.batches).toHaveLength(0)
    expect(parsed.skippedBatchRows).toBe(1)
  })

  it('keeps products when a batch row is incomplete and reports the skipped row', () => {
    const parsed = parseStockCatalogue([
      ['', '', 'ITEM NAME', 'QTY', 'BATCHNO', 'EXPIRY DATE (YYYYMMDD)', 'UNIT COST PRICE', 'UNIT SELLING PRICE'],
      [1, 'A1', 'Paracetamol', 0, 'B-01', 20270231, '', 20],
    ])
    expect(parsed.products).toHaveLength(1)
    expect(parsed.batches).toHaveLength(0)
    expect(parsed.skippedBatchRows).toBe(1)
  })

  it('requires the ITEM NAME header and at least one named product', () => {
    expect(() => parseStockCatalogue([['Name', 'Quantity']])).toThrow('ITEM NAME')
    expect(() => parseStockCatalogue([['', '', 'ITEM NAME'], [1, '', '']])).toThrow('No product names')
  })
})
