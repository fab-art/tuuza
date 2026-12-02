import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from './lib/supabase'
import { canCancelOrder, canRecordDemoPayment } from './lib/order-permissions'
import { groupCartBySupplierAndCurrency, validateCartLine } from './lib/procurement-cart'
import { normalizeOtp, validateEmailOtp } from './lib/email-otp'
import MedicineInformation from './components/MedicineInformation'
import MedicineReviewWorkspace from './components/MedicineReviewWorkspace'
import MedicineIntelligenceWorkspace from './components/MedicineIntelligenceWorkspace'
import { getMedicinePublicationLabel } from './lib/medicine-publication-label'
import { medicineBrowseCategory, selectBestSingleSupplier } from './lib/wholesale-selection'
import { Search, Store, Package, ClipboardList, Users, ShieldCheck, Megaphone, Plus, LogOut, Building2, CheckCircle2, Clock3, AlertTriangle, RefreshCw, ShoppingCart, Truck, CreditCard, Menu, X, BookOpen, BrainCircuit, PackageSearch, ChevronRight, CheckCircle } from 'lucide-react'

type Org = { id:string; name:string; organization_type:'pharmacy'|'wholesaler'; verification_status:string }
type Membership = { id:string; role:string; organizations:Org }
type Offer = { id:string; unit_price:number; currency:string; available_quantity:number; minimum_order_quantity:number; availability_status:string; expires_on:string|null; updated_at:string; medicine:any; wholesaler:any }
type Order = { id:string; order_number:number; status:string; payment_status:string; total:number; currency:string; created_at:string; buyer:any; seller:any; items?:any[] }
type CartLine = { offer:Offer; quantity:number }
const money = (v:number,c='RWF') => new Intl.NumberFormat('en-RW',{style:'currency',currency:c,maximumFractionDigits:0}).format(Number(v||0))
const roles = ['admin','pharmacist','procurement','inventory','finance','sales','viewer']
const statusLabel = (s:string) => s.replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase())

