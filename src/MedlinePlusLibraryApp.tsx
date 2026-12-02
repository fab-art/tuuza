import React, { useEffect, useMemo, useState } from 'react'
import { BookOpen, Search, ExternalLink, Database, Pill, Layers3, CheckCircle2, AlertCircle, Clock3, Filter, X, ArrowUpRight } from 'lucide-react'
import { supabase, isSupabaseConfigured } from './lib/supabase'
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
const localProducts:Product[]=(seed as any[]).map((m:any,i:number)=>({id:'local-'+(m.sourceRow||i),generic_name:m.genericName||'',brand_name:m.brandName||null,strength:m.strength||null,dosage_form:m.dosageForm||null,pack_description:m.packSize||null,manufacturer:m.manufacturer||null,registration_status:'source-imported-unverified',medlineplus_drug_name:null,medlineplus_drug_url:null,medlineplus_match_status:'unmatched',medlineplus_category:null,medlineplus_category_status:'unclassified',medlineplus_drug_class:null,medlineplus_therapeutic_categories:[],medlineplus_therapeutic_uses:[],medlineplus_medication_type:null,medlineplus_classification_status:'unclassified',medlineplus_classification_evidence_quote:null,medlineplus_classification_rationale:null,medlineplus_classified_at:null}))
const letters='ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
const statusText=(p:Product)=>p.medlineplus_match_status==='matched_exact'?'Exact generic match':p.medlineplus_match_status==='needs_review'?'Match needs review':'Not matched yet'

