export type SupplierOfferCandidate = {
  id: string
  unitPrice: number
  currency: string
  availableQuantity: number
  minimumOrderQuantity: number
  availabilityStatus: string
  expiresOn?: string | null
  wholesaler: { id: string; name: string }
}

export type SupplierSelection = {
  offer: SupplierOfferCandidate
  quantity: number
  lineTotal: number
}

export function selectBestSingleSupplier(
  candidates: SupplierOfferCandidate[],
  requestedQuantity: number,
  today = new Date().toISOString().slice(0, 10),
): SupplierSelection | null {
  if (!Number.isInteger(requestedQuantity) || requestedQuantity <= 0) return null

  const eligible = candidates.filter(candidate =>
    candidate.availabilityStatus === 'available' || candidate.availabilityStatus === 'limited'
  ).filter(candidate =>
    Number.isFinite(candidate.unitPrice) &&
    candidate.unitPrice >= 0 &&
    Number.isInteger(candidate.availableQuantity) &&
    Number.isInteger(candidate.minimumOrderQuantity) &&
    candidate.minimumOrderQuantity > 0 &&
    candidate.availableQuantity >= requestedQuantity &&
    candidate.minimumOrderQuantity <= requestedQuantity &&
    (!candidate.expiresOn || candidate.expiresOn >= today)
  )

  if (!eligible.length) return null

  // Do not compare unlike currencies. Prefer RWF when available; otherwise use the
  // first available currency and compare only suppliers quoting in that currency.
  const currency = eligible.some(candidate => candidate.currency === 'RWF')
    ? 'RWF'
    : eligible[0].currency
  const offer = eligible
    .filter(candidate => candidate.currency === currency)
    .sort((a, b) => a.unitPrice - b.unitPrice || a.availableQuantity - b.availableQuantity)[0]

  return { offer, quantity: requestedQuantity, lineTotal: offer.unitPrice * requestedQuantity }
}

export function medicineBrowseCategory(medicine: {
  medlineplusCategory?: string | null
  medlineplus_category?: string | null
  medlineplus_category_status?: string | null
  therapeuticClass?: string | null
  therapeutic_class?: string | null
  pharmacologicalClass?: string | null
  pharmacological_class?: string | null
}): string {
  const verifiedMedlinePlusCategory = medicine.medlineplus_category_status === 'ai_classified' ? medicine.medlineplus_category : null
  return medicine.medlineplusCategory?.trim()
    || verifiedMedlinePlusCategory?.trim()
    || medicine.therapeuticClass?.trim()
    || medicine.therapeutic_class?.trim()
    || medicine.pharmacologicalClass?.trim()
    || medicine.pharmacological_class?.trim()
    || 'Category mapping pending'
}
