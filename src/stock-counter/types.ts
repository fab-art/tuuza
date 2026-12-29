export interface Product { id: string; name: string; counted: boolean; countedAt?: string; note?: string }
export interface Batch { id?: number; productId: string; batchNo: string; quantity: number; expiryDate: string; unitCost: number | null; unitSellingPrice: number; updatedAt: string }
export type StockFilter = 'all' | 'counted' | 'uncounted' | 'expiring' | 'expired'