export default function MedlinePlusLibraryApp(){
 const [products,setProducts]=useState<Product[]>(localProducts)
 const [directory,setDirectory]=useState<DirectoryEntry[]>([])
 const [query,setQuery]=useState('')
 const [letter,setLetter]=useState('All')
 const [category,setCategory]=useState('All')
 const [status,setStatus]=useState('All')
 const [view,setView]=useState<'catalogue'|'directory'>('catalogue')
 const [selected,setSelected]=useState<Product|null>(null)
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
  const collected:Product[]=[]
  let offset=0
  while(offset<5000){
   const {data,error}=await (supabase as any).rpc('browse_medlineplus_library',{p_search:query.trim()||null,p_letter:letter==='All'?null:letter,p_category:category==='All'?null:category,p_status:status==='All'?null:status,p_limit:200,p_offset:offset})
   if(error){setLoading(false);setError('The public MedlinePlus data service is not activated yet. Showing the bundled Rwanda product catalogue.');return}
   const page=(data||[]) as Product[]
   collected.push(...page)
   if(page.length<200)break
   offset+=page.length
  }
  setLoading(false)
  setProducts(collected);setSourceReady(true)
 }
 useEffect(()=>{const timer=window.setTimeout(()=>{void loadProducts()},180);return()=>window.clearTimeout(timer)},[query,letter,category,status])
 const loadDirectory=async(reset=false)=>{
  if(!supabase)return
  setDirectoryLoading(true)
  const offset=reset?0:directoryOffset
  const {data,error}=await (supabase as any).rpc('browse_medlineplus_directory',{p_letter:directoryLetter,p_search:directoryQuery.trim()||null,p_limit:100,p_offset:offset})
  setDirectoryLoading(false)
  if(error){setDirectory([]);setDirectoryHasMore(false);return}
  const rows=(data||[]) as DirectoryEntry[]
  setDirectory(reset?rows:[...directory,...rows]);setDirectoryOffset(offset+rows.length);setDirectoryHasMore(rows.length===100)
 }
 useEffect(()=>{if(view==='directory'){setDirectoryOffset(0);void loadDirectory(true)}},[view,directoryLetter,directoryQuery])
 const categoryLabels=useMemo(()=>MEDLINEPLUS_BROWSE_GROUPS.flatMap(g=>g.children),[])
 const stats=useMemo(()=>({total:products.length,matched:products.filter(p=>p.medlineplus_match_status==='matched_exact').length,classified:products.filter(p=>isPublishedMedlinePlusClassification({medlineplus_category:p.medlineplus_category,medlineplus_category_status:p.medlineplus_category_status})||p.medlineplus_classification_status==='ai_classified').length,review:products.filter(p=>p.medlineplus_classification_status==='needs_review'||p.medlineplus_match_status==='needs_review').length}),[products])
 const localFiltered=useMemo(()=>localProducts.filter(p=>[p.generic_name,p.brand_name,p.strength,p.dosage_form,p.manufacturer].join(' ').toLowerCase().includes(query.toLowerCase())).filter(p=>letter==='All'||p.generic_name.toUpperCase().startsWith(letter)),[query,letter])
 const visibleProducts=sourceReady?products:localFiltered
 const activeProduct=selected

 return <div className="mpl-shell">
  <header className="mpl-top"><div className="mpl-brand"><span className="mpl-mark">T</span><div><b>TUUZA</b><small>MEDICINE KNOWLEDGE LIBRARY</small></div></div><div className="mpl-source"><BookOpen size={16}/><span>MedlinePlus · U.S. National Library of Medicine</span><a href="https://medlineplus.gov/druginfo/meds/index.html" target="_blank" rel="noreferrer">Official Drugs A–Z <ArrowUpRight size={13}/></a></div></header>
  <main className="mpl-main">
   <section className="mpl-hero"><div><span className="mpl-eyebrow">RWANDA PRODUCT CATALOGUE × MEDLINEPLUS DRUG REFERENCES</span><h1>One medicine library.<br/><em>Clear classifications.</em></h1><p>Explore medicines registered in the Rwanda working catalogue, link them to MedlinePlus drug references, and distinguish source-matched facts from AI-proposed browse classifications.</p><div className="mpl-hero-note"><CheckCircle2 size={15}/> No account required to explore this public demo library</div></div><div className="mpl-hero-art"><div className="mpl-orbit mpl-orbit-a"/><div className="mpl-orbit mpl-orbit-b"/><div className="mpl-pill-art"><Pill size={48}/></div><span className="mpl-float mpl-float-one">A–Z drug index</span><span className="mpl-float mpl-float-two">Evidence-linked labels</span></div></section>
   <section className="mpl-stats"><article><span>Rwanda catalogue records</span><b>{stats.total.toLocaleString()}</b><small>Local product and brand records</small></article><article><span>MedlinePlus exact matches</span><b>{stats.matched.toLocaleString()}</b><small>Generic-name match only</small></article><article><span>AI classifications</span><b>{stats.classified.toLocaleString()}</b><small>Proposed browse labels</small></article><article><span>Needs review</span><b>{stats.review.toLocaleString()}</b><small>Ambiguous or incomplete evidence</small></article></section>
   <nav className="mpl-tabs"><button className={view==='catalogue'?'active':''} onClick={()=>setView('catalogue')}><Database size={16}/> Rwanda medicine catalogue</button><button className={view==='directory'?'active':''} onClick={()=>setView('directory')}><BookOpen size={16}/> MedlinePlus A–Z directory</button><span className="mpl-readonly">PUBLIC · READ ONLY</span></nav>
   {view==='catalogue'?<section className="mpl-catalogue">
    <div className="mpl-tools"><label className="mpl-search"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search generic, Rwanda brand, strength or dosage form…"/><kbd>⌘ K</kbd></label><label className="mpl-select"><Filter size={15}/><select value={category} onChange={e=>setCategory(e.target.value)}><option value="All">All classifications</option>{MEDLINEPLUS_BROWSE_GROUPS.map(g=><optgroup key={g.name} label={g.name}>{g.children.map(c=><option key={c}>{c}</option>)}</optgroup>)}</select></label><label className="mpl-select"><select value={status} onChange={e=>setStatus(e.target.value)}><option value="All">All match states</option><option value="matched">Matched to MedlinePlus</option><option value="unmatched">Awaiting match</option><option value="classified">AI classified</option><option value="review">Needs review</option></select></label></div>
    <div className="mpl-letter-strip"><button className={letter==='All'?'active':''} onClick={()=>setLetter('All')}>All</button>{letters.map(l=><button key={l} className={letter===l?'active':''} onClick={()=>setLetter(l)}>{l}</button>)}</div>
    {error&&<div className="mpl-warning"><AlertCircle size={17}/>{error}</div>}
    {!sourceReady&&<div className="mpl-info"><InfoIcon/> Live MedlinePlus matching and AI classification will appear after the database library migration and directory sync are activated. The current list is the bundled Rwanda product catalogue.</div>}
    <div className="mpl-results-head"><div><span className="mpl-eyebrow">MEDICINE RECORDS</span><h2>{category==='All'?'Browse the medicine catalogue':category}</h2></div><span>{visibleProducts.length.toLocaleString()} records shown {loading?'· updating…':''}</span></div>
    <div className="mpl-product-grid">{visibleProducts.slice(0,120).map(p=><button className="mpl-product" key={p.id} onClick={()=>setSelected(p)}><div className="mpl-product-icon"><Pill size={22}/></div><div className="mpl-product-main"><b>{p.brand_name||p.generic_name}</b><strong>{p.generic_name}</strong><span>{[p.strength,p.dosage_form].filter(Boolean).join(' · ')}</span><small>{p.manufacturer||'Manufacturer not listed'}</small></div><div className="mpl-product-status"><span className={p.medlineplus_match_status==='matched_exact'?'good':'pending'}>{statusText(p)}</span><small>{isPublishedMedlinePlusClassification(p)?p.medlineplus_category:classificationStatusLabel(p.medlineplus_classification_status||p.medlineplus_category_status)}</small></div></button>)}</div>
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
  {activeProduct&&<div className="mpl-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setSelected(null)}}><section className="mpl-detail"><header><div><span className="mpl-eyebrow">MEDICINE RECORD</span><h2>{activeProduct.brand_name||activeProduct.generic_name}</h2><p>{activeProduct.generic_name} · {[activeProduct.strength,activeProduct.dosage_form].filter(Boolean).join(' · ')}</p></div><button onClick={()=>setSelected(null)} aria-label="Close"><X/></button></header><div className="mpl-detail-grid"><div><small>Manufacturer</small><b>{activeProduct.manufacturer||'Not listed'}</b></div><div><small>Rwanda catalogue status</small><b>{activeProduct.registration_status||'Unverified'}</b></div><div><small>MedlinePlus match</small><b>{statusText(activeProduct)}</b></div><div><small>Drug class from source</small><b>{activeProduct.medlineplus_drug_class||'Not yet extracted from monograph'}</b></div><div><small>Medication type</small><b>{activeProduct.medlineplus_medication_type||'Not stated in linked source'}</b></div><div><small>Classification state</small><b>{classificationStatusLabel(activeProduct.medlineplus_classification_status)}</b></div></div><section className="mpl-classification"><h3>Therapeutic / browse classifications</h3>{activeProduct.medlineplus_therapeutic_categories?.length?<div className="mpl-chips">{activeProduct.medlineplus_therapeutic_categories.map(x=><span key={x}>{x}</span>)}</div>:<p>No source-grounded classification has been published for this record.</p>}{activeProduct.medlineplus_category&&<p>Primary browse label: <b>{activeProduct.medlineplus_category}</b></p>}{activeProduct.medlineplus_therapeutic_uses?.length>0&&<><h4>Uses stated in the reference</h4><ul>{activeProduct.medlineplus_therapeutic_uses.map(x=><li key={x}>{x}</li>)}</ul></>}{activeProduct.medlineplus_classification_evidence_quote&&<blockquote>“{activeProduct.medlineplus_classification_evidence_quote}”</blockquote>}{activeProduct.medlineplus_classification_rationale&&<p>{activeProduct.medlineplus_classification_rationale}</p>}</section>{activeProduct.medlineplus_drug_url&&<a className="mpl-monograph" href={activeProduct.medlineplus_drug_url} target="_blank" rel="noreferrer"><BookOpen size={16}/> Read MedlinePlus monograph <ExternalLink size={14}/></a>}<p className="mpl-disclaimer">AI-generated classifications are navigation aids only. They must not be used as clinical advice, prescribing guidance, official pharmacological classifications or Rwanda registration evidence.</p></section></div>}
 </div>
}
function InfoIcon(){return <AlertCircle size={16}/>}