export default function MarketplaceApp(){
 const db = supabase!
 const [session,setSession] = useState<any>(null)
 const [memberships,setMemberships] = useState<Membership[]>([])
 const [orgId,setOrgId] = useState('')
 const [tab,setTab] = useState('Overview')
 const [busy,setBusy] = useState(false)
 const [message,setMessage] = useState('')
 const [authMode,setAuthMode] = useState<'signin'|'signup'>('signin')
 const [otpPending,setOtpPending] = useState(false)
 const [emailOtp,setEmailOtp] = useState('')
 const [email,setEmail] = useState('')
 const [password,setPassword] = useState('')
 const [fullName,setFullName] = useState('')
 const [orgName,setOrgName] = useState('')
 const [orgType,setOrgType] = useState<'pharmacy'|'wholesaler'>('pharmacy')
 const [registrationNo,setRegistrationNo] = useState('')
 const [businessEmail,setBusinessEmail] = useState('')
 const [phone,setPhone] = useState('')
 const [district,setDistrict] = useState('Kigali')
 const [address,setAddress] = useState('')
 const [offers,setOffers] = useState<Offer[]>([])
 const [cart,setCart] = useState<CartLine[]>([])
 const [orders,setOrders] = useState<Order[]>([])
 const [medicines,setMedicines] = useState<any[]>([])
 const [query,setQuery] = useState('')
 const [classFilter,setClassFilter] = useState('all')
 const [purchaseQuantities,setPurchaseQuantities] = useState<Record<string,string>>({})
 const [catalogPage,setCatalogPage] = useState(1)
 const [medlinePlusLetter,setMedlinePlusLetter] = useState('A')
 const [medlinePlusReady,setMedlinePlusReady] = useState(false)
 const [medlinePlusSyncing,setMedlinePlusSyncing] = useState(false)
 const [medlinePlusClassifying,setMedlinePlusClassifying] = useState(false)
 const [medlinePlusResult,setMedlinePlusResult] = useState<any>(null)
 const [medlinePlusClassifyResult,setMedlinePlusClassifyResult] = useState<any>(null)

 const [selectedMedicine,setSelectedMedicine] = useState<any>(null)
 const [offerMedicine,setOfferMedicine] = useState('')
 const [offerPrice,setOfferPrice] = useState('')
 const [offerQty,setOfferQty] = useState('10')
 const [offerMin,setOfferMin] = useState('1')
 const [staffEmail,setStaffEmail] = useState('')
 const [staffRole,setStaffRole] = useState('procurement')
 const [premisesLicense,setPremisesLicense] = useState('')
 const [pharmacistName,setPharmacistName] = useState('')
 const [pharmacistLicense,setPharmacistLicense] = useState('')
 const [premisesFile,setPremisesFile] = useState<File|null>(null)
 const [pharmacistFile,setPharmacistFile] = useState<File|null>(null)
 const [stampFile,setStampFile] = useState<File|null>(null)
 const [announcementTitle,setAnnouncementTitle] = useState('')
 const [announcementBody,setAnnouncementBody] = useState('')
 const [announcements,setAnnouncements] = useState<any[]>([])
 const [members,setMembers] = useState<any[]>([])
 const [isPlatformAdmin,setIsPlatformAdmin] = useState(false)
 const [canReviewMedicine,setCanReviewMedicine] = useState(false)
 const [reviewQueue,setReviewQueue] = useState<any[]>([])
 const [mobileNav,setMobileNav] = useState(false)

 const notify = (s:string) => { setMessage(s); window.setTimeout(()=>setMessage(''),5000) }
 const activeMembership = memberships.find(m=>m.organizations?.id===orgId) || memberships[0]
 const activeOrg = activeMembership?.organizations
 const isPharmacy = activeOrg?.organization_type==='pharmacy'
 const canManage = ['owner','admin'].includes(activeMembership?.role||'')
 const canBuy = isPharmacy && activeOrg?.verification_status==='verified' && ['owner','admin','procurement'].includes(activeMembership?.role||'')
 const canSell = activeOrg?.organization_type==='wholesaler' && ['owner','admin','sales','inventory'].includes(activeMembership?.role||'')

 const loadWorkspace = useCallback(async(userId:string)=>{
   const {data,error} = await db.from('organization_members').select('id,role,organizations(id,name,organization_type,verification_status)').eq('user_id',userId).eq('active',true)
   if(error){notify(error.message);return}
   const list=(data||[]).map((x:any)=>({...x,organizations:Array.isArray(x.organizations)?x.organizations[0]:x.organizations})).filter((x:any)=>x.organizations)
   setMemberships(list)
   setOrgId(current=>list.some((x:any)=>x.organizations.id===current)?current:(list[0]?.organizations.id||''))
 },[db])

 const refresh = useCallback(async()=>{
   if(!session?.user?.id||!orgId)return
   const [o,m,ord,ann,mem,review] = await Promise.all([
     db.from('supplier_offers').select('id,unit_price,currency,available_quantity,minimum_order_quantity,availability_status,expires_on,updated_at,medicine:medicines(id,generic_name,brand_name,strength,dosage_form,pack_description,manufacturer,registration_status,pharmacological_class,therapeutic_class,atc_code,mechanism_of_action,approved_uses,contraindications,warnings,common_side_effects,storage_instructions,counselling_points,information_source,information_reviewed_at,ai_classification_status,ai_confidence,ai_last_processed_at),wholesaler:organizations!supplier_offers_wholesaler_organization_id_fkey(id,name,district)').order('updated_at',{ascending:false}).limit(1000),
     db.from('medicines').select('id,generic_name,brand_name,strength,dosage_form,pack_description,manufacturer,registration_status,pharmacological_class,therapeutic_class,atc_code,mechanism_of_action,approved_uses,contraindications,warnings,common_side_effects,storage_instructions,counselling_points,information_source,information_reviewed_at,ai_classification_status,ai_confidence,ai_last_processed_at,medlineplus_drug_name,medlineplus_drug_url,medlineplus_category,medlineplus_match_status').order('generic_name').range(0,999),
     db.from('procurement_orders').select('id,order_number,status,payment_status,total,currency,created_at,buyer:organizations!procurement_orders_buyer_organization_id_fkey(id,name),seller:organizations!procurement_orders_seller_organization_id_fkey(id,name)').or('buyer_organization_id.eq.'+orgId+',seller_organization_id.eq.'+orgId).order('created_at',{ascending:false}).limit(100),
     db.from('product_announcements').select('id,title,body,status,starts_at,ends_at,wholesaler:organizations!product_announcements_wholesaler_organization_id_fkey(name),medicine:medicines(brand_name,generic_name)').eq('status','published').order('created_at',{ascending:false}).limit(30),
     db.from('organization_members').select('id,user_id,role,active,profiles(full_name)').eq('organization_id',orgId).order('created_at'),
     isPlatformAdmin ? db.from('verification_submissions').select('id,organization_id,premises_license_number,responsible_pharmacist_name,responsible_pharmacist_license,document_storage_paths,specimen_stamp_storage_path,review_status,submitted_at,organizations(name,organization_type)').order('submitted_at',{ascending:false}).limit(50) : Promise.resolve({data:[],error:null})
   ])
   if(o.error) notify(o.error.message)
   const legacyMedicineSelect='id,generic_name,brand_name,strength,dosage_form,pack_description,manufacturer,registration_status,pharmacological_class,therapeutic_class,atc_code,mechanism_of_action,approved_uses,contraindications,warnings,common_side_effects,storage_instructions,counselling_points,information_source,information_reviewed_at,ai_classification_status,ai_confidence,ai_last_processed_at'
   const extendedMedicineSelect=legacyMedicineSelect+',medlineplus_drug_name,medlineplus_drug_url,medlineplus_category,medlineplus_match_status'
   const selectedMedicineFields=m.error?legacyMedicineSelect:extendedMedicineSelect
   let medicineRows=m.data||[]
   if(m.error && String(m.error.message||'').toLowerCase().includes('medlineplus_')){
     const fallback=await db.from('medicines').select(legacyMedicineSelect).order('generic_name').range(0,999)
     medicineRows=fallback.data||[]
   }
   if(medicineRows.length===1000){
     const page2=await db.from('medicines').select(selectedMedicineFields).order('generic_name').range(1000,1999)
     if(!page2.error)medicineRows=[...medicineRows,...(page2.data||[])]
     if((page2.data||[]).length===1000){
       const page3=await db.from('medicines').select(selectedMedicineFields).order('generic_name').range(2000,2999)
       if(!page3.error)medicineRows=[...medicineRows,...(page3.data||[])]
     }
   }
   const {error:directoryError}=await db.from('medlineplus_drug_directory').select('id',{head:true,count:'exact'})
   setMedlinePlusReady(!directoryError)
   setOffers((o.data||[]) as any);setMedicines(medicineRows);setOrders((ord.data||[]) as any);setAnnouncements(ann.data||[]);setMembers(mem.data||[]);setReviewQueue((review.data||[]) as any[])
 },[db,session?.user?.id,orgId,isPlatformAdmin])

 useEffect(()=>{
   db.auth.getSession().then(({data})=>setSession(data.session))
   const {data:{subscription}}=db.auth.onAuthStateChange((_event,s)=>setSession(s))
   return ()=>subscription.unsubscribe()
 },[db])
 useEffect(()=>{if(session?.user?.id)loadWorkspace(session.user.id);else{setMemberships([]);setOrgId('');setIsPlatformAdmin(false)}},[session?.user?.id,loadWorkspace])
 useEffect(()=>{if(session?.user?.id){db.rpc('is_platform_admin').then(({data})=>setIsPlatformAdmin(Boolean(data)));(db as any).rpc('is_medicine_information_reviewer').then(({data}: {data:any})=>setCanReviewMedicine(Boolean(data)))}else{setCanReviewMedicine(false)}},[db,session?.user?.id])
 useEffect(()=>{if(orgId)refresh()},[orgId,refresh])

 const signIn = async(e:React.FormEvent)=>{
   e.preventDefault();setBusy(true)
   const {error}=await db.auth.signInWithPassword({email,password})
   if(error){
     if(error.code==='email_not_confirmed'||error.message.toLowerCase().includes('email not confirmed')){
       const {error:otpError}=await db.auth.resend({type:'signup',email})
       if(!otpError){setOtpPending(true);setEmailOtp('');notify('Your email is not confirmed. We sent a six-digit confirmation code.')}
       else notify(otpError.message)
     }else notify(error.message)
   }
   setBusy(false)
 }
 const signUp = async(e:React.FormEvent)=>{
   e.preventDefault();setBusy(true)
   const {data,error}=await db.auth.signUp({email,password,options:{data:{full_name:fullName}}})
   setBusy(false)
   if(error){notify(error.message);return}
   if(!data.session){setOtpPending(true);setEmailOtp('');notify('We sent a six-digit confirmation code to your email. Enter it below to activate your account.')}
   else notify('Welcome to Tuuza. Create or join a business workspace.')
 }
 const verifyEmailOtp = async(e:React.FormEvent)=>{
   e.preventDefault()
   const code=normalizeOtp(emailOtp)
   const issue=validateEmailOtp(code)
   if(issue){notify(issue);return}
   setBusy(true)
   const {data,error}=await db.auth.verifyOtp({email:email.trim(),token:code,type:'email'})
   setBusy(false)
   if(error){notify(error.message);return}
   if(data.session)setSession(data.session)
   setOtpPending(false);setEmailOtp('')
   notify('Email confirmed. Your Tuuza account is ready.')
 }
 const resendEmailOtp = async()=>{
   if(!email.trim()){notify('Enter your email address first.');return}
   setBusy(true)
   const {error}=await db.auth.resend({type:'signup',email:email.trim()})
   setBusy(false)
   if(error)notify(error.message);else{setEmailOtp('');notify('A new six-digit confirmation code has been sent.')}
 }
 const createOrg = async(e:React.FormEvent)=>{e.preventDefault();setBusy(true);const {data,error}=await db.rpc('create_organization',{p_name:orgName,p_legal_name:orgName,p_type:orgType,p_registration_number:registrationNo,p_business_email:businessEmail||email,p_business_phone:phone,p_address:address,p_district:district});setBusy(false);if(error)notify(error.message);else{await loadWorkspace(session.user.id);setOrgId(data);notify('Business workspace created. Submit verification when ready.')}}
 const signOut = async()=>{await db.auth.signOut();setTab('Overview')}
 const seedCatalogue = async()=>{
   if(!canManage){notify('Only an organization owner or admin can load the shared reference catalogue.');return}
   setBusy(true)
   const {default:medicineSeed}=await import('./data/medicines.json')
   const source=medicineSeed as any[]
   let done=0
   try{
     for(let i=0;i<source.length;i+=200){
       const rows=source.slice(i,i+200).map((p:any,j:number)=>({source_record_id:String(p.sourceRow??(i+j+1)),generic_name:String(p.genericName||p.generic_name||'').trim()||'Unspecified medicine',brand_name:p.brandName||p.brand_name||null,strength:p.strength||null,dosage_form:p.dosageForm||p.dosage_form||null,pack_description:p.packSize||p.pack_size||null,manufacturer:p.manufacturer||null,registration_status:'unverified',source_name:'Rwanda FDA October 2026 working-reference workbook'}))
       const {data,error}=await db.rpc('import_medicine_reference',{p_rows:rows})
       if(error)throw error
       done+=Number(data||0)
     }
     notify('Imported '+done+' working-reference medicine records. All remain unverified pending source validation.')
     await refresh()
   }catch(e:any){notify('Catalogue import stopped after '+done+' rows: '+e.message)}
   finally{setBusy(false)}
 }
 const publishOffer = async(e:React.FormEvent)=>{
   e.preventDefault();if(!activeOrg)return
   const {error}=await db.from('supplier_offers').upsert({wholesaler_organization_id:orgId,medicine_id:offerMedicine,supplier_sku:'CAT-'+offerMedicine,unit_price:Number(offerPrice),currency:'RWF',available_quantity:Number(offerQty),minimum_order_quantity:Number(offerMin),availability_status:Number(offerQty)>0?'available':'out_of_stock',updated_by:session.user.id},{onConflict:'wholesaler_organization_id,medicine_id,supplier_sku'})
   if(error){notify(error.message);return}notify('Supplier offer saved.');setOfferPrice('');await refresh()
 }
 const cartGroups=useMemo(()=>groupCartBySupplierAndCurrency(cart.map(({offer,quantity})=>({
   offerId:offer.id,supplierId:offer.wholesaler.id,currency:offer.currency,quantity,
   unitPrice:Number(offer.unit_price),minimumOrderQuantity:offer.minimum_order_quantity,
   availableQuantity:offer.available_quantity,expiresOn:offer.expires_on,
 }))),[cart])
 const addToCart = (offer:Offer)=>{
   if(!canBuy){notify('Only verified pharmacies with procurement permission can order.');return}
   const existing=cart.find(line=>line.offer.id===offer.id)
   const current=existing?.quantity||0
   const input=window.prompt('Quantity to add (minimum '+offer.minimum_order_quantity+'; '+current+' already in cart)',String(offer.minimum_order_quantity))
   if(!input)return
   const addition=Number(input)
   const candidate={offerId:offer.id,supplierId:offer.wholesaler.id,currency:offer.currency,quantity:current+addition,unitPrice:Number(offer.unit_price),minimumOrderQuantity:offer.minimum_order_quantity,availableQuantity:offer.available_quantity,expiresOn:offer.expires_on}
   const validation=validateCartLine(candidate)
   if(validation){notify(validation);return}
   setCart(previous=>existing
     ? previous.map(line=>line.offer.id===offer.id?{...line,quantity:current+addition}:line)
     : [...previous,{offer,quantity:addition}])
   notify((existing?'Updated':'Added')+' '+(offer.medicine?.brand_name||offer.medicine?.generic_name)+' in procurement cart.')
 }
 const removeCartLine=(offerId:string)=>setCart(previous=>previous.filter(line=>line.offer.id!==offerId))
 const submitCart=async()=>{
   if(!canBuy){notify('Only verified pharmacies with procurement permission can place orders.');return}
   if(!cart.length){notify('Your procurement cart is empty.');return}
   if(!window.confirm('Review complete: '+cart.length+' product lines will create '+cartGroups.length+' supplier purchase order(s). Continue to checkout?'))return
   const today=new Date().toISOString().slice(0,10)
   for(const line of cart){const issue=validateCartLine({offerId:line.offer.id,supplierId:line.offer.wholesaler.id,currency:line.offer.currency,quantity:line.quantity,unitPrice:Number(line.offer.unit_price),minimumOrderQuantity:line.offer.minimum_order_quantity,availableQuantity:line.offer.available_quantity,expiresOn:line.offer.expires_on},today);if(issue){notify(issue);return}}
   setBusy(true)
   const submitted:string[]=[]
   const failures:string[]=[]
   for(const group of cartGroups){
     const {error}=await db.rpc('create_procurement_order',{
       p_buyer_organization_id:orgId,
       p_seller_organization_id:group.supplierId,
       p_items:group.items.map(item=>({offer_id:item.offerId,quantity:item.quantity})),
     })
     if(error){failures.push(error.message)}else submitted.push(...group.items.map(item=>item.offerId))
   }
   setBusy(false)
   if(submitted.length){
     setCart(previous=>previous.filter(line=>!submitted.includes(line.offer.id)))
     await refresh()
   }
   if(failures.length){
     notify('Some supplier orders could not be submitted: '+failures.join(' · '))
   }else{
     notify('Submitted '+cartGroups.length+' supplier order(s).')
     setTab('Orders')
   }
 }

 const syncMedlinePlusLetter=async()=>{
   if(!isPlatformAdmin||!medlinePlusReady)return
   setMedlinePlusSyncing(true);setMedlinePlusResult(null)
   const {data,error}=await db.functions.invoke('medlineplus-directory',{body:{letter:medlinePlusLetter}})
   setMedlinePlusSyncing(false)
   if(error){notify('MedlinePlus directory sync failed: '+error.message);return}
   setMedlinePlusResult(data);notify('Imported '+data.importedEntries+' MedlinePlus entries for '+medlinePlusLetter+'.')
   await refresh()
 }
 const classifyMedlinePlusBatch=async()=>{
   if(!isPlatformAdmin||!medlinePlusReady)return
   setMedlinePlusClassifying(true);setMedlinePlusClassifyResult(null)
   const {data,error}=await db.functions.invoke('medlineplus-classifier',{body:{limit:5}})
   setMedlinePlusClassifying(false)
   if(error){notify('MedlinePlus classification failed: '+error.message);return}
   setMedlinePlusClassifyResult(data);notify('AI classified '+data.classified+' medicines; '+data.needsReview+' need review.')
   await refresh()
 }
 const updateOrder = async(id:string,status:string)=>{
   const {error}=await db.rpc('update_procurement_order_status',{p_order_id:id,p_status:status})
   if(error)notify(error.message);else{notify('Order updated.');await refresh()}
 }
 const payDemo = async(order:Order)=>{
   if(!canRecordDemoPayment({side:order.buyer?.id===orgId?'buyer':'seller',status:order.status,paymentStatus:order.payment_status,role:activeMembership?.role})){notify('This account cannot record payment for this order at its current stage.');return}
   if(!window.confirm('Record a DEMO payment confirmation for '+money(order.total,order.currency)+'? No money will be transferred.'))return
   const ref='DEMO-'+Date.now().toString(36).toUpperCase()
   const {error}=await db.rpc('record_demo_payment',{p_order_id:order.id,p_reference:ref,p_success:true})
   if(error)notify(error.message);else{notify('Demo payment recorded. No funds were transferred.');await refresh()}
 }
 const submitVerification = async(e:React.FormEvent)=>{
   e.preventDefault()
   if(!premisesFile||!pharmacistFile||!stampFile){notify('Attach all three sample verification documents before submitting.');return}
   const files=[premisesFile,pharmacistFile,stampFile]
   if(files.some(file=>file.size>10*1024*1024)){notify('Each file must be 10 MB or smaller.');return}
   setBusy(true)
   const uploaded:string[]=[]
   try{
     const upload=async(file:File,label:string)=>{
       const safe=file.name.replace(/[^a-zA-Z0-9._-]/g,'_')
       const path=orgId+'/'+session.user.id+'/'+Date.now()+'-'+label+'-'+safe
       const {error}=await db.storage.from('verification-documents').upload(path,file,{contentType:file.type,upsert:false})
       if(error)throw error
       uploaded.push(path)
       return path
     }
     const premisesPath=await upload(premisesFile,'premises')
     const pharmacistPath=await upload(pharmacistFile,'pharmacist')
     const stampPath=await upload(stampFile,'stamp')
     const {error}=await db.from('verification_submissions').insert({organization_id:orgId,submitted_by:session.user.id,premises_license_number:premisesLicense,responsible_pharmacist_name:pharmacistName,responsible_pharmacist_license:pharmacistLicense,document_storage_paths:[premisesPath,pharmacistPath],specimen_stamp_storage_path:stampPath})
     if(error)throw error
     notify('Verification package submitted securely for Tuuza review.')
     setPremisesFile(null);setPharmacistFile(null);setStampFile(null)
     await refresh()
   }catch(error:any){
     if(uploaded.length)await db.storage.from('verification-documents').remove(uploaded)
     notify('Verification submission failed: '+error.message)
   }finally{setBusy(false)}
 }
 const addStaff = async(e:React.FormEvent)=>{
   e.preventDefault()
   const {error}=await db.rpc('add_org_member_by_email',{p_organization_id:orgId,p_email:staffEmail,p_role:staffRole})
   if(error)notify(error.message);else{notify('Staff member added to this business.');setStaffEmail('');await refresh()}
 }
 const reviewSubmission = async(id:string,decision:'approved'|'rejected')=>{
   const notes=window.prompt('Internal review notes (optional)')||null
   const {error}=await db.rpc('review_verification_submission',{p_submission_id:id,p_decision:decision,...(notes?{p_notes:notes}:{})})
   if(error)notify(error.message);else{notify('Verification decision saved.');await refresh();await loadWorkspace(session.user.id)}
 }
 const publishAnnouncement = async(e:React.FormEvent)=>{
   e.preventDefault()
   const {error}=await db.from('product_announcements').insert({wholesaler_organization_id:orgId,title:announcementTitle,body:announcementBody,status:'published',created_by:session.user.id})
   if(error)notify(error.message);else{notify('Product announcement published to verified pharmacies.');setAnnouncementTitle('');setAnnouncementBody('');await refresh()}
 }
 const medicineCategories=useMemo(()=>Array.from(new Set(medicines.map(m=>medicineBrowseCategory(m)))).sort((a,b)=>a==='Category mapping pending'?1:b==='Category mapping pending'?-1:a.localeCompare(b)),[medicines])
 const filteredMedicines=useMemo(()=>medicines.filter(m=>(classFilter==='all'||medicineBrowseCategory(m)===classFilter)&&[m.generic_name,m.brand_name,m.strength,m.dosage_form,m.manufacturer,m.medlineplus_drug_name,medicineBrowseCategory(m)].join(' ').toLowerCase().includes(query.toLowerCase())),[medicines,query,classFilter])
 const visibleMedicines=useMemo(()=>filteredMedicines.slice(0,catalogPage*36),[filteredMedicines,catalogPage])
 const groupedMedicines=useMemo(()=>{const groups=new Map<string,any[]>();for(const medicine of visibleMedicines){const name=medicineBrowseCategory(medicine);groups.set(name,[...(groups.get(name)||[]),medicine])}return Array.from(groups.entries()).sort(([a],[b])=>a==='Category mapping pending'?1:b==='Category mapping pending'?-1:a.localeCompare(b)).map(([name,items])=>({name,items}))},[visibleMedicines])
 useEffect(()=>{setCatalogPage(1)},[query,classFilter])
 const addCatalogueMedicine=(medicine:any)=>{
   if(!canBuy){notify('Only verified pharmacies with procurement permission can order.');return}
   const quantity=Number(purchaseQuantities[medicine.id]||displayOffer(medicine)?.minimum_order_quantity||1)
   const candidates=offers.filter(o=>o.medicine?.id===medicine.id).map(o=>({
     id:o.id,unitPrice:Number(o.unit_price),currency:o.currency,availableQuantity:o.available_quantity,
     minimumOrderQuantity:o.minimum_order_quantity,availabilityStatus:o.availability_status,
     expiresOn:o.expires_on,wholesaler:o.wholesaler,
   }))
   const selected=selectBestSingleSupplier(candidates,quantity)
   if(!selected){
     const available=offers.filter(o=>o.medicine?.id===medicine.id&&['available','limited'].includes(o.availability_status)&&(!o.expires_on||o.expires_on>=new Date().toISOString().slice(0,10)))
     const maxStock=available.reduce((max,o)=>Math.max(max,o.available_quantity),0)
     const minQty=available.length?Math.min(...available.map(o=>o.minimum_order_quantity)):null
     notify(available.length?'No single wholesaler can fulfil '+quantity+'. Best single-store stock is '+maxStock+'; minimum order starts at '+minQty+'.':'No wholesaler currently lists this medicine. It remains in the catalogue but cannot be ordered yet.')
     return
   }
   const offer=offers.find(o=>o.id===selected.offer.id)
   if(!offer)return
   setCart(previous=>[...previous.filter(line=>line.offer.medicine?.id!==medicine.id),{offer,quantity}])
   notify('Added '+(medicine.brand_name||medicine.generic_name)+'. Best eligible supplier: '+offer.wholesaler?.name+'.')
 }
 const displayOffer=(medicine:any)=>{
   const candidates=offers.filter(o=>o.medicine?.id===medicine.id&&['available','limited'].includes(o.availability_status)&&(!o.expires_on||o.expires_on>=new Date().toISOString().slice(0,10))&&o.available_quantity>=o.minimum_order_quantity)
   return candidates.sort((a,b)=>(a.currency==='RWF'?0:1)-(b.currency==='RWF'?0:1)||Number(a.unit_price)-Number(b.unit_price))[0]
 }

 if(!session)return <div className="tu-auth"><div className="tu-auth-brand"><div className="tu-logo">T</div><span>TUUZA</span></div><div className="tu-auth-card"><div className="tu-kicker">RWANDA'S PHARMACEUTICAL MARKETPLACE</div>{otpPending?<><h1>Check your email<i>.</i></h1><p>We sent a six-digit confirmation code to <b>{email}</b>. Enter the code to verify your email and activate your Tuuza account.</p><form onSubmit={verifyEmailOtp}><label>Email confirmation code<input required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,8}" maxLength={8} value={emailOtp} onChange={e=>setEmailOtp(e.target.value)} placeholder="000000" aria-label="Six-digit email confirmation code"/></label><button className="tu-primary" disabled={busy}>{busy?'Verifying…':'Verify email'}</button></form><div className="tu-auth-switch"><button disabled={busy} onClick={resendEmailOtp}>Resend code</button><span> · </span><button disabled={busy} onClick={()=>{setOtpPending(false);setEmailOtp('');setAuthMode('signin')}}>Back to sign in</button></div></>:<><h1>{authMode==='signin'?'Welcome back':'Create your account'}<i>.</i></h1><p>Connect verified pharmacies and pharmaceutical wholesalers in one trusted procurement workspace.</p><form onSubmit={authMode==='signin'?signIn:signUp}>{authMode==='signup'&&<label>Full name<input required value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Your full name"/></label>}<label>Work email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="name@business.com"/></label><label>Password<input type="password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters"/></label><button className="tu-primary" disabled={busy}>{busy?'Please wait…':authMode==='signin'?'Sign in':'Create account'}</button></form><div className="tu-auth-switch">{authMode==='signin'?'New to Tuuza?':'Already have an account?'} <button onClick={()=>setAuthMode(authMode==='signin'?'signup':'signin')}>{authMode==='signin'?'Create an account':'Sign in'}</button></div></>}<div className="tu-auth-foot"><ShieldCheck size={15}/> Business verification is performed by Tuuza and does not imply regulatory endorsement.</div></div>{message&&<div className="tu-toast">{message}</div>}</div>

 if(!memberships.length)return <div className="tu-auth"><div className="tu-auth-brand"><div className="tu-logo">T</div><span>TUUZA</span></div><div className="tu-auth-card tu-org-card"><div className="tu-kicker">BUSINESS ONBOARDING</div><h1>Set up your workspace<i>.</i></h1><p>Register the pharmacy or wholesaler business that you represent. You can add staff and configure access after setup.</p><form onSubmit={createOrg}><label>Business name<input required value={orgName} onChange={e=>setOrgName(e.target.value)} placeholder="Registered or trading name"/></label><label>Business type<select value={orgType} onChange={e=>setOrgType(e.target.value as any)}><option value="pharmacy">Retail pharmacy</option><option value="wholesaler">Pharmaceutical wholesaler / distributor</option></select></label><label>Registration number<input value={registrationNo} onChange={e=>setRegistrationNo(e.target.value)} placeholder="Business registration / licence reference"/></label><label>Business email<input type="email" value={businessEmail} onChange={e=>setBusinessEmail(e.target.value)} placeholder={email}/></label><label>Phone<input value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+250…"/></label><label>District<input required value={district} onChange={e=>setDistrict(e.target.value)}/></label><label>Business address<input value={address} onChange={e=>setAddress(e.target.value)}/></label><button className="tu-primary" disabled={busy}>{busy?'Creating workspace…':'Create business workspace'}</button></form><button className="tu-link" onClick={signOut}>Sign out</button></div>{message&&<div className="tu-toast">{message}</div>}</div>

 const nav=[['Overview',Store],['Marketplace',Package],['Orders',ClipboardList],['Announcements',Megaphone],['Verification',ShieldCheck],['Team',Users],...(isPlatformAdmin?[['Platform review',ShieldCheck] as const]:[]),...((isPlatformAdmin||canReviewMedicine)?[['Medicine review',BookOpen] as const]:[]),...(isPlatformAdmin?[['Pharmaceutical Intelligence',BrainCircuit] as const,['MedlinePlus directory',BookOpen] as const]:[])] as const
 const sidebar=<><div className="tu-side-brand"><div className="tu-logo">T</div><div><b>TUUZA</b><small>PHARMACEUTICAL MARKETPLACE</small></div></div><div className="tu-workspace-label">YOUR WORKSPACE</div><div className="tu-org-switch"><Building2 size={16}/><select value={orgId} onChange={e=>setOrgId(e.target.value)}>{memberships.map(m=><option key={m.id} value={m.organizations.id}>{m.organizations.name}</option>)}</select></div><nav>{nav.map(([name,Icon])=><button key={name} className={tab===name?'active':''} onClick={()=>{setTab(name);setMobileNav(false)}}><Icon size={18}/>{name}{name==='Orders'&&<span>{orders.length}</span>}</button>)}</nav><div className="tu-side-bottom"><div className="tu-verified-card"><ShieldCheck size={18}/><b>{activeOrg?.verification_status==='verified'?'Tuuza Verified':'Verification pending'}</b><p>{activeOrg?.verification_status==='verified'?'Your business has passed Tuuza’s review.':'Complete the review to access protected marketplace features.'}</p><button onClick={()=>setTab('Verification')}>View status →</button></div><button className="tu-signout" onClick={signOut}><LogOut size={17}/> Sign out</button></div></>
 return <div className="tu-app"><aside className={'tu-sidebar '+(mobileNav?'open':'')}>{sidebar}</aside>{mobileNav&&<button className="tu-scrim" onClick={()=>setMobileNav(false)} aria-label="Close menu"/>}<main className="tu-main"><header className="tu-topbar"><button className="tu-mobile-toggle" onClick={()=>setMobileNav(true)}><Menu/></button><div><small>BUSINESS WORKSPACE</small><b>{tab}</b></div><div className="tu-top-right"><span className="tu-live"><i/> Live workspace</span><span className="tu-user">{session.user.email?.slice(0,1).toUpperCase()}</span><span className="tu-user-email">{session.user.email}</span></div></header>
 <div className="tu-content">
 {tab==='Overview'&&<><div className="tu-heading"><div><div className="tu-kicker">YOUR BUSINESS AT A GLANCE</div><h1>Good to see you<span>.</span></h1><p>Manage procurement, supplier relationships and your business workspace.</p></div><div className="tu-status-chip"><span className={activeOrg?.verification_status==='verified'?'green':'amber'}/>{statusLabel(activeOrg?.verification_status||'pending')} business</div></div><div className="tu-stat-grid"><div><span>Open orders</span><b>{orders.filter(o=>!['delivered','rejected','cancelled'].includes(o.status)).length}</b><small>Across your workspace</small></div><div><span>Marketplace offers</span><b>{offers.length}</b><small>Live supplier listings</small></div><div><span>Team members</span><b>{members.length||memberships.length}</b><small>People with access</small></div><div><span>Verification</span><b>{statusLabel(activeOrg?.verification_status||'pending')}</b><small>Tuuza business review</small></div></div><section className="tu-ai-standards"><div className="tu-ai-standards-head"><div><span className="tu-kicker">PHARMACEUTICAL INTELLIGENCE</span><h2>AI-assisted catalogue. Clear evidence labels.</h2><p>Every medicine record shows what has—and has not—been checked. AI output is never presented as pharmacist approval.</p></div><span className="tu-ai-orbit"><BrainCircuit size={23}/></span></div><div className="tu-ai-standards-grid"><div><span className="tu-ai-dot draft"/><b>AI-generated</b><small>Draft or incomplete evidence · withheld from clinical view</small></div><div><span className="tu-ai-dot evidence"/><b>Evidence checked</b><small>Automated source checks passed · not pharmacist approved</small></div><div><span className="tu-ai-dot human"/><b>Pharmacist reviewed</b><small>Separate authorised human review record</small></div></div></section><div className="tu-section-head"><div><h2>Recent orders</h2><p>Latest activity across your business</p></div><button className="tu-outline" onClick={()=>setTab('Orders')}>View all orders →</button></div><OrderTable orders={orders.slice(0,6)} orgId={orgId} role={activeMembership?.role} onStatus={updateOrder} onPay={payDemo}/><div className="tu-info-banner"><ShieldCheck/><div><b>Trusted business network</b><p>Only businesses that pass Tuuza’s internal review receive the Tuuza Verified status. This is not a Rwanda FDA certification or endorsement.</p></div></div></>}
 {tab==='Marketplace'&&<><div className="tu-shop-hero"><div><div className="tu-kicker">PHARMACY PROCUREMENT · RWANDA</div><h1>Everything your pharmacy needs<span>.</span></h1><p>Build one purchase order across medicine categories. Tuuza checks participating wholesalers and selects the best eligible supply offer for each item.</p><div className="tu-shop-hero-actions"><button className="tu-primary" onClick={()=>{setQuery('');setClassFilter('all')}}><Plus size={16}/> Start a purchase order</button><span><ShieldCheck size={15}/> Verified pharmacy purchasing</span></div></div><div className="tu-shop-hero-art"><div className="tu-shop-art-circle"><PackageSearch size={42}/></div><div className="tu-shop-art-pill">{medicines.length.toLocaleString()} catalogue products</div><div className="tu-shop-art-note">One basket · multiple wholesalers</div></div></div>{!isPharmacy&&<div className="tu-info-banner"><AlertTriangle/><div><b>Buyer access is for verified pharmacies.</b><p>Wholesalers can publish offers and review incoming orders from this workspace.</p></div></div>}{canSell&&<form className="tu-inline-form" onSubmit={publishOffer}><b>Publish a supplier offer</b><select required value={offerMedicine} onChange={e=>setOfferMedicine(e.target.value)}><option value="">Choose medicine</option>{medicines.map(m=><option key={m.id} value={m.id}>{m.brand_name||m.generic_name} · {m.strength}</option>)}</select><input required type="number" min="0" step="1" value={offerPrice} onChange={e=>setOfferPrice(e.target.value)} placeholder="Unit price (RWF)"/><input required type="number" min="0" value={offerQty} onChange={e=>setOfferQty(e.target.value)} placeholder="Stock"/><input required type="number" min="1" value={offerMin} onChange={e=>setOfferMin(e.target.value)} placeholder="Min. qty"/><button className="tu-primary tu-small" disabled={!offerMedicine}>Publish offer</button></form>}<div className="tu-shop-toolbar"><div className="tu-search"><Search/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search generic name, Rwanda brand, strength or form…"/><span>{filteredMedicines.length.toLocaleString()} products</span></div><div className="tu-shop-trust"><span><CheckCircle size={14}/> Supplier stock checked</span><span><Truck size={14}/> Multi-wholesaler sourcing</span></div></div><div className="tu-shop-layout"><aside className="tu-category-rail"><div className="tu-category-rail-title">Shop by category</div><button className={classFilter==='all'?'active':''} onClick={()=>setClassFilter('all')}><Package size={16}/> All medicines <span>{medicines.length}</span></button>{medicineCategories.map(name=><button key={name} className={classFilter===name?'active':''} onClick={()=>setClassFilter(name)}><span className="tu-category-icon"><PackageSearch size={15}/></span>{name}<span>{medicines.filter(m=>medicineBrowseCategory(m)===name).length}</span></button>)}<div className="tu-category-source"><b>Classification source</b><p>MedlinePlus drug-directory matching is shown where verified. Unmatched records remain in a separate pending category rather than receiving guessed classifications.</p><a href="https://medlineplus.gov/druginfo/meds/index.html" target="_blank" rel="noreferrer">MedlinePlus Drugs A–Z <ChevronRight size={12}/></a></div></aside><div className="tu-shop-products">{groupedMedicines.map(group=><section className="tu-shop-category" key={group.name}><div className="tu-shop-category-head"><div><span className="tu-kicker">MEDICINE CATEGORY</span><h2>{group.name}</h2></div><span>{group.items.length} products</span></div><div className="tu-product-grid">{group.items.map(medicine=>{const best=displayOffer(medicine);const supplierCount=new Set(offers.filter(o=>o.medicine?.id===medicine.id&&['available','limited'].includes(o.availability_status)&&(!o.expires_on||o.expires_on>=new Date().toISOString().slice(0,10))).map(o=>o.wholesaler?.id)).size;const pub=getMedicinePublicationLabel({aiStatus:medicine.ai_classification_status,informationReviewedAt:medicine.information_reviewed_at});return <article className="tu-product-card" key={medicine.id}><div className="tu-product-visual"><span className="tu-product-form">{medicine.dosage_form||'Medicine'}</span><PackageSearch size={30}/><span className="tu-product-availability">{best?'Available':'Not listed by suppliers'}</span></div><div className="tu-product-content"><div className="tu-product-brand">{medicine.brand_name||medicine.generic_name}</div><h3>{medicine.generic_name}</h3><p>{[medicine.strength,medicine.dosage_form,medicine.pack_description].filter(Boolean).join(' · ')||'Product specifications not recorded'}</p><div className="tu-product-tags"><span>{medicine.registration_status==='verified'?'Registration verified':'Registration not verified'}</span><span className={'tu-ai-publication-badge '+pub.tone}>{pub.label}</span><span className="tu-ai-category-label">{medicine.medlineplus_category_status==='ai_classified'?'AI browse category · '+medicine.medlineplus_category:'MedlinePlus category pending'}</span></div><div className="tu-product-supply">{best?<><div><small>Best listed price</small><b>{money(best.unit_price,best.currency)} <small>/ unit</small></b></div><span>{supplierCount} wholesaler{supplierCount===1?'':'s'}</span></>:<span className="tu-no-stock">No current supplier offer</span>}</div>{canBuy&&<div className="tu-product-buy"><label>Quantity<input type="number" min="1" value={purchaseQuantities[medicine.id]||String(best?.minimum_order_quantity||1)} onChange={e=>setPurchaseQuantities(previous=>({...previous,[medicine.id]:e.target.value}))}/></label><button disabled={!best||busy} onClick={()=>addCatalogueMedicine(medicine)}><Plus size={15}/> Add to PO</button></div>}<button className="tu-product-details" onClick={()=>setSelectedMedicine(medicine)}>Product details <ChevronRight size={14}/></button></div></article>})}</div></section>)}{filteredMedicines.length>visibleMedicines.length&&<button className="tu-load-more" onClick={()=>setCatalogPage(page=>page+1)}>Load more medicines ({(filteredMedicines.length-visibleMedicines.length).toLocaleString()} remaining)</button>}{filteredMedicines.length===0&&<div className="tu-empty"><Package/><h3>No medicines found</h3><p>Try another medicine name, brand, strength or category.</p></div>}</div><aside className="tu-po-summary"><div className="tu-po-summary-head"><span><ShoppingCart size={17}/> PURCHASE ORDER</span><b>{cart.length} items</b></div><h2>Your procurement list</h2><p>Selected products are matched to the lowest-priced eligible wholesaler that can fulfil each line in full.</p>{cart.length?<><div className="tu-po-lines">{cart.map(line=><div className="tu-po-line" key={line.offer.id}><div><b>{line.offer.medicine?.brand_name||line.offer.medicine?.generic_name}</b><small>{line.offer.wholesaler?.name} · {line.quantity} × {money(line.offer.unit_price,line.offer.currency)}</small></div><strong>{money(line.quantity*line.offer.unit_price,line.offer.currency)}</strong><button onClick={()=>removeCartLine(line.offer.id)}>Remove</button></div>)}</div><div className="tu-po-supplier-groups">{cartGroups.map(group=><div key={group.key}><span>{cart.find(line=>line.offer.wholesaler.id===group.supplierId)?.offer.wholesaler.name||'Wholesaler'}</span><b>{money(group.subtotal,group.currency)}</b></div>)}</div><div className="tu-po-summary-foot"><small>{cartGroups.length} supplier order{cartGroups.length===1?'':'s'} · Stock is revalidated at checkout</small><button className="tu-primary" onClick={submitCart} disabled={busy}>{busy?'Checking availability…':'Review & checkout'} <ChevronRight size={16}/></button><button className="tu-clear-cart" onClick={()=>setCart([])} disabled={busy}>Clear purchase order</button></div></>:<div className="tu-po-empty"><ShoppingCart size={28}/><b>Your purchase order is empty</b><p>Choose medicines from any category. Tuuza will match each line with a suitable wholesaler.</p></div>}<div className="tu-po-assurance"><ShieldCheck size={15}/><span>Best eligible price selection uses current listed stock, minimum order quantity, expiry and currency.</span></div></aside></div></>}{tab==='MedlinePlus directory'&&isPlatformAdmin&&<><div className="tu-heading"><div><div className="tu-kicker">OFFICIAL DRUG INFORMATION DIRECTORY</div><h1>MedlinePlus source sync<span>.</span></h1><p>Import the official Drugs A–Z index, link exact generic-name matches to Tuuza's existing Rwanda catalogue, and leave brand aliases or ambiguous matches for review.</p></div></div><div className="tu-mi-banner"><BookOpen/><div><b>Source: MedlinePlus, National Library of Medicine</b><p>The directory supplies drug names and monograph links. It does not verify Rwanda product registration or wholesale stock, and its A–Z listing is not a formal pharmacological or ATC classification.</p><a href="https://medlineplus.gov/druginfo/meds/index.html" target="_blank" rel="noreferrer">Open MedlinePlus Drugs A–Z</a></div></div><section className="tu-panel tu-medlineplus-sync"><div><span className="tu-kicker">DIRECTORY IMPORT</span><h2>Sync one alphabetic page</h2><p>Each request will import one letter, cache drug-page names and links, then update only exact normalized generic-name matches. The importer and additive schema are prepared in this branch; activation is held until the database migration is approved and deployed.</p></div><div className="tu-medlineplus-controls"><label>Directory letter<select value={medlinePlusLetter} onChange={e=>setMedlinePlusLetter(e.target.value)}>{'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(letter=><option key={letter}>{letter}</option>)}</select></label><button className="tu-primary" onClick={syncMedlinePlusLetter} disabled={!medlinePlusReady||medlinePlusSyncing}>{medlinePlusSyncing?'Syncing…':'Sync letter '+medlinePlusLetter}</button><button className="tu-outline" onClick={classifyMedlinePlusBatch} disabled={!medlinePlusReady||medlinePlusClassifying}>{medlinePlusClassifying?'Classifying…':'AI classify next 5'}</button></div>{!medlinePlusReady&&<div className="tu-medlineplus-result tu-pending-activation"><AlertTriangle size={17}/><div><b>Source sync and AI classification are not activated.</b><small>Apply the additive MedlinePlus migration and deploy both Edge Functions to enable these controls. No live catalogue or production database changes have been made by this branch.</small></div></div>}{medlinePlusResult&&<div className="tu-medlineplus-result"><CheckCircle size={17}/><div><b>{medlinePlusResult.importedEntries} directory entries imported</b><small>{medlinePlusResult.exactMedicineMatchesUpdated} exact catalogue matches updated</small><a href={medlinePlusResult.sourcePage} target="_blank" rel="noreferrer">View source page</a></div></div>}{medlinePlusClassifyResult&&<div className="tu-medlineplus-result"><CheckCircle size={17}/><div><b>{medlinePlusClassifyResult.classified} categories published as AI-generated browse labels</b><small>{medlinePlusClassifyResult.needsReview} records need review · Processed {medlinePlusClassifyResult.processed}</small></div></div>}</section><div className="tu-info-banner"><ShieldCheck/><div><b>Conservative matching policy</b><p>Brand-name aliases, combination products, salts, route variants and fuzzy matches are not automatically treated as exact generic matches. They need review before classification or public display.</p></div></div></>}{tab==='Orders'&&<><div className="tu-heading"><div><div className="tu-kicker">PROCUREMENT WORKFLOW</div><h1>Orders<span>.</span></h1><p>Track purchase orders from submission through fulfilment and payment confirmation.</p></div></div><OrderTable orders={orders} orgId={orgId} role={activeMembership?.role} onStatus={updateOrder} onPay={payDemo}/></>}
 {tab==='Verification'&&<><div className="tu-heading"><div><div className="tu-kicker">BUSINESS TRUST & COMPLIANCE</div><h1>Business verification<span>.</span></h1><p>Submit business and responsible pharmacist details for Tuuza’s internal review.</p></div><div className="tu-status-chip"><span className={activeOrg?.verification_status==='verified'?'green':'amber'}/>{statusLabel(activeOrg?.verification_status||'pending')}</div></div><div className="tu-verification-grid"><div className="tu-panel"><h2>Verification checklist</h2><div className="tu-check-row"><CheckCircle2/><div><b>Business account</b><small>Created and linked to this workspace</small></div><span className="tu-pill done">Complete</span></div><div className="tu-check-row"><Clock3/><div><b>Premises / wholesale licence</b><small>Business licence details and supporting document</small></div><span className="tu-pill pending">Required</span></div><div className="tu-check-row"><Clock3/><div><b>Responsible pharmacist</b><small>Name and professional licence reference</small></div><span className="tu-pill pending">Required</span></div><div className="tu-check-row"><Clock3/><div><b>Specimen business stamp</b><small>For Tuuza operational identity checks</small></div><span className="tu-pill pending">Required</span></div><div className="tu-note">Tuuza Verified is an internal marketplace trust check only. It must not be represented as Rwanda FDA approval or a substitute for statutory licensing.</div></div>{canManage?<form className="tu-panel tu-verify-form" onSubmit={submitVerification}><h2>Submit verification package</h2><label>Premises / wholesale licence number<input required value={premisesLicense} onChange={e=>setPremisesLicense(e.target.value)}/></label><label>Responsible pharmacist full name<input required value={pharmacistName} onChange={e=>setPharmacistName(e.target.value)}/></label><label>Responsible pharmacist licence number<input required value={pharmacistLicense} onChange={e=>setPharmacistLicense(e.target.value)}/></label><label>Premises licence document<input required type="file" accept=".pdf,image/png,image/jpeg" onChange={e=>setPremisesFile(e.target.files?.[0]||null)}/></label><label>Responsible pharmacist licence document<input required type="file" accept=".pdf,image/png,image/jpeg" onChange={e=>setPharmacistFile(e.target.files?.[0]||null)}/></label><label>Specimen business stamp<input required type="file" accept="image/png,image/jpeg" onChange={e=>setStampFile(e.target.files?.[0]||null)}/></label><div className="tu-note">DEMO ONLY: upload synthetic sample documents, not real pharmacy licences, personal credentials or business stamps. Maximum 10 MB per file.</div><button className="tu-primary" disabled={busy}>{busy?'Uploading securely…':'Submit for review'}</button></form>:<div className="tu-panel"><h2>Verification submission</h2><p className="tu-help">Only the business owner or an administrator can submit verification documents. Ask an owner or admin to complete this step.</p></div>}</div></>}
 {tab==='Team'&&<><div className="tu-heading"><div><div className="tu-kicker">PEOPLE & PERMISSIONS</div><h1>Team access<span>.</span></h1><p>Give staff access to the right business functions with role-based permissions.</p></div></div><div className="tu-panel tu-team-add"><h2>Add a team member</h2><form onSubmit={addStaff}><input type="email" required value={staffEmail} onChange={e=>setStaffEmail(e.target.value)} placeholder="Staff member's Tuuza account email"/><select value={staffRole} onChange={e=>setStaffRole(e.target.value)}>{roles.map(r=><option key={r} value={r}>{statusLabel(r)}</option>)}</select><button className="tu-primary" disabled={!canManage}>Add staff member</button></form><p className="tu-help">The staff member must create a Tuuza account with this email before being added. Only owners and admins can manage team access.</p></div><div className="tu-panel"><h2>Current team</h2>{members.map(m=><div className="tu-member-row" key={m.id}><div className="tu-user">{(m.profiles?.full_name||'U').slice(0,1).toUpperCase()}</div><div><b>{m.profiles?.full_name||m.user_id}</b><small>{m.user_id}</small></div><span className="tu-pill">{statusLabel(m.role)}</span></div>)}{!members.length&&<p className="tu-help">Team member details will appear here after the first staff account is added.</p>}</div></>}
 {tab==='Medicine review'&&(isPlatformAdmin||canReviewMedicine)&&<><div className="tu-heading"><div><div className="tu-kicker">CLINICAL CATALOGUE GOVERNANCE</div><h1>Medicine review<span>.</span></h1><p>Maintain sourced, reviewed medicine information for the shared catalogue.</p></div></div><MedicineReviewWorkspace isPlatformAdmin={isPlatformAdmin} onNotify={notify}/></>}
 {tab==='Pharmaceutical Intelligence'&&isPlatformAdmin&&<><div className="tu-heading"><div><div className="tu-kicker">AUTONOMOUS MEDICINE KNOWLEDGE ENGINE</div><h1>Pharmaceutical Intelligence<span>.</span></h1><p>Automate classification and source-grounded catalogue enrichment with evidence gates and complete audit history.</p></div></div><MedicineIntelligenceWorkspace onNotify={notify}/></>}
 {tab==='Platform review'&&isPlatformAdmin&&<><div className="tu-heading"><div><div className="tu-kicker">INTERNAL TRUST OPERATIONS</div><h1>Verification review<span>.</span></h1><p>Review business submissions and approve or reject Tuuza marketplace access.</p></div></div>{reviewQueue.map(item=><article className="tu-panel tu-review-card" key={item.id}><div className="tu-review-head"><div><span className="tu-offer-tag">{statusLabel(item.organizations?.organization_type||'business')}</span><h2>{item.organizations?.name||'Business submission'}</h2><p>Submitted {new Date(item.submitted_at).toLocaleString()} · {statusLabel(item.review_status)}</p></div><span className="tu-pill pending">{statusLabel(item.review_status)}</span></div><div className="tu-review-details"><div><small>Premises licence</small><b>{item.premises_license_number}</b></div><div><small>Responsible pharmacist</small><b>{item.responsible_pharmacist_name}</b></div><div><small>Professional licence</small><b>{item.responsible_pharmacist_license}</b></div></div><div className="tu-doc-links">{[...(item.document_storage_paths||[]),item.specimen_stamp_storage_path].filter(Boolean).map((path:string,index:number)=><button key={path} onClick={async()=>{const {data,error}=await db.storage.from('verification-documents').createSignedUrl(path,300);if(error)notify(error.message);else window.open(data.signedUrl,'_blank','noopener,noreferrer')}}>View {index===0?'premises licence':index===1?'pharmacist licence':'specimen stamp'} ↗</button>)}</div><div className="tu-review-actions"><button onClick={()=>reviewSubmission(item.id,'rejected')}>Reject submission</button><button onClick={()=>reviewSubmission(item.id,'approved')}>Approve & verify business</button></div></article>)}{!reviewQueue.length&&<div className="tu-empty"><ShieldCheck/><h3>No verification submissions</h3><p>New pharmacy and wholesaler submissions will appear here.</p></div>}</>}
 {tab==='Announcements'&&<><div className="tu-heading"><div><div className="tu-kicker">PRODUCT NEWS & PROMOTION</div><h1>Announcements<span>.</span></h1><p>Wholesalers can share new product introductions and supply updates with verified pharmacies.</p></div></div>{canSell&&<form className="tu-panel tu-announce-form" onSubmit={publishAnnouncement}><h2>Publish an announcement</h2><label>Announcement title<input required value={announcementTitle} onChange={e=>setAnnouncementTitle(e.target.value)}/></label><label>Product information / announcement<textarea required rows={4} value={announcementBody} onChange={e=>setAnnouncementBody(e.target.value)}/></label><button className="tu-primary">Publish announcement</button></form>}<div className="tu-announcements">{announcements.map(a=><article className="tu-panel" key={a.id}><span className="tu-offer-tag">{a.wholesaler?.name||'SUPPLIER UPDATE'}</span><h3>{a.title}</h3><p>{a.body}</p><small>{a.medicine?.brand_name||a.medicine?.generic_name||'Product update'}</small></article>)}{!announcements.length&&<div className="tu-empty"><Megaphone/><h3>No announcements yet</h3><p>Published product updates will appear here.</p></div>}</div></>}
 </div><footer className="tu-footer"><span>© {new Date().getFullYear()} TUUZA</span><span>Secure business marketplace · Internal verification only</span></footer></main>{message&&<div className="tu-toast">{message}</div>}</div>
}

function OrderTable({orders,orgId,role,onStatus,onPay}:{orders:Order[];orgId:string;role?:string;onStatus:(id:string,status:string)=>void;onPay:(order:Order)=>void}){
 if(!orders.length)return <div className="tu-empty"><ClipboardList/><h3>No orders yet</h3><p>Orders placed by your pharmacy or sent to your wholesaler will appear here.</p></div>
 return <div className="tu-table-wrap"><table className="tu-table"><thead><tr><th>Order</th><th>Buyer</th><th>Supplier</th><th>Amount</th><th>Order status</th><th>Payment</th><th>Actions</th></tr></thead><tbody>{orders.map(o=>{const buyer=o.buyer?.id===orgId;const seller=o.seller?.id===orgId;return <tr key={o.id}><td><b>#{o.order_number}</b><small>{new Date(o.created_at).toLocaleDateString()}</small></td><td>{o.buyer?.name||'—'}</td><td>{o.seller?.name||'—'}</td><td><b>{money(o.total,o.currency)}</b></td><td><span className="tu-pill">{statusLabel(o.status)}</span></td><td><span className={'tu-pill '+(o.payment_status==='paid'?'done':'pending')}>{statusLabel(o.payment_status)}</span></td><td><div className="tu-row-actions">{canRecordDemoPayment({side:buyer?'buyer':'seller',status:o.status,paymentStatus:o.payment_status,role})&&<button onClick={()=>onPay(o)}>Demo pay</button>}{seller&&o.status==='submitted'&&['owner','admin','sales'].includes(role||'')&&<><button onClick={()=>onStatus(o.id,'accepted')}>Accept</button><button onClick={()=>onStatus(o.id,'rejected')}>Reject</button></>}{seller&&o.status==='accepted'&&<button onClick={()=>onStatus(o.id,'processing')}>Process</button>}{seller&&o.status==='processing'&&<button onClick={()=>onStatus(o.id,'ready_for_dispatch')}>Ready</button>}{seller&&o.status==='ready_for_dispatch'&&<button onClick={()=>onStatus(o.id,'dispatched')}>Dispatch</button>}{seller&&o.status==='dispatched'&&<button onClick={()=>onStatus(o.id,'delivered')}>Delivered</button>}{canCancelOrder({side:buyer?'buyer':'seller',status:o.status,paymentStatus:o.payment_status,role})&&<button onClick={()=>onStatus(o.id,'cancelled')}>Cancel</button>}</div></td></tr>})}</tbody></table></div>
}
