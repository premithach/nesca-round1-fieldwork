
const cache=new Map(), pending=new Map();
let geoNext=0;
async function upstream(url,options={},ttl=120000) {
  const key=JSON.stringify([url,options.body]), cached=cache.get(key);
  if(cached&&Date.now()<cached.until)return cached.value;
  if(pending.has(key))return pending.get(key);
  const job=(async()=>{let r;try{r=await fetch(url,{...options,headers:{'User-Agent':'NESCA-Round1-Prototype/0.1 (low-volume assessment)','Accept':'application/json',...options.headers},signal:AbortSignal.timeout(25000)})}catch(e){throw Error('Provider unavailable or request timed out. Please retry later.')}
    if(!r.ok)throw Error('Provider returned HTTP '+r.status+'. Please retry later.');
    const value=await r.json();if(cache.size>=200)cache.delete(cache.keys().next().value);cache.set(key,{value,until:Date.now()+ttl});return value;})();
  pending.set(key,job);try{return await job}finally{pending.delete(key)}
}
const json=(_res,n,v)=>new Response(JSON.stringify(v),{status:n,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
const params=(base,obj)=>{const u=new URL(base);for(const [k,v] of Object.entries(obj))u.searchParams.set(k,v);return u.href};
const assets={'/':'index.html','/marketplace':'index.html','/feed':'index.html','/style.css':'style.css','/app.js':'app.js'};
export default {async fetch(req,env){
  const res=null;
  const config={overpass:env.OVERPASS_URL||'https://overpass-api.de/api/interpreter'};
  const u=new URL(req.url,'http://localhost'), p=u.searchParams;
  if(req.method!=='GET')return json(res,405,{error:'Method not allowed'});
  try {
    if(u.pathname==='/api/geocode'){
      const q=(p.get('q')||'').trim();if(q.length<2||q.length>120)return json(res,400,{error:'Enter a city or neighborhood (2–120 characters).'});
      if(env.GEOAPIFY_API_KEY){
        const data=await upstream(params('https://api.geoapify.com/v1/geocode/autocomplete',{text:q,limit:6,lang:'en',apiKey:env.GEOAPIFY_API_KEY}),{},3600000);
        return json(res,200,{locations:(data.features??[]).map(f=>({label:f.properties.formatted,lon:f.properties.lon,lat:f.properties.lat})).filter(f=>f.label&&Number.isFinite(f.lon)&&Number.isFinite(f.lat))});
      }
      // City-only fallback when no key is configured.
      if(Date.now()<geoNext)return json(res,429,{error:'Please wait a moment before searching again.'});geoNext=Date.now()+1100;
      const data=await upstream(params('https://geocoding-api.open-meteo.com/v1/search',{name:q,count:5,language:'en',format:'json'}),{},3600000);
      return json(res,200,{locations:(data.results??[]).map(f=>({label:[f.name,f.admin1,f.country].filter(Boolean).join(', '),lon:f.longitude,lat:f.latitude}))});
    }
    if(u.pathname==='/api/places'){
      let coords,query;const radius=Number(p.get('radius')??3000);
      try{coords=coordinates(p.get('lat'),p.get('lon'));if(!Number.isInteger(radius)||radius<500||radius>25000||radius%100!==0)throw Error('Select a radius from 0.5 to 25 km (1 decimal max).');query=buildOverpass(p.get('q')||'',...coords,radius)}catch(e){return json(res,400,{error:e.message})}
      // Geoapify is preferred for both category and named place search when configured.
      const classified=classify(p.get('q')||'');
      const category=classified.category?.[0],geoCategory=geoCategories[category];
      if(env.GEOAPIFY_API_KEY){
        const [lat,lon]=coords, common={filter:`circle:${lon},${lat},${radius}`,bias:`proximity:${lon},${lat}`,apiKey:env.GEOAPIFY_API_KEY};
        const result=geoCategory
          ? await upstream(params('https://api.geoapify.com/v2/places',{...common,categories:geoCategory,limit:50}),{},300000)
          : await upstream(params('https://api.geoapify.com/v1/geocode/search',{...common,text:classified.q,type:'amenity',limit:20}),{},300000);
        const places=normalizeGeoapify(result,lat,lon,radius,category||'business',geoCategory?'':classified.q);
        return json(res,200,{results:places,source:'Geoapify',sourceTimestamp:null});
      }
      const data=await upstream(config.overpass,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({data:query}).toString()},300000);
      return json(res,200,{results:normalizePlaces(data,...coords,radius),source:'OpenStreetMap',sourceTimestamp:data.osm3s?.timestamp_osm_base??null});
    }
    if(u.pathname==='/api/feed'){
      const terms=topics(p.get('q')||'');if(!terms.length)return json(res,400,{error:'Enter at least one keyword or tag.'});
      const providers=[
        ['Hacker News',async()=>normalizeHN(await upstream(params('https://hn.algolia.com/api/v1/search_by_date',{query:terms.join(' '),tags:'story',hitsPerPage:30})))],
        ['DEV Community',async()=>{const responses=await Promise.allSettled(terms.map(tag=>upstream(params('https://dev.to/api/articles',{tag,top:30,per_page:20}))));const ok=responses.filter(x=>x.status==='fulfilled');if(!ok.length)throw Error('DEV requests failed. Please try again.');return ok.flatMap(x=>normalizeDEV(x.value))}]
      ];
      const results=await Promise.allSettled(providers.map(([,fn])=>fn()));
      const sources=results.map((r,i)=>({name:providers[i][0],status:r.status==='fulfilled'?'ok':'error',error:r.status==='rejected'?r.reason.message:null}));
      const items=unify(results.flatMap(r=>r.status==='fulfilled'?r.value:[]));
      return json(res,sources.every(s=>s.status==='error')?502:200,{items,sources,windowDays:30});
    }
    if(u.pathname==='/api/health')return json(res,200,{status:'ok'});
    const file=assets[u.pathname];if(!file)return json(res,404,{error:'Not found'});
    return new Response(ASSETS[file],{headers:{'Content-Type':file.endsWith('.css')?'text/css; charset=utf-8':file.endsWith('.js')?'text/javascript; charset=utf-8':'text/html; charset=utf-8','X-Content-Type-Options':'nosniff'}});
  }catch(e){return json(res,502,{error:e.message||'Unexpected provider error.'})}
}};
