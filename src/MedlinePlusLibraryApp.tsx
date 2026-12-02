import React, { useEffect, useMemo, useState } from 'react'
import { BookOpen, Search, ExternalLink, Database, Pill, CheckCircle2, AlertCircle, Filter, X, ArrowUpRight, ShoppingCart, Plus, Minus, ChevronRight, Layers3 } from 'lucide-react'
import { supabase } from './lib/supabase'
import seed from './data/medicines.json'
import { MEDLINEPLUS_BROWSE_GROUPS, classificationStatusLabel, isPublishedMedlinePlusClassification } from './lib/medlineplus-taxonomy'
import './medlineplus-library.css'

type Product = {
 id:string; generic_name:string; brand_name:string|null; strength:string|null; dosage_form:string|null; pack_description:string|null; manufacturer:string|null; registration_status:string|null;
 medlineplus_drug_name:string|null; medlineplus_drug_url:string|null; medlineplus_match_status:string|null; medlineplus_category:string|null; medlineplus_category_status:string|null;
 medlineplus_drug_class:string|null; medlineplus_therapeutic_categories:string[]; medlineplus_therapeutic_uses:string[]; medlineplus_medication_type:string|null;
 medlineplus_classification_status:string|null; medlineplus_classification_evidence_quote:string|null; medlineplus_classification_rationale:string|null; medlineplus_classified_at:string|null
}
type DirectoryEntry={id:string;display_name:string;medlineplus_url:string;directory_letter:string;entry_type:string;synced_at:string}
type CartLine={product:Product;quantity:number}
const localProducts:Product[]=(seed as any[]).map((m:any,i:number)=>({id:'local-'+(m.sourceRow||i),generic_name:m.genericName||'',brand_name:m.brandName||null,strength:m.strength||null,dosage_form:m.dosageForm||null,pack_description:m.packSize||null,manufacturer:m.manufacturer||null,registration_status:'source-imported-unverified',medlineplus_drug_name:null,medlineplus_drug_url:null,medlineplus_match_status:'unmatched',medlineplus_category:null,medlineplus_category_status:'unclassified',medlineplus_drug_class:null,medlineplus_therapeutic_categories:[],medlineplus_therapeutic_uses:[],medlineplus_medication_type:null,medlineplus_classification_status:'unclassified',medlineplus_classification_evidence_quote:null,medlineplus_classification_rationale:null,medlineplus_classified_at:null}))
const letters='ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
const statusText=(p:Product)=>p.medlineplus_match_status==='matched_exact'?'Exact generic match':p.medlineplus_match_status==='needs_review'?'Match needs review':'Not matched yet'
const formatProduct=(p:Product)=>[p.strength,p.dosage_form,p.pack_description].filter(Boolean).join(' · ')

