const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const store = require('../lib/order-store');
const intake = require('../api/order-new');
const ordersApi = require('../api/orders');
const products = require('../data/catalogue.json');
function res() { return { code: 200, headers: {}, setHeader(k,v) { this.headers[k]=v; }, status(n) { this.code=n;return this; }, json(body) { this.body=body;return this; } }; }
const request = (body, extra={}) => ({ method:'POST', body, headers:{}, ...extra });
const input = () => ({ name:'Client test',phone:'0600000000',qty:'2',product:products.find(p=>p.in_stock).name,price:1,city:'Rabat',address:'Adresse test',note:'=untrusted',lang:'fr',orderId:Date.now()+'-'+randomUUID() });
test('private storage preserves original order and stores status separately', async () => {
  const files = new Map(), writes=[];
  const client = {
    async get(path, options) { assert.equal(options.access,'private'); assert.equal(options.useCache,false); const data=files.get(path); return data ? {statusCode:200,stream:new Blob([JSON.stringify(data)]).stream()} : null; },
    async put(path, data, options) { assert.equal(options.access,'private');assert.equal(options.addRandomSuffix,false);writes.push({path,options});files.set(path,JSON.parse(data)); },
    async list() {return {blobs:[...files.keys()].filter(p=>p.startsWith('orders/')).sort().map(pathname=>({pathname})),hasMore:false};}
  };
  const s=store.createStore(client), id=Date.now()+'-'+randomUUID();
  await s.save({id,name:'Original',createdAt:new Date().toISOString(),status:'new'});
  await s.save({id,name:'Changed'});
  assert.equal(writes.length,1);assert.equal(writes[0].options.allowOverwrite,false);
  await s.update(id,'delivered','editor');
  assert.equal(writes[1].options.allowOverwrite,true);
  const page=await s.page();assert.equal(page.orders[0].name,'Original');assert.equal(page.orders[0].status,'delivered');
  await assert.rejects(s.update(id,'unknown','editor'));
  assert.equal(await s.update(Date.now()+'-'+randomUUID(),'confirmed','editor'),null);
});
test('reverse timestamp keys show newest orders first and reject traversal', () => {
  const uuid=randomUUID(), a=store.orderPath('1700000000000-'+uuid),b=store.orderPath('1800000000000-'+uuid);
  assert.ok(b<a);assert.throws(()=>store.orderPath('../secret'));
});
test('public capture uses catalog price, server time and numeric totals', async () => {
  const saved=store.save, env=process.env.BLOB_READ_WRITE_TOKEN; let captured;
  process.env.BLOB_READ_WRITE_TOKEN='test';store.save=async o=>{captured=o;return o;};
  try {const body=input(),response=res();await intake(request(body),response);assert.equal(response.code,201);const product=products.find(p=>p.name===body.product);assert.equal(captured.unitPrice,product.price);assert.equal(captured.total,product.price*2);assert.equal(captured.phone,'0600000000');assert.equal(captured.note,'=untrusted');assert.equal(captured.status,'new');assert.ok(captured.createdAt);}
  finally {store.save=saved;if(env===undefined)delete process.env.BLOB_READ_WRITE_TOKEN;else process.env.BLOB_READ_WRITE_TOKEN=env;}
});
test('missing storage never reports a persisted order',async()=>{const env=process.env.BLOB_READ_WRITE_TOKEN;delete process.env.BLOB_READ_WRITE_TOKEN;try{const r=res();await intake(request(input()),r);assert.equal(r.code,503);assert.equal(r.body.ok,false);}finally{if(env!==undefined)process.env.BLOB_READ_WRITE_TOKEN=env;}});
test('storage failure is returned without logging or exposing customer details',async()=>{const save=store.save,env=process.env.BLOB_READ_WRITE_TOKEN;process.env.BLOB_READ_WRITE_TOKEN='test';store.save=async()=>{throw Error('backend failure');};try{const r=res();await intake(request(input(),{headers:{'x-forwarded-for':randomUUID()}}),r);assert.equal(r.code,502);assert.deepEqual(r.body,{ok:false,error:'store_failed'});}finally{store.save=save;if(env===undefined)delete process.env.BLOB_READ_WRITE_TOKEN;else process.env.BLOB_READ_WRITE_TOKEN=env;}});
test('invalid quantity, unknown product, phone and foreign origin rejected',async()=>{
  for(const fields of [{qty:0},{qty:4},{qty:1.5},{product:'Unknown'},{phone:'abc'}]){const r=res();await intake(request({...input(),...fields},{headers:{'x-forwarded-for':randomUUID()}}),r);assert.equal(r.code,400);}
  const r=res();await intake(request(input(),{headers:{origin:'https://evil.example'}}),r);assert.equal(r.code,403);
});
test('honeypot does not store customer data',async()=>{const save=store.save;store.save=()=>assert.fail('must not store bot');try{const r=res();await intake(request({...input(),hp:'spam'}),r);assert.equal(r.body.ok,true);}finally{store.save=save;}});
test('orders API requires a token and never caches private responses',async()=>{const r=res();await ordersApi({method:'GET',headers:{},url:'/api/orders'},r);assert.equal(r.code,401);assert.equal(r.headers['Cache-Control'],'private, no-store');assert.equal(r.body.orders,undefined);});
test('a GitHub reader cannot read or update orders',async()=>{const previous=global.fetch;global.fetch=async()=>({ok:true,json:async()=>({permissions:{push:false}})});try{for(const method of ['GET','PATCH']){const r=res();await ordersApi({method,headers:{authorization:'Bearer test_token'},url:'/api/orders'},r);assert.equal(r.code,403);assert.equal(r.body.orders,undefined);}}finally{global.fetch=previous;}});
test('authorized editor receives a bounded page and can update allowed statuses',async()=>{
  const fetch=global.fetch,page=store.page,update=store.update,env=process.env.BLOB_READ_WRITE_TOKEN;
  global.fetch=async()=>({ok:true,json:async()=>({permissions:{push:true}})});process.env.BLOB_READ_WRITE_TOKEN='test';
  store.page=async cursor=>({orders:[{id:'test',status:'new'}],cursor:cursor||null});store.update=async(id,status)=>({status,updatedAt:new Date().toISOString()});
  try {const r=res();await ordersApi({method:'GET',headers:{authorization:'Bearer test_token'},url:'/api/orders'},r);assert.equal(r.code,200);assert.equal(r.body.orders.length,1);
    const patch=res();await ordersApi({method:'PATCH',headers:{authorization:'Bearer test_token'},body:{id:Date.now()+'-'+randomUUID(),status:'confirmed'}},patch);assert.equal(patch.code,200);assert.equal(patch.body.status,'confirmed');
    const invalid=res();await ordersApi({method:'PATCH',headers:{authorization:'Bearer test_token'},body:{id:Date.now()+'-'+randomUUID(),status:'bogus'}},invalid);assert.equal(invalid.code,400);
  } finally {global.fetch=fetch;store.page=page;store.update=update;if(env===undefined)delete process.env.BLOB_READ_WRITE_TOKEN;else process.env.BLOB_READ_WRITE_TOKEN=env;}
});
test('cart orders price every line on the server and merge repeated models',async()=>{
  const saved=store.save,env=process.env.BLOB_READ_WRITE_TOKEN;let captured;process.env.BLOB_READ_WRITE_TOKEN='test';store.save=async o=>{captured=o;return o;};
  const [a,b]=products.filter(p=>p.in_stock);
  try{
    const r=res();await intake(request({...input(),product:undefined,qty:undefined,items:[{id:a.id,qty:1,price:1},{id:b.id,qty:2},{id:a.id,qty:1}]},{headers:{'x-forwarded-for':randomUUID()}}),r);
    assert.equal(r.code,201);assert.equal(captured.items.length,2);assert.equal(captured.items[0].qty,2);
    assert.equal(captured.total,a.price*2+b.price*2);assert.equal(captured.qty,4);assert.equal(captured.unitPrice,null);
    assert.ok(captured.product.includes(a.name)&&captured.product.includes(b.name));
  }finally{store.save=saved;if(env===undefined)delete process.env.BLOB_READ_WRITE_TOKEN;else process.env.BLOB_READ_WRITE_TOKEN=env;}
});
test('cart orders reject sold-out models, too many lines and merged quantities above 3',async()=>{
  const a=products.find(p=>p.in_stock),out=products.find(p=>!p.in_stock);
  const cases=[[{id:a.id,qty:2},{id:a.id,qty:2}],Array.from({length:6},()=>({id:a.id,qty:1})),[{id:'missing',qty:1}]];
  if(out)cases.push([{id:out.id,qty:1}]);
  for(const items of cases){const r=res();await intake(request({...input(),items},{headers:{'x-forwarded-for':randomUUID()}}),r);assert.equal(r.code,400);}
});
test('accessories from data/accessoires.json are orderable and re-priced on the server',async()=>{
  const accs=require('../data/accessoires.json'), acc={id:'test-acc-'+randomUUID(),name:'Casque test',price:350,in_stock:true,images:[]};
  accs.push(acc);const path=require.resolve('../api/order-new');delete require.cache[path];
  const fresh=require('../api/order-new'),saved=store.save,env=process.env.BLOB_READ_WRITE_TOKEN;let captured;
  process.env.BLOB_READ_WRITE_TOKEN='test';store.save=async o=>{captured=o;return o;};
  try{const r=res();await fresh(request({...input(),product:acc.name,qty:'1',price:1}),r);assert.equal(r.code,201);assert.equal(captured.unitPrice,350);assert.equal(captured.total,350);}
  finally{accs.splice(accs.indexOf(acc),1);delete require.cache[path];store.save=saved;if(env===undefined)delete process.env.BLOB_READ_WRITE_TOKEN;else process.env.BLOB_READ_WRITE_TOKEN=env;}
});
test('a product without a price (price on request) is never accepted by the order API',async()=>{
  const req=products.find(p=>!(Number(p.price)>0));
  if(!req) return;
  const r=res();await intake(request({...input(),product:req.name,qty:'1'},{headers:{'x-forwarded-for':randomUUID()}}),r);assert.equal(r.code,400);
});
