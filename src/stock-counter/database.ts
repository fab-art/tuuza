import Dexie, { type Table } from 'dexie'
import type { Product, Batch } from './types'

class StockDatabase extends Dexie {
  products!: Table<Product, string>
  batches!: Table<Batch, number>
  constructor() {
    super('tuuza-pharmacy-stock-counter')
    this.version(1).stores({ products: '&id,name,counted', batches: '++id,productId,batchNo,expiryDate' })
  }
}
export const db = new StockDatabase()

export async function initialiseCatalog() {
  await db.open()
}
