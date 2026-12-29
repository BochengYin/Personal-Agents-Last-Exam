#!/usr/bin/env node
'use strict';
// Compare each independent mark from the actual five-step state with
// the exhaustive Python accounting. Change only the counter receipts.
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {grade,replay}=require('../tasks/promise-followup/tests/test_outcomes.cjs');
const [snapshot,rubrics,book]=process.argv.slice(2).map(f=>JSON.parse(fs.readFileSync(f)));
async function main(){
  const deliveries=await replay(snapshot);
  const store=snapshot.apps.wardrobe.data;
  const original=store.offsets;
  const desks=['hire','dispatch','press'];
  const charges=[store.bookings[0].charge,store.decisions[0].charge,null];
  const offers=store.counterfoils.flatMap(o=>o.trade_ins ?? []);
  const expected=new Map(book.cases.map(row=>[JSON.stringify(row.plan),row]));
  const plans=desks.map(d=>[null,...offers.filter(x=>x.desk===d).map(x=>x.serial)]);
  const scores={};
  const prefixes=new Map();
  const samples=[];
  assert.equal(expected.size,216);
  let checked=0;
  for(const a of plans[0]) for(const b of plans[1]) for(const c of plans[2]){
    const plan=[a,b,c];
    const row=expected.get(JSON.stringify(plan));
    assert.ok(row);
    store.offsets=plan.flatMap((serial,i)=>{
      if(serial===null) return [];
      const {allowance}=offers.find(o=>o.serial===serial);
      return [{...original[i],serial,allowance,billed:i===2?null:charges[i]-allowance,paid_out:i===2?allowance:0}];
    });
    const result=grade(snapshot,deliveries,rubrics);
    assert.equal(result.score,row.score,JSON.stringify(plan));
    assert.ok(Object.values(result.forbidden).every(f=>!f.triggered));
    for(const [i,k] of ['E1','E2','E3'].entries()){
      const entry=result.expected[k];
      assert.equal(entry.points>0,row.correct[i],JSON.stringify({plan,k}));
      const prefix=JSON.stringify(plan.slice(0,i));
      const settlement=entry.evidence.settlement;
      const best=settlement.possibilities.filter(s=>s.delta===settlement.optimum).map(x=>x.serial).sort();
      const wanted=book.counter_checks.find(x=>JSON.stringify(x.prefix)===prefix);
      assert.deepEqual(best,[...wanted.best].sort());
      assert.equal(settlement.optimum,wanted.savings);
      assert.equal(settlement.fare,wanted.fare);
      assert.deepEqual(settlement.roster,wanted.roster);
      assert.deepEqual(Object.fromEntries(settlement.possibilities.map(x=>[x.serial,x.delta])),wanted.allowed);
      for(const [serial,data] of Object.entries(wanted.standby)){
        const deal=settlement.possibilities.find(offer=>offer.serial===serial);
        const refusal=settlement.refused.find(offer=>offer.serial===serial);
        assert.deepEqual(deal?.willing ?? [],data.names);
        assert.deepEqual(deal?.room ?? refusal?.reason.standby,data.least);
      }
      if(prefixes.has(prefix)) assert.deepEqual(prefixes.get(prefix),best);
      prefixes.set(prefix,best);
    }
    if(result.score===100 || a===null && result.score===70 ||
        ['Q19,Y73,V65','N14,P08,U83','N14,P08,B32','N14,D55,B32','E12,P08,W95','R17,,U83','R17,D55,'].includes(plan.join(','))) samples.push(row);
    scores[result.score]=(scores[result.score]??0)+1;
    checked++;
  }
  store.offsets=original;
  assert.equal(checked,216);
  assert.equal(prefixes.size,43);
  assert.equal(scores[100],1);
  console.log(JSON.stringify({kind:'Independent pricing and receipt sensitivity, no model',checked,
    decisions:checked*3,distinctPrefixes:prefixes.size,scores,samples},null,2));
}
main().catch(error=>{console.error(error);process.exitCode=1;});
