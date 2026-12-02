export type CartOfferLine = {
  offerId: string
  supplierId: string
  currency: string
  quantity: number
  unitPrice: number
  minimumOrderQuantity: number
  availableQuantity: number
  expiresOn?: string | null
}

export type SupplierOrderGroup = {
  key: string
  supplierId: string
  currency: string
  items: CartOfferLine[]
  subtotal: number
}

export function validateCartLine(line: CartOfferLine, today = new Date().toISOString().slice(0, 10)): string | null {
  if (!Number.isInteger(line.quantity) || line.quantity <= 0) {
    return 'Quantity must be a positive whole number.'
  }
  if (line.quantity < line.minimumOrderQuantity) {
    return 'Quantity is below the supplier minimum order quantity.'
  }
  if (line.quantity > line.availableQuantity) {
    return 'Quantity exceeds the supplier available stock.'
  }
  if (line.expiresOn && line.expiresOn < today) {
    return 'This supplier offer has expired and cannot be ordered.'
  }
  if (!Number.isFinite(line.unitPrice) || line.unitPrice < 0) {
    return 'Supplier price is invalid.'
  }
  return null
}

export function groupCartBySupplierAndCurrency(lines: CartOfferLine[]): SupplierOrderGroup[] {
  const groups = new Map<string, SupplierOrderGroup>()

  for (const line of lines) {
    const key = `${line.supplierId}::${line.currency}`
    const group = groups.get(key) ?? {
      key,
      supplierId: line.supplierId,
      currency: line.currency,
      items: [],
      subtotal: 0,
    }
    group.items.push(line)
    group.subtotal += line.unitPrice * line.quantity
    groups.set(key, group)
  }

  return [...groups.values()]
}
