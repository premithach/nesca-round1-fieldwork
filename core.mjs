export const categories = [
  ['pharmacy', 'pharmacy', 'amenity', /\b(pharmac(?:y|ies)|chemist(?:s)?|medicine|medical store(?:s)?)\b/i],
  ['cafe','cafe','amenity',/\b(cafes?|coffee(?: shops?)?)\b/i],
  ['restaurant','restaurant','amenity',/\b(restaurants?|food|dining)\b/i],
  ['hospital','hospital','amenity',/\b(hospitals?)\b/i],
  ['clinic','clinic','amenity',/\b(clinics?|doctors?)\b/i],
  ['supermarket','supermarket','shop',/\b(supermarkets?|groceries|grocery)\b/i],
  ['bank','bank','amenity',/\b(banks?)\b/i],
  ['atm','atm','amenity',/\batms?\b/i],
  ['fuel','fuel','amenity',/\b(fuel|petrol|gas stations?)\b/i],
  ['hairdresser','hairdresser','shop',/\b(salons?|barbers?|hairdressers?)\b/i],
  ['gym','fitness_centre','leisure',/\b(gyms?|fitness)\b/i],
  ['bakery','bakery','shop',/\b(bakeries|bakery|baker)\b/i]
];
// Prefer the named business listing; use its original coordinate pin when details are missing.
function mapQuery(lat,lon,name='',address='') {
  const n=String(name||'').trim(), a=String(address||'').trim();
  const startsWithName=a.toLowerCase()===n.toLowerCase()||a.toLowerCase().startsWith(n.toLowerCase()+',');
  return n&&a?(startsWithName?a:n+', '+a):lat+','+lon;
}
export function mapUrl(lat,lon,name,address) {
  return "https://www.google.com/maps/search/?"+new URLSearchParams({api:"1",query:mapQuery(lat,lon,name,address)});
}
export function directionsUrl(lat,lon,name,address) {
  return "https://www.google.com/maps/dir/?"+new URLSearchParams({api:"1",destination:mapQuery(lat,lon,name,address)});
}
// Official Geoapify Places category identifiers.
export const geoCategories={
  pharmacy:'healthcare.pharmacy',cafe:'catering.cafe',restaurant:'catering.restaurant',
  hospital:'healthcare.hospital',clinic:'healthcare.clinic_or_praxis',
  supermarket:'commercial.supermarket',bank:'service.financial.bank',atm:'service.financial.atm',
  fuel:'service.vehicle.fuel',hairdresser:'service.beauty.hairdresser',
  gym:'sport.fitness.gym,sport.fitness.fitness_centre',bakery:'commercial.food_and_drink.bakery'
};
export function normalizeGeoapify(data,lat,lon,radius,category='business',namedQuery='') {
  if(!Array.isArray(data?.features))throw Error('Unexpected Geoapify response.');
  const seen=new Set();
  return data.features.flatMap(f=>{
    const t=f.properties??{},a=t.lat??f.geometry?.coordinates?.[1],b=t.lon??f.geometry?.coordinates?.[0];
    if(!Number.isFinite(a)||!Number.isFinite(b))return [];
    const distance=distanceKm(lat,lon,a,b);
    if(distance>radius/1000+.01)return [];
    const name=t.name||t.address_line1||'Unnamed '+category;
    // Named search must not silently return irrelevant street/locality results.
    if(namedQuery&&(!t.name||!namedQuery.toLowerCase().split(/\s+/).every(w=>name.toLowerCase().includes(w))))return [];
    const id=t.place_id||[name,a,b].join(':');
    if(seen.has(id))return [];seen.add(id);
    return [{id,name,category,distance,lat:a,lon:b,address:t.formatted||'',hours:t.datasource?.raw?.opening_hours??null,url:mapUrl(a,b,t.name,t.formatted),directionsUrl:directionsUrl(a,b,t.name,t.formatted)}];
  }).sort((a,b)=>a.distance-b.distance).slice(0,50);
}
export function distanceKm(a,b,c,d) {
  const rad = Math.PI/180, x = Math.sin((c-a)*rad/2)**2 + Math.cos(a*rad)*Math.cos(c*rad)*Math.sin((d-b)*rad/2)**2;
  return 6371*2*Math.asin(Math.sqrt(Math.min(1,x)));
}
export function coordinates(lat,lon) {
  if(lat===null||lon===null||String(lat).trim()===''||String(lon).trim()==='') throw Error('Latitude and longitude are required.');
  const a=Number(lat), b=Number(lon);
  if(!Number.isFinite(a)||!Number.isFinite(b)||Math.abs(a)>90||Math.abs(b)>180) throw Error('Invalid location coordinates.');
  return [a,b];
}
export function classify(input) {
  const q=input.trim().replace(/\b(?:near me|nearby|around me|find me|show me|looking for|please)\b/gi,'').trim();
  return {q, category:categories.find(x=>x[3].test(q))};
}
export function buildOverpass(input,lat,lon,radius) {
  const {q,category}=classify(input);
  if(!q || q.length>100) throw Error('Enter a search request of 1–100 characters.');
  const at=`(around:${radius},${lat},${lon})`;
  // Literal regex and Overpass string escaping; never insert arbitrary query fragments.
  const safe=q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/\\/g,'\\\\').replace(/"/g,'\\"');
  const filter=category ? `["${category[2]}"="${category[1]}"]` : `["name"~"${safe}",i]`;
  return `[out:json][timeout:20];nwr${at}${filter};out center 120;`;
}
export function normalizePlaces(data,lat,lon,radius) {
  if(!Array.isArray(data?.elements)) throw Error('Unexpected OpenStreetMap response.');
  const seen=new Set();
  return data.elements.flatMap(el=>{
    const t=el.tags??{}, a=el.lat??el.center?.lat,b=el.lon??el.center?.lon;
    if(!Number.isFinite(a)||!Number.isFinite(b)||!['node','way','relation'].includes(el.type)||!Number.isSafeInteger(el.id))return [];
    const distance=distanceKm(lat,lon,a,b);
    if(distance>radius/1000+0.01)return [];
    const category=t.amenity??t.shop??t.leisure??t.office??'business';
    const name=t.name??'Unnamed '+category.replaceAll('_',' ');
    const key=[name.toLowerCase(),a.toFixed(4),b.toFixed(4)].join('|');
    if(seen.has(key))return [];seen.add(key);
    const address=[t['addr:housenumber'],t['addr:street'],t['addr:city']].filter(Boolean).join(' ');
    return [{id:`${el.type}/${el.id}`,name,category,distance,lat:a,lon:b,address,hours:t.opening_hours??null,url:mapUrl(a,b,t.name,address),directionsUrl:directionsUrl(a,b,t.name,address)}];
  }).sort((a,b)=>a.distance-b.distance).slice(0,50);
}
export function topics(input) {
  return [...new Set(input.split(/[,\s]+/).map(x=>x.replace(/^#/,'').toLowerCase()).filter(x=>/^[a-z0-9][a-z0-9+-]{0,39}$/.test(x)&&!['latest','updates','news','about','the'].includes(x)))].slice(0,4);
}
const safeUrl=u=>{try{const a=new URL(u);return ['http:','https:'].includes(a.protocol)?a.href:null}catch{return null}};
export function normalizeHN(data) {
  if(!Array.isArray(data?.hits))throw Error('Unexpected Hacker News response.');
  return data.hits.filter(x=>x.title&&x.author&&/^\d+$/.test(x.objectID)).map(x=>({id:'hn:'+x.objectID,source:'Hacker News',title:x.title,creator:x.author,description:'',date:x.created_at,url:'https://news.ycombinator.com/item?id='+x.objectID,image:null}));
}
export function normalizeDEV(data) {
  if(!Array.isArray(data))throw Error('Unexpected DEV response.');
  return data.filter(x=>x.title&&x.user?.username&&safeUrl(x.url)).map(x=>({id:'dev:'+x.id,source:'DEV Community',title:x.title,creator:x.user.name||x.user.username,description:x.description??'',date:x.published_at,url:safeUrl(x.url),image:safeUrl(x.cover_image)}));
}
export function unify(items,now=Date.now()) {
  const seen=new Set();
  return items.filter(x=>{const time=Date.parse(x.date);if(!Number.isFinite(time)||time>now+300000||time<now-30*86400000||seen.has(x.id))return false;seen.add(x.id);return true;}).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).slice(0,80);
}
