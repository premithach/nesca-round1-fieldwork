import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './dist/server/index.js';
const call=(path)=>worker.fetch(new Request('https://fieldwork.test'+path),{});
test('Worker serves both application pages',async()=>{for(const path of ['/marketplace','/feed']){const res=await call(path);assert.equal(res.status,200);assert.match(await res.text(),/fieldwork/)}});
test('Worker validates input and health',async()=>{assert.equal((await call('/api/health')).status,200);assert.equal((await call('/api/places?lat=999&lon=0&q=cafe')).status,400);assert.equal((await call('/api/feed?q=')).status,400)});
test('Worker assets return appropriate content types',async()=>{assert.match((await call('/style.css')).headers.get('Content-Type'),/text\/css/);assert.match((await call('/app.js')).headers.get('Content-Type'),/javascript/)});
test('Worker rejects unknown routes and non-GET requests',async()=>{assert.equal((await call('/.env')).status,404);assert.equal((await worker.fetch(new Request('https://fieldwork.test/api/health',{method:'POST'}),{})).status,405)});
test('Location autocomplete rejects empty and one-character queries',async()=>{for(const q of ['','a','%20%20']) assert.equal((await call('/api/geocode?q='+q)).status,400)});
test('Autocomplete uses partial text with Geoapify and sanitizes results',async(t)=>{
  const fakeFetch=t.mock.method(globalThis,'fetch',async(url)=>{
    const u=new URL(url);
    assert.equal(u.pathname,'/v1/geocode/autocomplete');
    assert.equal(u.searchParams.get('text'),'Benga');
    assert.equal(u.searchParams.get('limit'),'6');
    return Response.json({features:[{properties:{formatted:'Bengaluru, Karnataka, India',lat:12.97,lon:77.59}},{properties:{formatted:'Invalid',lat:null,lon:null}}]})
  });
  const r=await worker.fetch(new Request('https://fieldwork.test/api/geocode?q=Benga'),{GEOAPIFY_API_KEY:'test-only'});
  assert.equal(r.status,200);
  assert.deepEqual(await r.json(),{locations:[{label:'Bengaluru, Karnataka, India',lat:12.97,lon:77.59}]});
  assert.equal(fakeFetch.mock.callCount(),1);
});
test('Autocomplete provider failure returns a readable JSON error',async(t)=>{
  t.mock.method(globalThis,'fetch',async()=>new Response('',{status:503}));
  const r=await worker.fetch(new Request('https://fieldwork.test/api/geocode?q=Hyd'),{GEOAPIFY_API_KEY:'test-only'});
  assert.equal(r.status,502);assert.match((await r.json()).error,/503/);
});

test('Custom radius validation rejects invalid, excessive, and fractional-meter inputs',async()=>{
  for(const r of ['','0','499','25001','NaN','Infinity','1000.5','1234','-1000']){
    const res=await call('/api/places?lat=12.97&lon=77.59&q=pharmacies&radius='+r);
    assert.equal(res.status,400,r);
  }
});
test('Supported custom and preset radii reach Geoapify with correct circle filters',async(t)=>{
  const radii=[500,1200,3000,10000,25000];let i=0;
  t.mock.method(globalThis,'fetch',async(url)=>{
    const u=new URL(url);assert.equal(u.searchParams.get('filter'),'circle:77.59,12.97,'+radii[i++]);return Response.json({features:[]})
  });
  for(const radius of radii){const res=await worker.fetch(new Request('https://fieldwork.test/api/places?lat=12.97&lon=77.59&q=pharmacies&radius='+radius),{GEOAPIFY_API_KEY:'test-only'});assert.equal(res.status,200);assert.deepEqual((await res.json()).results,[])}
  assert.equal(i,radii.length);
});

test('Both place providers link to named listings and consistent directions',async(t)=>{
  const lat=12.985,lon=77.583;
  t.mock.method(globalThis,'fetch',async(url)=>{
    const u=new URL(url);
    if(u.hostname==='api.geoapify.com')return Response.json({features:[{properties:{name:'Example pharmacy',formatted:'Example pharmacy, Main Road, Bengaluru',lat,lon,place_id:'map-test'}}]});
    return Response.json({elements:[{type:'node',id:1,lat,lon,tags:{name:'Example pharmacy',amenity:'pharmacy','addr:street':'Main Road','addr:city':'Bengaluru'}}]});
  });
  for(const env of [{GEOAPIFY_API_KEY:'test-map-only'},{}]){
    const r=await worker.fetch(new Request('https://fieldwork.test/api/places?lat=12.98&lon=77.58&q=pharmacies&radius=5000'),env);
    assert.equal(r.status,200);
    const {results}=await r.json();assert.equal(results.length,1);
    const map=new URL(results[0].url);assert.equal(map.origin,'https://www.google.com');assert.equal(map.pathname,'/maps/search/');assert.equal(map.searchParams.get('api'),'1');assert.match(map.searchParams.get('query'),/^Example pharmacy, Main Road/);assert.equal((map.searchParams.get('query').match(/Example pharmacy/g)||[]).length,1);const dir=new URL(results[0].directionsUrl);assert.equal(dir.pathname,'/maps/dir/');assert.equal(dir.searchParams.get('destination'),map.searchParams.get('query'));
  }
});

test('Radius must be explicitly selected',async()=>{
  const res=await call('/api/places?lat=12.97&lon=77.59&q=cafe');
  assert.equal(res.status,400);assert.match((await res.json()).error,/radius/i);
});

test('Map URLs fall back to a pin when business details are missing',async(t)=>{
  t.mock.method(globalThis,'fetch',async()=>Response.json({features:[{properties:{name:'Unknown address',lat:12.981,lon:77.581,place_id:'map-fallback'}}]}));
  const res=await worker.fetch(new Request('https://fieldwork.test/api/places?lat=12.98&lon=77.58&q=cafes&radius=3000'),{GEOAPIFY_API_KEY:'test-map-fallback'});
  assert.equal(res.status,200);const {results}=await res.json();assert.equal(new URL(results[0].url).searchParams.get('query'),'12.981,77.581');assert.equal(new URL(results[0].directionsUrl).searchParams.get('destination'),'12.981,77.581');
});
