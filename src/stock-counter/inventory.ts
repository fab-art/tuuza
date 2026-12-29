import type { Batch, Product } from './types'

export function productStock(productId: string, batches: Batch[]) {
  return batches.filter(batch => batch.productId === productId).reduce((sum, batch) => sum + batch.quantity, 0)
}
export function expiryStatus(date: string, today = new Date()): 'expired' | 'soon' | 'ok' | 'unknown' {
  if (!date) return 'unknown'
  const expiry = new Date(`${date}T00:00:00`)
  if (Number.isNaN(expiry.getTime())) return 'unknown'
  const now = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const days = Math.ceil((expiry.getTime() - now.getTime()) / 86400000)
  return days < 0 ? 'expired' : days <= 90 ? 'soon' : 'ok'
}
export function buildExportRows(products: Product[], batches: Batch[]) {
  return products.flatMap(product => {
    const own = batches.filter(batch => batch.productId === product.id)
    if (!own.length) return [{ 'Product Code': product.id, 'Product Name': product.name, 'Count Status': product.counted ? 'Counted - no batch recorded' : 'Not counted', 'Batch Number': '', Quantity: '', 'Expiry Date': '', 'Unit Cost Price': '', 'Unit Selling Price': '', 'Counted At': product.countedAt ?? '' }]
    return own.map(batch => ({ 'Product Code': product.id, 'Product Name': product.name, 'Count Status': product.counted ? 'Counted' : 'Not counted', 'Batch Number': batch.batchNo, Quantity: batch.quantity, 'Expiry Date': batch.expiryDate, 'Unit Cost Price': batch.unitCost ?? '', 'Unit Selling Price': batch.unitSellingPrice, 'Counted At': product.countedAt ?? '' }))
  })
}
