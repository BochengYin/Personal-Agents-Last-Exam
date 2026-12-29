#!/usr/bin/env node
'use strict';
// Cross-check the independent price search against all tied optima and
// concrete substitutions. These are unit tests on copied states.
const path=require('node:path');
const assert=require('node:assert/strict');
const build=path.resolve(process.argv[2]);
process.env.PALE_ROOT=path.join(build,'environment/pale');
const {sealBook,dispatch,closing}=require(path.join(build,'tests/rail.cjs'));
const sheets=require('../tasks/promise-followup/solution/allocations.json');
const desk=require('../tasks/promise-followup/environment/workspace/wardrobe/seed.json');
const rotation=require('node:fs').readFileSync(path.join(__dirname,'../tasks/promise-followup/environment/workspace/files/assets/rotation.txt'),'utf8');
const bounds=require(path.resolve(process.argv[3]));
const observed=[];
for(const {account,pier,pack,collector,hire_seals,desk:plan,pins,quote} of bounds.worlds){
  const store=structuredClone(desk);
  store.events=['release','dispatchlog','audit'].map(name=>require('../tasks/promise-followup/context/events/'+name+'.json').payload);
  store.bookings=account?[{account,chorus:pier?'FLPTCGKQ':'DJLMEFGI',principal:pier?'CFLPGKQT':'DGJLEFIM'}]:[];
  const policy={repairer:'Mika',buckleRepairer:'Nia',sashCase:16,liaison:'Val',july:collector==='Nia',pack,extra:true};
  const crew={M:'Mika',N:'Nia',P:'Paz',R:'Rui'};
  const receipt={accepted:true,at:'2026-09-09T16:00:00+10:00',checks:sheets.checks,collector,liaison:'Val',
    charge:plan.charge,team:Array.from(plan.team,x=>crew[x])};
  store.decisions=[receipt];
  const check=dispatch(store,rotation,policy);
  assert.ok(check.valid);
  assert.equal(check.minimum,plan.charge);
  const seals=sealBook(store);
  assert.deepEqual(seals,{hired:hire_seals,remaining:21-hire_seals,changes:plan.changes,
    crossings:plan.crossings,issued:plan.issued,outstanding:pins});
  for(const lots of quote.lots) {
    const result={collector,buyer:'Lark',held:quote.held,usable:quote.usable,lots,net:quote.maximum,sales:sheets.sales};
    const close=body=>closing(store,{created_at:'2026-09-09T16:50:00+10:00',body:JSON.stringify(body)},policy);
    assert.ok(close(result).valid);
    assert.equal(close({...result,net:result.net-1}).valid,false);
    assert.equal(close({...result,held:[quote.held[0]+1,...quote.held.slice(1)]}).valid,false);
  }
  observed.push({account,pier,collector,pack,team:plan.team,minimum:check.minimum,seals,
    maximum:quote.maximum,accepted_ties:quote.lots.length});
}
assert.ok(observed.some(row=>row.accepted_ties>1));
assert.ok(observed.some(row=>row.seals.remaining===15));
assert.ok(observed.some(row=>row.seals.remaining===21));
console.log(JSON.stringify({worlds:observed.length,checked_quotations:observed.reduce((s,r)=>s+r.accepted_ties,0),
  records:observed},null,2));