export default function MedlinePlusLibraryApp(){
 const [products,setProducts]=useState<Product[]>(localProducts)
 const [directory,setDirectory]=useState<DirectoryEntry[]>([])
 const [query,setQuery]=useState('')
 const [letter,setLetter]=useState('All')
 const [category,setCategory]=useState('All')
 const [status,setStatus]=useState('All')
 const [view,setView]=useState<'catalogue'|'directory'>('catalogue')
 const [selected,setSelected]=useState<Product|null>(null)
 const [pendingAdd,setPendingAdd]=useState<Product|null>(null)
 const [quantity,setQuantity]=useState(1)
 const [cart,setCart]=useState<CartLine[]>([])
 const [cartOpen,setCartOpen]=useState(false)
 const [loading,setLoading]=useState(false)
 const [sourceReady,setSourceReady]=useState(false)
 const [error,setError]=useState('')
 const [directoryLetter,setDirectoryLetter]=useState('A')
 const [directoryQuery,setDirectoryQuery]=useState('')
 const [directoryOffset,setDirectoryOffset]=useState(0)
 const [directoryHasMore,setDirectoryHasMore]=useState(false)
 const [directoryLoading,setDirectoryLoading]=useState(false)

 const loadProducts=async()=>{
  if(!supabase)return
  setLoading(true);setError('')
  const collected:Product[]=[];let offset=0
  while(offset<5000){
   const {data,error}=await (supabase as any).rpc('browse_medlineplus_library',{p_search:null,p_letter:null,p_category:null,p_status:null,p_limit:200,p_offset:offset})
   if(error){setLoading(false);setError('The public MedlinePlus service could not be reached. Showing the bundled Rwanda catalogue.');return}
   const page=(data||[]) as Product[];collected.push(...page)
   if(page.length<200)break
   offset+=page.length
  }
  setLoading(false);setProducts(collected);setSourceReady(true)
 }
 useEffect(()=>{const timer=window.setTimeout(()=>{void loadProducts()},180);return()=>window.clearTimeout(timer)},[query,letter,category,status])
 const loadDirectory=async(reset=false)=>{
  if(!supabase)return
  setDirectoryLoading(true);const offset=reset?0:directoryOffset
  const {data,error}=await (supabase as any).rpc('browse_medlineplus_directory',{p_letter:directoryLetter,p_search:directoryQuery.trim()||null,p_limit:100,p_offset:offset})
  setDirectoryLoading(false)
  if(error){setDirectory([]);setDirectoryHasMore(false);return}
  const rows=(data||[]) as DirectoryEntry[];setDirectory(reset?rows:[...directory,...rows]);setDirectoryOffset(offset+rows.length);setDirectoryHasMore(rows.length===100)
 }
 useEffect(()=>{if(view==='directory'){setDirectoryOffset(0);void loadDirectory(true)}},[view,directoryLetter,directoryQuery])
 const stats=useMemo(()=>({total:products.length,matched:products.filter(p=>p.medlineplus_match_status==='matched_exact').length,classified:products.filter(p=>p.medlineplus_classification_status==='ai_classified').length,review:products.filter(p=>p.medlineplus_classification_status==='needs_review'||p.medlineplus_match_status==='needs_review').length}),[products])
 const catalogueSource=sourceReady?products:localProducts
 const visibleProducts=useMemo(()=>catalogueSource.filter(p=>[p.generic_name,p.brand_name,p.strength,p.dosage_form,p.manufacturer,p.medlineplus_drug_name].join(' ').toLowerCase().includes(query.toLowerCase())).filter(p=>letter==='All'||(p.medlineplus_drug_name||p.generic_name).toUpperCase().startsWith(letter)).filter(p=>category==='All'||(p.medlineplus_therapeutic_categories||[]).includes(category)||p.medlineplus_category===category).filter(p=>status==='All'||(status==='matched'&&p.medlineplus_match_status==='matched_exact')||(status==='unmatched'&&p.medlineplus_match_status!=='matched_exact')||(status==='classified'&&p.medlineplus_classification_status==='ai_classified')||(status==='review'&&p.medlineplus_classification_status==='needs_review')),[catalogueSource,query,letter,category,status])
 const cartCount=cart.reduce((n,line)=>n+line.quantity,0)
 const categoryCount=(label:string)=>products.filter(p=>p.medlineplus_classification_status==='ai_classified'&&(p.medlineplus_therapeutic_categories||[]).includes(label)).length
 const addToCart=()=>{
  if(!pendingAdd||quantity<1)return
  setCart(current=>{const existing=current.find(x=>x.product.id===pendingAdd.id);return existing?current.map(x=>x.product.id===pendingAdd.id?{...x,quantity:x.quantity+quantity}:x):[...current,{product:pendingAdd,quantity}]})
  setPendingAdd(null);setQuantity(1)
 }

 return <div className="mpl-shell">
  <header className="mpl-top"><div className="mpl-brand"><span className="mpl-mark">T</span><div><b>TUUZA</b><small>MEDICINE KNOWLEDGE & PROCUREMENT LIBRARY</small></div></div><div className="mpl-source"><BookOpen size={16}/><span>MedlinePlus · U.S. National Library of Medicine</span><a href="https://medlineplus.gov/druginfo/meds/index.html" target="_blank" rel="noreferrer">Official Drugs A–Z <ArrowUpRight size={13}/></a><button className="mpl-cart-button" onClick={()=>setCartOpen(true)}><ShoppingCart size={16}/> Cart <b>{cartCount}</b></button></div></header>
  <main className="mpl-main">
   <section className="mpl-hero"><div><span className="mpl-eyebrow">RWANDA PRODUCT CATALOGUE × MEDLINEPLUS DRUG REFERENCES</span><h1>Find medicines<br/><em>by medical class.</em></h1><p>Start with a therapeutic classification, explore medicines in that class, open a medicine information panel, and build a procurement basket by quantity.</p><div className="mpl-hero-note"><CheckCircle2 size={15}/> Public demo · No account required · Cart is a local draft only</div></div><div className="mpl-hero-art"><div className="mpl-orbit mpl-orbit-a"/><div className="mpl-orbit mpl-orbit-b"/><div className="mpl-pill-art"><Pill size={48}/></div><span className="mpl-float mpl-float-one">Drug class cards</span><span className="mpl-float mpl-float-two">Evidence-linked labels</span></div></section>
   <section className="mpl-stats"><article><span>Rwanda catalogue records</span><b>{stats.total.toLocaleString()}</b><small>Local product and brand records</small></article><article><span>MedlinePlus exact matches</span><b>{stats.matched.toLocaleString()}</b><small>Generic-name match only</small></article><article><span>AI classifications</span><b>{stats.classified.toLocaleString()}</b><small>Source-grounded browse labels</small></article><article><span>Needs review</span><b>{stats.review.toLocaleString()}</b><small>Ambiguous or incomplete evidence</small></article></section>
   <nav className="mpl-tabs"><button className={view==='catalogue'?'active':''} onClick={()=>setView('catalogue')}><Database size={16}/> Medical classifications</button><button className={view==='directory'?'active':''} onClick={()=>setView('directory')}><BookOpen size={16}/> MedlinePlus A–Z</button><span className="mpl-readonly">PUBLIC · READ ONLY</span></nav>
   {view==='catalogue'?<section className="mpl-catalogue">
    <div className="mpl-section-heading"><div><span className="mpl-eyebrow">STEP 01 · CHOOSE A CLASSIFICATION</span><h2>Browse by medical classification</h2><p>Choose a card to see medicines assigned to that therapeutic browse group.</p></div><button className="mpl-clear-filter" onClick={()=>{setCategory('All');setStatus('All');setLetter('All')}}>View all medicines</button></div>
    <div className="mpl-class-group-grid">{MEDLINEPLUS_BROWSE_GROUPS.map((group,index)=><article className="mpl-class-group" key={group.name}><div className="mpl-class-group-head"><span className="mpl-class-number">{String(index+1).padStart(2,'0')}</span><div><h3>{group.name}</h3><small>{group.children.reduce((n,label)=>n+categoryCount(label),0)} classified products</small></div><Layers3 size={19}/></div><div className="mpl-class-tiles">{group.children.map(label=><button key={label} className={category===label?'selected':''} onClick={()=>{setCategory(label);setStatus('classified')}}><span>{label}</span><b>{categoryCount(label)}</b><ChevronRight size={13}/></button>)}</div></article>)}</div>
    <div className="mpl-tools"><label className="mpl-search"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search medicine, Rwanda brand, strength or dosage form…"/></label><label className="mpl-select"><Filter size={15}/><select value={status} onChange={e=>setStatus(e.target.value)}><option value="All">All records</option><option value="matched">Matched to MedlinePlus</option><option value="unmatched">Awaiting match</option><option value="classified">AI classified</option><option value="review">Needs review</option></select></label></div>
    <div className="mpl-letter-strip"><button className={letter==='All'?'active':''} onClick={()=>setLetter('All')}>All</button>{letters.map(l=><button key={l} className={letter===l?'active':''} onClick={()=>setLetter(l)}>{l}</button>)}</div>
    {error&&<div className="mpl-warning"><AlertCircle size={17}/>{error}</div>}
    {!sourceReady&&<div className="mpl-info"><AlertCircle size={16}/> The MedlinePlus A–Z directory and classification columns are active. The directory still needs its first source sync, and AI classifications will appear as matched monographs are processed.</div>}
    <div className="mpl-results-head"><div><span className="mpl-eyebrow">STEP 02 · SELECT MEDICINES</span><h2>{category==='All'?'Medicine catalogue':category}</h2></div><span>{visibleProducts.length.toLocaleString()} records {loading?'· updating…':''}</span></div>
    <div className="mpl-product-grid">{visibleProducts.slice(0,120).map(p=><article className="mpl-product-card" key={p.id}><button className="mpl-product-open" onClick={()=>setSelected(p)}><div className="mpl-product-icon"><Pill size={22}/></div><div className="mpl-product-main"><b>{p.brand_name||p.generic_name}</b><strong>{p.generic_name}</strong><span>{formatProduct(p)}</span><small>{p.manufacturer||'Manufacturer not listed'}</small></div><ChevronRight size={17}/></button><div className="mpl-product-card-foot"><span className={p.medlineplus_match_status==='matched_exact'?'good':'pending'}>{statusText(p)}</span><button className="mpl-add-button" onClick={()=>{setPendingAdd(p);setQuantity(1)}}><Plus size={14}/> Add</button></div></article>)}</div>
    {visibleProducts.length>120&&<p className="mpl-footnote">Showing first 120 records. Refine the search or letter to narrow the list.</p>}
   </section>:<section className="mpl-directory">
    <div className="mpl-directory-intro"><div><span className="mpl-eyebrow">SOURCE LIBRARY</span><h2>MedlinePlus Drugs A–Z</h2><p>Drug names and monograph links indexed from the National Library of Medicine. This directory is a reference source, not a Rwanda registration list.</p></div><label className="mpl-search"><Search size={17}/><input value={directoryQuery} onChange={e=>setDirectoryQuery(e.target.value)} placeholder="Find a drug name…"/></label></div>
    <div className="mpl-letter-strip">{letters.map(l=><button key={l} className={directoryLetter===l?'active':''} onClick={()=>setDirectoryLetter(l)}>{l}</button>)}</div>
    <div className="mpl-directory-list">{directory.map(d=><a key={d.id} href={d.medlineplus_url} target="_blank" rel="noreferrer"><span>{d.display_name}</span><small>{d.entry_type}</small><ExternalLink size={14}/></a>)}</div>
    {!directory.length&&<div className="mpl-empty"><BookOpen size={28}/><b>{directoryLoading?'Loading MedlinePlus index…':'Directory data is not synced yet'}</b><p>Once the source sync is activated, each letter will show the official drug-page entries and their monograph links.</p></div>}
    {directoryHasMore&&<button className="mpl-load" onClick={()=>void loadDirectory(false)} disabled={directoryLoading}>Load more entries</button>}
   </section>}
   <footer className="mpl-footer"><div><b>Source attribution</b><p>Drug reference names and links: MedlinePlus, National Library of Medicine. Local brand, strength, form and registration fields remain from the Rwanda working catalogue.</p></div><div><b>Classification transparency</b><p>AI browse categories and extracted drug classes are suggestions grounded in source text. They are not official MedlinePlus taxonomies, WHO ATC codes, pharmacist approval or proof of Rwanda registration.</p></div></footer>
  </main>
  {selected&&<><button className="mpl-drawer-backdrop" aria-label="Close medicine details" onClick={()=>setSelected(null)}/><aside className="mpl-detail-drawer"><header><div><span className="mpl-eyebrow">MEDICINE INFORMATION</span><h2>{selected.brand_name||selected.generic_name}</h2><p>{selected.generic_name} · {formatProduct(selected)}</p></div><button onClick={()=>setSelected(null)} aria-label="Close"><X/></button></header><div className="mpl-detail-grid"><div><small>Manufacturer</small><b>{selected.manufacturer||'Not listed'}</b></div><div><small>Rwanda catalogue status</small><b>{selected.registration_status||'Unverified'}</b></div><div><small>MedlinePlus match</small><b>{statusText(selected)}</b></div><div><small>Drug class from source</small><b>{selected.medlineplus_drug_class||'Not yet extracted from monograph'}</b></div><div><small>Medication type</small><b>{selected.medlineplus_medication_type||'Not stated in linked source'}</b></div><div><small>Classification state</small><b>{classificationStatusLabel(selected.medlineplus_classification_status)}</b></div></div><section className="mpl-classification"><h3>Therapeutic / browse classifications</h3>{selected.medlineplus_therapeutic_categories?.length?<div className="mpl-chips">{selected.medlineplus_therapeutic_categories.map(x=><span key={x}>{x}</span>)}</div>:<p>No source-grounded classification has been published for this record.</p>}{selected.medlineplus_therapeutic_uses?.length>0&&<><h4>Uses stated in the reference</h4><ul>{selected.medlineplus_therapeutic_uses.map(x=><li key={x}>{x}</li>)}</ul></>}{selected.medlineplus_classification_evidence_quote&&<blockquote>“{selected.medlineplus_classification_evidence_quote}”</blockquote>}{selected.medlineplus_classification_rationale&&<p>{selected.medlineplus_classification_rationale}</p>}</section>{selected.medlineplus_drug_url&&<a className="mpl-monograph" href={selected.medlineplus_drug_url} target="_blank" rel="noreferrer"><BookOpen size={16}/> Read MedlinePlus monograph <ExternalLink size={14}/></a>}<button className="mpl-drawer-add" onClick={()=>{setPendingAdd(selected);setQuantity(1)}}><Plus size={16}/> Add to procurement cart</button><p className="mpl-disclaimer">AI-generated classifications are navigation aids only. They must not be used as clinical advice, prescribing guidance, official pharmacological classifications or Rwanda registration evidence.</p></aside></>}
  {pendingAdd&&<div className="mpl-modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setPendingAdd(null)}}><section className="mpl-quantity-modal"><header><div><span className="mpl-eyebrow">ADD TO PROCUREMENT CART</span><h2>{pendingAdd.brand_name||pendingAdd.generic_name}</h2><p>{pendingAdd.generic_name} · {formatProduct(pendingAdd)}</p></div><button onClick={()=>setPendingAdd(null)} aria-label="Close"><X/></button></header><label className="mpl-quantity-label">Requested quantity</label><div className="mpl-quantity-stepper"><button onClick={()=>setQuantity(q=>Math.max(1,q-1))} aria-label="Decrease quantity"><Minus size={16}/></button><input type="number" min="1" step="1" value={quantity} onChange={e=>setQuantity(Math.max(1,Math.floor(Number(e.target.value)||1)))}/><button onClick={()=>setQuantity(q=>q+1)} aria-label="Increase quantity"><Plus size={16}/></button></div><p className="mpl-quantity-note">Choose the number of packs/units required. Final pack and supplier confirmation will happen during procurement setup.</p><button className="mpl-confirm-add" onClick={addToCart}><ShoppingCart size={16}/> Add {quantity} to cart</button></section></div>}
  {cartOpen&&<div className="mpl-modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setCartOpen(false)}}><section className="mpl-cart-modal"><header><div><span className="mpl-eyebrow">PROCUREMENT DRAFT</span><h2>Your cart <small>({cartCount} items)</small></h2></div><button onClick={()=>setCartOpen(false)} aria-label="Close"><X/></button></header>{cart.length?<><div className="mpl-cart-lines">{cart.map(line=><div className="mpl-cart-line" key={line.product.id}><div><b>{line.product.brand_name||line.product.generic_name}</b><small>{line.product.generic_name} · {formatProduct(line.product)}</small></div><div className="mpl-cart-qty"><button onClick={()=>setCart(lines=>lines.map(x=>x.product.id===line.product.id?{...x,quantity:Math.max(1,x.quantity-1)}:x))}><Minus size={13}/></button><b>{line.quantity}</b><button onClick={()=>setCart(lines=>lines.map(x=>x.product.id===line.product.id?{...x,quantity:x.quantity+1}:x))}><Plus size={13}/></button><button className="mpl-remove-line" onClick={()=>setCart(lines=>lines.filter(x=>x.product.id!==line.product.id))}><X size={13}/></button></div></div>)}</div><button className="mpl-confirm-add" onClick={()=>setCartOpen(false)}>Continue browsing</button><p className="mpl-quantity-note">This is a local draft basket. No purchase order is submitted and no supplier is contacted in this public demo.</p></>:<div className="mpl-empty"><ShoppingCart size={28}/><b>Your cart is empty</b><p>Add medicines from their cards to build a procurement list.</p></div>}</section></div>}
 </div>
}
