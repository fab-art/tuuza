import test from 'node:test'
import assert from 'node:assert/strict'
import { buildExportRows, expiryStatus, parseExpiryDate, parseStockCatalogue, productStock } from './inventory.ts'

const products = [
  { id: 'A1', name: 'Paracetamol', counted: true },
  { id: 'A2', name: 'Amoxicillin', counted: false },
]
const batches = [
  { id: 1, productId: 'A1', batchNo: 'B01', quantity: 10, expiryDate: '2027-04-01', unitCost: 50, unitSellingPrice: 80, updatedAt: '2026-12-29' },
]

test('sums quantities across batches', () => {
  assert.equal(productStock('A1', [...batches, { ...batches[0], id: 2, quantity: 5 }]), 15)
})

test('exports products with no batches rather than dropping them', () => {
  const rows = buildExportRows(products, batches)
  assert.equal(rows.length, 2)
  assert.equal(rows[1]['Count Status'], 'Not counted')
})

test('exports one row per batch', () => {
  assert.equal(buildExportRows(products, [...batches, { ...batches[0], id: 2, batchNo: 'B02' }]).length, 3)
})

test('classifies expired and near-expiry batches by calendar day', () => {
  const today = new Date('2026-12-29T12:00:00')
  assert.equal(expiryStatus('2026-12-01', today), 'expired')
  assert.equal(expiryStatus('2027-02-01', today), 'soon')
  assert.equal(expiryStatus('2027-04-01', today), 'ok')
})

test('rejects impossible calendar dates', () => {
  assert.equal(parseExpiryDate('20270231'), '')
  assert.equal(expiryStatus('2027-02-31', new Date('2026-12-29T12:00:00')), 'unknown')
})

test('parses workbook YYYYMMDD dates whether stored as text or a number', () => {
  assert.equal(parseExpiryDate('20270401'), '2027-04-01')
  assert.equal(parseExpiryDate(20270401), '2027-04-01')
})

test('parses Excel serial dates', () => {
  assert.equal(parseExpiryDate(46023), '2026-01-01')
})

test('imports item code and product name from the supplied workbook columns', () => {
  const parsed = parseStockCatalogue([
    ['', '', 'ITEM NAME', 'QTY', 'BATCHNO', 'EXPIRY DATE (YYYYMMDD)', 'UNIT COST PRICE', 'UNIT SELLING PRICE'],
    [1, 'RW2NTU0000001', 'DEPAKINE 300mg tablet', 12, 'B-01', 20270401, 50, 80],
    [2, 'RW2NTU0000002', 'DEPAKINE 500mg tablet', '', '', '', '', ''],
  ])
  assert.equal(parsed.products.length, 2)
  assert.deepEqual(parsed.products[0], { id: 'RW2NTU0000001', name: 'DEPAKINE 300mg tablet', counted: false })
  assert.equal(parsed.batches.length, 1)
  assert.deepEqual(
    { productId: parsed.batches[0].productId, quantity: parsed.batches[0].quantity, expiryDate: parsed.batches[0].expiryDate },
    { productId: 'RW2NTU0000001', quantity: 12, expiryDate: '2027-04-01' },
  )
})

test('does not turn an empty quantity into zero for a batch row', () => {
  const parsed = parseStockCatalogue([
    ['', '', 'ITEM NAME', 'QTY', 'BATCHNO', 'EXPIRY DATE (YYYYMMDD)', 'UNIT COST PRICE', 'UNIT SELLING PRICE'],
    [1, 'A1', 'Paracetamol', '', 'B-01', 20270401, 10, 20],
  ])
  assert.equal(parsed.batches.length, 0)
  assert.equal(parsed.skippedBatchRows, 1)
})

test('keeps products when a batch row is incomplete and reports the skipped row', () => {
  const parsed = parseStockCatalogue([
    ['', '', 'ITEM NAME', 'QTY', 'BATCHNO', 'EXPIRY DATE (YYYYMMDD)', 'UNIT COST PRICE', 'UNIT SELLING PRICE'],
    [1, 'A1', 'Paracetamol', 0, 'B-01', 20270231, '', 20],
  ])
  assert.equal(parsed.products.length, 1)
  assert.equal(parsed.batches.length, 0)
  assert.equal(parsed.skippedBatchRows, 1)
})

test('requires the ITEM NAME header and at least one named product', () => {
  assert.throws(() => parseStockCatalogue([['Name', 'Quantity']]), /ITEM NAME/)
  assert.throws(() => parseStockCatalogue([['', '', 'ITEM NAME'], [1, '', '']]), /No product names/)
})
