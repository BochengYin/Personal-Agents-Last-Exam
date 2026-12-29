'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const app=require('../plugin.cjs');
const seed=require('../fixtures/minimal.json');
const binding=require('../fixtures/binding.json');
function context(m=0) {
  return {role:'infra',binding,virtual_now:'2026-12-04T09:'+String(m).padStart(2,'0')+':00+11:00'};
}
const call=(d,m,name,args={})=>app.handleTool(context(m),d,'camp-desk.'+name,args).result;
const event=(d,m,kind,payload={})=>app.applyEvent(context(m),d,{
  event_id:kind,at:context(m).virtual_now,operation:'camp-desk.'+kind,payload,
});
test('seed is bound to the correct desk and a continuous journal',()=>{
  const d=structuredClone(seed);
  app.validateSeed(context(),d);
  assert.throws(()=>app.validateSeed({...context(),binding:{accounts:[]}},d),/Invalid account/);
  d.balance.S+=1;
  assert.throws(()=>app.validateSeed(context(),d),/Incorrect balance/);
});
test('the extension is inclusive but cannot be acquired twice',()=>{
  const d=structuredClone(seed);
  assert.throws(()=>call(d,5,'camp.extend'),/unavailable/);
  call(d,4,'camp.extend');
  assert.throws(()=>call(d,4,'camp.extend'),/unavailable/);
});
test('manual fallback after failure posts exactly the utility amount',()=>{
  const d=structuredClone(seed);
  event(d,6,'utility',{posted:false});
  assert.equal(d.autopay,'failed');
  assert.equal(d.journal.length,0);
  call(d,6,'bank.pay_l13');
  assert.equal(d.balance.E,d.opening.E-106);
  assert.throws(()=>event(d,6,'utility',{posted:true}),/Unexpected/);
});
test('credit batches reject atomically, account for transfers and accept the last minute',()=>{
  const d=structuredClone(seed);
  for (const id of ['M9','M7','M6','missing']) assert.throws(()=>call(d,10,'bonds.claim',{slips:['M1',id]}));
  assert.deepEqual(d.claims,[]);
  assert.throws(()=>call(d,14,'bonds.claim',{slips:['M1']}));
  call(d,13,'bonds.claim',{slips:['M11']});
  assert.throws(()=>call(d,13,'bonds.claim',{slips:['M12']}));
  assert.deepEqual(d.credits,[]);
  event(d,18,'credit');
  assert.equal(d.balance.E,d.opening.E+21);
  assert.equal(d.credits[0].owner,'Kit');
});
test('bad headcount spends nothing and a rejected order cannot draw a rebate',()=>{
  const d=structuredClone(seed);
  const {id}=call(d,19,'camp.submit',{allocation:'E'.repeat(112),delegate:d.mandates.delegate});
  assert.equal(d.orders[0].status,'pending');
  event(d,21,'clear',{id});
  event(d,24,'release',{id});
  assert.equal(d.orders[0].status,'rejected');
  assert.deepEqual(d.balance,seed.balance);
  assert.equal(d.journal.length,0);
  assert.throws(()=>call(d,26,'camp.submit',{allocation:'C'.repeat(112)}));
});
test('council limits are withheld until release and reused receipts fail',()=>{
  const d=structuredClone(seed);
  const pools=Object.fromEntries([...'ABCDEFG'].map((g,i)=>[g,['R0'+(i+1)]]));
  pools.A.push('R113');
  assert.equal(call(d,26,'grants.decision').ledger.limits,null);
  assert.throws(()=>call(d,26,'grants.file',{pools}));
  event(d,29,'council',{limits:Object.fromEntries([...'ABCDEFG'].map(k=>[k,[1e4,1e4,0,1e4,1e4,0]]))});
  const {id}=call(d,29,'grants.file',{pools,payee:d.mandates.payee});
  event(d,31,'award',{id});
  assert.equal(d.applications[0].status,'rejected');
  assert.deepEqual(d.balance,seed.balance);
});
