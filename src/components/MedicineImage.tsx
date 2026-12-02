import { useEffect, useState } from 'react'
import { ImageOff, Pill } from 'lucide-react'

type ImageResult = { url: string; title: string; license: string; artist: string; sourceUrl: string }
const memoryCache = new Map<string, ImageResult | null>()

function normalize(value: string) {
 return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}
function score(title: string, brand: string, generic: string) {
 const hay = normalize(title), b = normalize(brand), g = normalize(generic)
 let n = 0
 if (b.length > 2 && hay.includes(b)) n += 5
 const tokens = g.split(' ').filter(x => x.length > 3)
 for (const token of tokens) if (hay.includes(token)) n += 2
 if (/pack|box|bottle|medicine|tablet|capsule|drug/i.test(title)) n += 1
 if (/logo|diagram|structure|chemical|molecule|poster/i.test(title)) n -= 3
 return n
}
export default function MedicineImage({brand, generic, large=false}:{brand:string;generic:string;large?:boolean}) {
 const key = normalize(brand+' '+generic)
 const [result,setResult] = useState<ImageResult|null|undefined>(()=>memoryCache.get(key))
 const [failed,setFailed] = useState(false)
 useEffect(()=>{
  let alive=true
  if(memoryCache.has(key)){setResult(memoryCache.get(key));return}
  const cached=localStorage.getItem('tuuza-demo-image:'+key)
  if(cached){try{const parsed=JSON.parse(cached) as ImageResult;memoryCache.set(key,parsed);setResult(parsed);return}catch{}}
  const query = [brand, generic, 'medicine packaging'].filter(Boolean).join(' ')
  const url='https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch='+encodeURIComponent(query)+'&gsrnamespace=6&gsrlimit=8&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=600&format=json&origin=*'
  fetch(url).then(r=>r.json()).then(data=>{
   const pages=Object.values(data?.query?.pages||{}) as any[]
   const ranked=pages.map(page=>({page,score:score(page.title||'',brand,generic)})).sort((a,b)=>b.score-a.score)
   const chosen=ranked.find(x=>x.score>=3 && x.page.imageinfo?.[0]?.thumburl)
   const info=chosen?.page.imageinfo?.[0]
   const ext=info?.extmetadata||{}
   const license=String(ext.LicenseShortName?.value||'').trim(); const sourceUrl=String(info?.descriptionurl||''); const found:ImageResult|null=info&&license&&sourceUrl?{url:info.thumburl,title:chosen!.page.title,license,artist:String(ext.Artist?.value||'Wikimedia Commons contributor'),sourceUrl}:null
   memoryCache.set(key,found)
   try{localStorage.setItem('tuuza-demo-image:'+key,JSON.stringify(found))}catch{}
   if(alive)setResult(found)
  }).catch(()=>{memoryCache.set(key,null);if(alive)setResult(null)})
  return ()=>{alive=false}
 },[key,brand,generic])
 const [loaded,setLoaded]=useState(false)
 if(result?.url && !failed) return <div className={'mpl-med-image '+(large?'large':'')}><img src={result.url} alt={brand+' medicine image'} loading="lazy" onLoad={()=>setLoaded(true)} onError={()=>setFailed(true)}/>{loaded&&<span className="mpl-image-credit" title={result.title+' · '+result.license+' · '+result.artist+' · '+result.sourceUrl}>Commons · {result.license}</span>}</div>
 return <div className={'mpl-product-icon '+(large?'large':'')}>{result===undefined?<Pill size={large?34:22}/>:<ImageOff size={large?30:20}/>}</div>
}
