import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import * as XLSX from 'xlsx'
import { Activity, AlertTriangle, Archive, Check, CheckCircle2, ChevronRight, CloudOff, FileSpreadsheet, Package, Plus, Search, ShieldCheck, Upload, X } from 'lucide-react'
import { db, initialiseCatalog } from './database'
import { buildExportRows, expiryStatus, productStock } from './inventory'
import type { Batch, Product, StockFilter } from './types'
import './stock-counter.css'

const blank = { batchNo: '', quantity: '', expiryDate: '', unitCost: '', unitSellingPrice: '' }
type BatchForm = typeof blank
const money = (value: number | null) => value == null ? '—' : new Intl.NumberFormat('en-RW', { maximumFractionDigits: 2 }).format(value)

export default function StockCounter() {
  const [products, setProducts] = useState<Product[]>([])
  const [batches, setBatches] = useState<Batch[]>([])
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<StockFilter>('all')
  const [selected, setSelected] = useState<string | null>(null)
  const [form, setForm] = useState<BatchForm>(blank)
  const [editing, setEditing] = useState<number | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [notice, setNotice] = useState('')
  const [page, setPage] = useState(1)
  const fileRef = useRef<HTMLInputElement>(null)
  const catalogueRef = useRef<HTMLInputElement>(null)

  async function refresh() {
    const [p, b] = await Promise.all([db.products.toArray(), db.batches.toArray()])
    setProducts(p); setBatches(b)
  }
  useEffect(() => {
    let active = true
    ;(async () => {
      await initialiseCatalog()
      const [p, b] = await Promise.all([db.products.toArray(), db.batches.toArray()])
      if (active) { setProducts(p); setBatches(b); setReady(true) }
    })().catch(e => { if (active) { setError(e instanceof Error ? e.message : String(e)); setReady(true) } })
    return () => { active = false }
  }, [])

  const counts = useMemo(() => {
    const counted = products.filter(p => p.counted).length
    const expiring = batches.filter(b => expiryStatus(b.expiryDate) === 'soon').length
    const expired = batches.filter(b => expiryStatus(b.expiryDate) === 'expired').length
    return { total: products.length, counted, remaining: products.length - counted, expiring, expired, units: batches.reduce((n, b) => n + b.quantity, 0) }
  }, [products, batches])
  const selectedProduct = products.find(p => p.id === selected) ?? null
  const selectedBatches = batches.filter(b => b.productId === selected).sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))
  const filtered = useMemo(() => products.filter(p => {
    const matches = !query || p.name.toLowerCase().includes(query.toLowerCase()) || p.id.toLowerCase().includes(query.toLowerCase())
    const own = batches.filter(b => b.productId === p.id)
    const expired = own.some(b => expiryStatus(b.expiryDate) === 'expired')
    const soon = own.some(b => expiryStatus(b.expiryDate) === 'soon')
    return matches && (filter === 'all' || (filter === 'counted' && p.counted) || (filter === 'uncounted' && !p.counted) || (filter === 'expired' && expired) || (filter === 'expiring' && soon))
  }), [products, batches, query, filter])
  const visible = filtered.slice(0, page * 60)

  function openAdd(productId: string) { setSelected(productId); setEditing(null); setForm(blank); setShowForm(true) }
  function openEdit(batch: Batch) {
    setSelected(batch.productId); setEditing(batch.id ?? null)
    setForm({ batchNo: batch.batchNo, quantity: String(batch.quantity), expiryDate: batch.expiryDate, unitCost: batch.unitCost == null ? '' : String(batch.unitCost), unitSellingPrice: String(batch.unitSellingPrice) })
    setShowForm(true)
  }
  async function saveBatch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedProduct) return
    const quantity = Number(form.quantity), selling = Number(form.unitSellingPrice)
    if (!form.batchNo.trim() || !Number.isInteger(quantity) || quantity < 0 || !form.expiryDate || !Number.isFinite(selling) || selling < 0) { setNotice('Enter a batch number, whole-number quantity, expiry date and valid selling price.'); return }
    const cost = form.unitCost === '' ? null : Number(form.unitCost)
    if (cost !== null && (!Number.isFinite(cost) || cost < 0)) { setNotice('Enter a valid unit cost price.'); return }
    const record: Batch = { productId: selectedProduct.id, batchNo: form.batchNo.trim(), quantity, expiryDate: form.expiryDate, unitCost: cost, unitSellingPrice: selling, updatedAt: new Date().toISOString() }
    if (editing !== null) await db.batches.update(editing, record); else await db.batches.add(record)
    await db.products.update(selectedProduct.id, { counted: true, countedAt: new Date().toISOString(), note: '' })
    await refresh(); setShowForm(false); setNotice(editing !== null ? 'Batch updated.' : 'Batch saved.')
  }
  async function markCounted(product: Product, noStock = false) {
    await db.products.update(product.id, { counted: true, countedAt: new Date().toISOString(), note: noStock ? 'Counted - no stock' : '' })
    await refresh(); setNotice(noStock ? 'Product marked as counted with no stock.' : 'Product count marked complete.')
  }
  async function deleteBatch(id: number) {
    if (!window.confirm('Delete this batch record?')) return
    await db.batches.delete(id); await refresh(); setNotice('Batch deleted.')
  }
  function exportExcel() {
    const workbook = XLSX.utils.book_new()
    const sheet = XLSX.utils.json_to_sheet(buildExportRows(products, batches))
    sheet['!cols'] = [{ wch: 18 }, { wch: 42 }, { wch: 24 }, { wch: 18 }, { wch: 12 }, { wch: 16 }, { wch: 18 }, { wch: 20 }, { wch: 22 }]
    XLSX.utils.book_append_sheet(workbook, sheet, 'Stock Count')
    const summary = XLSX.utils.aoa_to_sheet([['TUUZA PHARMACY - STOCK COUNT'], ['Exported', new Date().toLocaleString()], ['Products in catalogue', counts.total], ['Products counted', counts.counted], ['Products remaining', counts.remaining], ['Batch records', batches.length], ['Total units counted', counts.units], ['Expired batches', counts.expired], ['Batches expiring within 90 days', counts.expiring]])
    XLSX.utils.book_append_sheet(workbook, summary, 'Summary')
    XLSX.writeFile(workbook, `TUUZA-Stock-Count-${new Date().toISOString().slice(0, 10)}.xlsx`)
    setNotice('Excel stock-count file exported.')
  }
  function exportBackup() {
    const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), products, batches }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob); const anchor = document.createElement('a')
    anchor.href = url; anchor.download = `tuuza-stock-backup-${new Date().toISOString().slice(0, 10)}.json`; anchor.click(); URL.revokeObjectURL(url)
    setNotice('Backup downloaded.')
  }
  async function importBackup(file: File) {
    try {
      const data = JSON.parse(await file.text())
      if (data.version !== 1 || !Array.isArray(data.products) || !Array.isArray(data.batches)) throw new Error('This backup file is not recognised.')
      if (!window.confirm('Restore this backup? Existing local stock-count data will be replaced.')) return
      await db.transaction('rw', db.products, db.batches, async () => { await db.products.clear(); await db.batches.clear(); await db.products.bulkAdd(data.products); await db.batches.bulkAdd(data.batches) })
      await refresh(); setNotice('Backup restored successfully.')
    } catch (e) { setNotice(e instanceof Error ? e.message : 'Could not restore backup.') }
  }


  async function importCatalogue(file: File) {
    try {
      const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true })
      const sheet = workbook.Sheets[workbook.SheetNames[0]]
      const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '', raw: true })
      const headerIndex = rows.findIndex(row => row.some(cell => String(cell).trim().toUpperCase() === 'ITEM NAME'))
      if (headerIndex < 0) throw new Error('Could not find the ITEM NAME header in this workbook.')
      const productsById = new Map<string, Product>()
      const batchRows: Array<Omit<Batch, 'id'>> = []
      const parseDate = (value: unknown) => {
        if (value instanceof Date && !Number.isNaN(value.getTime())) return value.toISOString().slice(0, 10)
        if (typeof value === 'number') {
          const parsed = XLSX.SSF.parse_date_code(value)
          return parsed ? `${parsed.y}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}` : ''
        }
        const raw = String(value ?? '').trim()
        if (/^\d{8}$/.test(raw)) return `${raw.slice(0, 4)}-${raw.slice(4, 6)}-${raw.slice(6, 8)}`
        const parsed = new Date(raw)
        return raw && !Number.isNaN(parsed.getTime()) ? parsed.toISOString().slice(0, 10) : ''
      }
      for (const [index, row] of rows.slice(headerIndex + 1).entries()) {
        const name = String(row[2] ?? '').trim()
        if (!name) continue
        const id = String(row[1] ?? '').trim() || `STK-${String(index + 1).padStart(4, '0')}`
        if (!productsById.has(id)) productsById.set(id, { id, name, counted: false })
        const batchNo = String(row[4] ?? '').trim()
        const quantity = Number(row[3])
        const expiryDate = parseDate(row[5])
        const selling = row[7] === '' || row[7] == null ? NaN : Number(row[7])
        const cost = row[6] === '' || row[6] == null ? null : Number(row[6])
        if (batchNo && Number.isInteger(quantity) && quantity >= 0 && expiryDate && Number.isFinite(selling) && selling >= 0 && (cost === null || (Number.isFinite(cost) && cost >= 0))) {
          batchRows.push({ productId: id, batchNo, quantity, expiryDate, unitCost: cost, unitSellingPrice: selling, updatedAt: new Date().toISOString() })
        }
      }
      if (!productsById.size) throw new Error('No product names were found. Check that ITEM NAME is in column C.')
      if (!window.confirm(`Import ${productsById.size.toLocaleString()} products and ${batchRows.length} batch rows? Existing counted products and batches will be preserved and matching batches updated.`)) return
      await db.transaction('rw', db.products, db.batches, async () => {
        const incoming = [...productsById.values()]
        const existingProducts = await db.products.bulkGet(incoming.map(product => product.id))
        const merged = incoming.map((product, index) => ({ ...product, counted: existingProducts[index]?.counted ?? false, countedAt: existingProducts[index]?.countedAt, note: existingProducts[index]?.note }))
        await db.products.bulkPut(merged)
        for (const batch of batchRows) {
          const existing = await db.batches.where('productId').equals(batch.productId).filter(item => item.batchNo === batch.batchNo).first()
          await db.batches.put({ ...batch, ...(existing?.id !== undefined ? { id: existing.id } : {}) })
        }
      })
      await refresh()
      setNotice(`Imported ${productsById.size.toLocaleString()} products and ${batchRows.length.toLocaleString()} batch rows.`)
    } catch (e) { setNotice(e instanceof Error ? e.message : 'Could not import this product list.') }
  }

  if (!ready) return <div id="tuuza-stock-counter" className="sc-loading"><div className="sc-mark">T</div><p>Opening stock count…</p></div>
  if (error) return <div id="tuuza-stock-counter" className="sc-error"><b>Could not open the stock catalogue.</b><p>{error}</p><button onClick={() => window.location.reload()}>Try again</button></div>

  return <section id="tuuza-stock-counter" aria-label="Pharmacy stock counter">
    <header className="sc-header"><div><div className="sc-eyebrow">TUUZA / INVENTORY MANAGEMENT</div><h1>Stock count</h1><p>Count products, record batches and keep expiry dates visible.</p></div><div className="sc-actions"><span className="sc-saved"><i/> Saved on this device</span><button className="sc-btn sc-secondary" onClick={() => catalogueRef.current?.click()}><Upload size={15}/> Import list</button><button className="sc-btn sc-secondary" onClick={exportBackup}><Archive size={15}/> Backup</button><button className="sc-btn sc-secondary" onClick={() => fileRef.current?.click()}><Upload size={15}/> Restore</button><button className="sc-btn sc-primary" onClick={exportExcel}><FileSpreadsheet size={15}/> Export Excel</button></div></header>
    <div className="sc-hero"><div><span><Activity size={14}/> LIVE COUNTING</span><h2>Know what’s on your shelves.</h2><p>Every product can have multiple batches, each with its own quantity, expiry date and prices.</p></div><Package size={40}/></div>
    <div className="sc-stats">
      <article><Package/><span>Total products</span><b>{counts.total.toLocaleString()}</b></article>
      <article><CheckCircle2/><span>Products counted</span><b>{counts.counted.toLocaleString()}</b></article>
      <article><Activity/><span>Remaining</span><b>{counts.remaining.toLocaleString()}</b></article>
      <article><AlertTriangle/><span>Expiry alerts</span><b>{(counts.expiring + counts.expired).toLocaleString()}</b></article>
    </div>
    <div className="sc-progress"><div><b>Stock count progress</b><strong>{counts.total ? Math.round(counts.counted / counts.total * 100) : 0}%</strong></div><p>{counts.counted.toLocaleString()} of {counts.total.toLocaleString()} products completed · {counts.units.toLocaleString()} units recorded</p><div className="sc-track"><i style={{ width: `${counts.total ? counts.counted / counts.total * 100 : 0}%` }}/></div></div>
    <div className="sc-panel"><div className="sc-panel-head"><div><h2>Product catalogue</h2><p>Search the supplied pharmacy stock list and count stock by batch.</p></div><span>{filtered.length.toLocaleString()} PRODUCTS</span></div>
      <div className="sc-toolbar"><label className="sc-search"><Search size={17}/><input value={query} onChange={e => { setQuery(e.target.value); setPage(1) }} placeholder="Search product name or item code…"/></label><div className="sc-filters">{(['all', 'uncounted', 'counted', 'expiring', 'expired'] as StockFilter[]).map(value => <button key={value} className={filter === value ? 'active' : ''} onClick={() => { setFilter(value); setPage(1) }}>{value === 'all' ? 'All products' : value === 'uncounted' ? 'Not counted' : value === 'counted' ? 'Counted' : value === 'expiring' ? 'Expiring soon' : 'Expired'}</button>)}</div></div>
      <div className="sc-table-wrap"><table><thead><tr><th>PRODUCT</th><th>ITEM CODE</th><th>STOCK QTY</th><th>BATCHES</th><th>COUNT STATUS</th><th/></tr></thead><tbody>
        {visible.map(product => { const own = batches.filter(b => b.productId === product.id); return <tr key={product.id} onClick={() => { setSelected(product.id); setShowForm(false) }}><td><b>{product.name}</b>{product.note && <small>{product.note}</small>}</td><td><code>{product.id}</code></td><td><strong>{productStock(product.id, batches).toLocaleString()}</strong></td><td>{own.length || '—'}</td><td>{product.counted ? <span className="sc-status done"><Check size={12}/> Counted</span> : <span className="sc-status">Not counted</span>}</td><td><ChevronRight size={17}/></td></tr> })}
        {!visible.length && <tr><td colSpan={6} className="sc-empty">No products match this search.</td></tr>}
      </tbody></table></div>
      {visible.length < filtered.length && <div className="sc-load"><span>Showing {visible.length} of {filtered.length.toLocaleString()} products</span><button className="sc-btn sc-secondary" onClick={() => setPage(p => p + 1)}>Load more</button></div>}
    </div>
    <footer className="sc-foot"><ShieldCheck size={15}/> Inventory data is stored in this browser on this device. Download regular backups.</footer>
    {selectedProduct && <div className="sc-overlay" onClick={() => { setSelected(null); setShowForm(false) }}><aside className="sc-drawer" onClick={e => e.stopPropagation()}>
      <div className="sc-drawer-head"><div><span className="sc-eyebrow">PRODUCT DETAILS</span><h2>{selectedProduct.name}</h2><code>{selectedProduct.id}</code></div><button className="sc-icon" onClick={() => { setSelected(null); setShowForm(false) }} aria-label="Close"><X/></button></div>
      <div className="sc-drawer-summary"><div><span>Total quantity</span><b>{productStock(selectedProduct.id, batches).toLocaleString()}</b></div><div><span>Batch records</span><b>{selectedBatches.length}</b></div></div>
      <div className="sc-batch-head"><div><h3>Batch details</h3><p>Record each batch separately.</p></div><button className="sc-btn sc-primary" onClick={() => openAdd(selectedProduct.id)}><Plus size={15}/> Add batch</button></div>
      {showForm && <form className="sc-form" onSubmit={saveBatch}><div className="sc-form-title"><b>{editing !== null ? 'Edit batch' : 'New batch entry'}</b><button type="button" className="sc-icon" onClick={() => setShowForm(false)}><X size={15}/></button></div>
        <label>Batch number<input required value={form.batchNo} onChange={e => setForm({ ...form, batchNo: e.target.value })} placeholder="Enter batch number"/></label>
        <div className="sc-form-row"><label>Quantity<input required type="number" min="0" step="1" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })}/></label><label>Expiry date<input required type="date" value={form.expiryDate} onChange={e => setForm({ ...form, expiryDate: e.target.value })}/></label></div>
        <div className="sc-form-row"><label>Unit cost price<input type="number" min="0" step="0.01" value={form.unitCost} onChange={e => setForm({ ...form, unitCost: e.target.value })} placeholder="Optional"/></label><label>Unit selling price<input required type="number" min="0" step="0.01" value={form.unitSellingPrice} onChange={e => setForm({ ...form, unitSellingPrice: e.target.value })}/></label></div>
        <button className="sc-btn sc-primary sc-full" type="submit">Save batch</button>
      </form>}
      {!showForm && !selectedBatches.length && <div className="sc-empty-state"><Package size={26}/><b>No batch records yet</b><p>Add a batch or mark this product as having no stock.</p><button className="sc-btn sc-secondary" onClick={() => markCounted(selectedProduct, true)}>Mark counted · no stock</button></div>}
      {selectedBatches.map(batch => <article className="sc-batch-card" key={batch.id}><div className="sc-batch-title"><b>Batch {batch.batchNo}</b><span className={`sc-expiry ${expiryStatus(batch.expiryDate)}`}>{expiryStatus(batch.expiryDate) === 'expired' ? 'Expired' : expiryStatus(batch.expiryDate) === 'soon' ? 'Expiring soon' : batch.expiryDate}</span></div><div className="sc-batch-grid"><div><span>Quantity</span><b>{batch.quantity.toLocaleString()}</b></div><div><span>Expiry date</span><b>{batch.expiryDate}</b></div><div><span>Unit cost</span><b>{money(batch.unitCost)}</b></div><div><span>Selling price</span><b>{money(batch.unitSellingPrice)}</b></div></div><div className="sc-batch-actions"><button onClick={() => openEdit(batch)}>Edit batch</button>{batch.id !== undefined && <button className="danger" onClick={() => deleteBatch(batch.id!)}>Delete</button>}</div></article>)}
      {!!selectedBatches.length && <button className="sc-complete" onClick={() => markCounted(selectedProduct)}>Mark product count complete</button>}
    </aside></div>}
    {notice && <div className="sc-toast" role="status">{notice}<button onClick={() => setNotice('')}><X size={14}/></button></div>}
    <input ref={catalogueRef} type="file" accept=".xlsx,.xls,.csv" hidden onChange={e => { const file = e.currentTarget.files?.[0]; if (file) void importCatalogue(file); e.currentTarget.value = "" }}/><input ref={fileRef} type="file" accept="application/json" hidden onChange={e => { const file = e.currentTarget.files?.[0]; if (file) void importBackup(file); e.currentTarget.value = '' }}/>
  </section>
}
