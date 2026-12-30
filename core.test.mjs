import test from 'node:test';
import assert from 'node:assert/strict';
import {distanceKm,coordinates,classify,buildOverpass,normalizePlaces,geoCategories,normalizeGeoapify,categories,topics,normalizeHN,normalizeDEV,unify} from './core.mjs';
test('same coordinate has zero distance',()=>assert.equal(distanceKm(12,77,12,77),0));
test('one degree latitude approximately 111 km',()=>assert.ok(Math.abs(distanceKm(0,0,1,0)-111.2)<.2));
test('coordinates reject blank and invalid',()=>{for(const x of [null,'','abc',91])assert.throws(()=>coordinates(x,0))});
test('valid coordinates include zero',()=>assert.deepEqual(coordinates('0','0'),[0,0]));
test('natural language category pharmacy',()=>assert.equal(classify('pharmacies near me').category[1],'pharmacy'));
test('search query handles literal name and escape',()=>{const q=buildOverpass('a.*"b',0,0,1000);assert.ok(q.includes('["name"~'));assert.ok(q.includes('\\\\.'));assert.ok(q.includes('\\"'))});
test('empty search rejected',()=>assert.throws(()=>buildOverpass('near me',0,0,1000)));
test('sort and filter places by actual radius',()=>{const point=(id,lat)=>({type:'node',id,lat,lon:0,tags:{name:'place'+id}});assert.deepEqual(normalizePlaces({elements:[point(1,.005),point(2,.001),point(3,.1)]},0,0,1000).map(x=>x.id),['node/2','node/1'])});
test('malformed OSM data rejected',()=>assert.throws(()=>normalizePlaces({},0,0,1000)));
test('topics normalize and deduplicate',()=>assert.deepEqual(topics('latest #AI, AI react updates'),['ai','react']));
test('HN normalizes author and original link',()=>assert.equal(normalizeHN({hits:[{title:'Example',author:'demo',objectID:'42',created_at:'2026-12-29'}]})[0].url,'https://news.ycombinator.com/item?id=42'));
test('DEV rejects unsafe post URL',()=>assert.equal(normalizeDEV([{title:'x',user:{username:'x'},url:'javascript:alert(1)'}]).length,0));
test('unified feed filters old and sorts recent, deduplicates',()=>{const now=Date.parse('2026-12-30');const item=(id,date)=>({id,date});assert.deepEqual(unify([item('a','2026-12-27'),item('b','2026-12-29'),item('a','2026-12-27'),item('c','2026-10-01')],now).map(x=>x.id),['b','a'])});

test('all recognized categories have Geoapify mappings',()=>assert.ok(categories.every(c=>geoCategories[c[0]])));
const gf=(name,lat,id)=>({properties:{name,lat,lon:0,place_id:id,formatted:'Test address'}});
test('Geoapify normalizes, deduplicates, sorts and enforces radius',()=>{
 assert.deepEqual(normalizeGeoapify({features:[gf('A',.005,'A'),gf('B',.001,'B'),gf('A',.005,'A'),gf('C',.2,'C')]},0,0,1000,'cafe').map(x=>x.id),['B','A']);
});
test('Geoapify name matching excludes unrelated results',()=>assert.deepEqual(normalizeGeoapify({features:[gf('Cafe Coffee Day',.001,'1'),gf('Coffee Club',.001,'2')]},0,0,1000,'business','Cafe Coffee').map(x=>x.id),['1']));
test('Geoapify rejects broken payload',()=>assert.throws(()=>normalizeGeoapify({},0,0,1000)));
test('Geoapify accepts geometry coordinates when properties omit them',()=>assert.equal(normalizeGeoapify({features:[{properties:{name:'Test',place_id:'x'},geometry:{coordinates:[0,0]}}]},0,0,1000)[0].distance,0));
