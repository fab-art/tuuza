import type { Batch, Product } from './types'

export interface ParsedStockCatalogue {
  products: Product[]
  batches: Array<Omit<Batch, 'id'>>
  skippedBatchRows: number
}

function formatDate(year: number, month: number, day: number): string {
  const date = new Date(Date.UTC(year, month - 1, day))
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return ''
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export function parseExpiryDate(value: unknown): string {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return ''
    return formatDate(value.getFullYear(), value.getMonth() + 1, value.getDate())
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    const digits = String(value)
    if (/^[0-9]{8}$/.test(digits)) {
      return formatDate(Number(digits.slice(0, 4)), Number(digits.slice(4, 6)), Number(digits.slice(6, 8)))
    }
    const serialDay = Math.floor(value)
    if (serialDay < 1 || serialDay > 2958465) return ''
    const date = new Date(Date.UTC(1899, 11, 30) + serialDay * 86400000)
    return date.toISOString().slice(0, 10)
  }

  const raw = String(value ?? '').trim()
  if (!raw) return ''
  if (/^[0-9]{8}$/.test(raw)) {
    return formatDate(Number(raw.slice(0, 4)), Number(raw.slice(4, 6)), Number(raw.slice(6, 8)))
  }
  const iso = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(raw)
  if (iso) return formatDate(Number(iso[1]), Number(iso[2]), Number(iso[3]))
  const parsed = new Date(raw)
  return Number.isNaN(parsed.getTime())
    ? ''
    : formatDate(parsed.getFullYear(), parsed.getMonth() + 1, parsed.getDate())
}

export function parseStockCatalogue(rows: unknown[][]): ParsedStockCatalogue {
  const headerIndex = rows.findIndex(row => row.some(cell => String(cell ?? '').trim().toUpperCase() === 'ITEM NAME'))
  if (headerIndex < 0) throw new Error('Could not find the ITEM NAME header in this workbook.')

  const productsById = new Map<string, Product>()
  const batches: Array<Omit<Batch, 'id'>> = []
  let skippedBatchRows = 0

  for (const [index, row] of rows.slice(headerIndex + 1).entries()) {
    const name = String(row[2] ?? '').trim()
    if (!name) continue

    const id = String(row[1] ?? '').trim() || `STK-${String(index + 1).padStart(4, '0')}`
    if (!productsById.has(id)) productsById.set(id, { id, name, counted: false })

    const batchNo = String(row[4] ?? '').trim()
    if (!batchNo) continue

    const rawQuantity = row[3]
    const quantity = rawQuantity === '' || rawQuantity == null ? Number.NaN : Number(rawQuantity)
    const expiryDate = parseExpiryDate(row[5])
    const rawCost = row[6]
    const cost = rawCost === '' || rawCost == null ? null : Number(rawCost)
    const rawSelling = row[7]
    const selling = rawSelling === '' || rawSelling == null ? Number.NaN : Number(rawSelling)

    if (!Number.isInteger(quantity) || quantity < 0 || !expiryDate || !Number.isFinite(selling) || selling < 0 ||
      (cost !== null && (!Number.isFinite(cost) || cost < 0))) {
      skippedBatchRows += 1
      continue
    }

    batches.push({
      productId: id,
      batchNo,
      quantity,
      expiryDate,
      unitCost: cost,
      unitSellingPrice: selling,
      updatedAt: new Date().toISOString(),
    })
  }

  if (!productsById.size) throw new Error('No product names were found. Check that ITEM NAME is in column C.')
  return { products: [...productsById.values()], batches, skippedBatchRows }
}

export function productStock(productId: string, batches: Batch[]): number {
  return batches.filter(batch => batch.productId === productId).reduce((sum, batch) => sum + batch.quantity, 0)
}

export function expiryStatus(date: string, today = new Date()): 'expired' | 'soon' | 'ok' | 'unknown' {
  const match = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(date)
  if (!match) return 'unknown'
  const year = Number(match[1]), month = Number(match[2]), day = Number(match[3])
  if (!formatDate(year, month, day)) return 'unknown'
  const expiry = Date.UTC(year, month - 1, day)
  const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  const days = Math.round((expiry - now) / 86400000)
  return days < 0 ? 'expired' : days <= 90 ? 'soon' : 'ok'
}

export function buildExportRows(products: Product[], batches: Batch[]): Record<string, string | number>[] {
  const rows: Record<string, string | number>[] = []
  for (const product of products) {
    const own = batches.filter(batch => batch.productId === product.id)
    if (!own.length) {
      rows.push({ 'Product Code': product.id, 'Product Name': product.name, 'Count Status': product.counted ? 'Counted - no batch recorded' : 'Not counted', 'Batch Number': '', Quantity: '', 'Expiry Date': '', 'Unit Cost Price': '', 'Unit Selling Price': '', 'Counted At': product.countedAt ?? '' })
      continue
    }
    for (const batch of own) {
      rows.push({ 'Product Code': product.id, 'Product Name': product.name, 'Count Status': product.counted ? 'Counted' : 'Not counted', 'Batch Number': batch.batchNo, Quantity: batch.quantity, 'Expiry Date': batch.expiryDate, 'Unit Cost Price': batch.unitCost ?? '', 'Unit Selling Price': batch.unitSellingPrice, 'Counted At': product.countedAt ?? '' })
    }
  }
  return rows
}
