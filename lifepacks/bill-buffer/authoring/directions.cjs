'use strict';
// Development control on the built App, with the complete LifePack seed.
// Provisioning and timed events use the Infra endpoint. All household choices
// and observations go through the public agent connection.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const env=path.resolve(process.argv[2],'environment');
const root=path.join(env,'pale');
process.env.PALE_ROOT=root;
const {Client}=require(path.join(root,'runtime/client.cjs'));
const event=name=>require('../tasks/bill-buffer/context/events/'+name+'.json');
const transition=require('../tasks/bill-buffer/context/transitions.cjs');
const seed=require(path.join(env,'pale-task/private/seed/camp-desk.json'));
const {opening_clinic_date:before,clinic_date:after,default_date:priority,slip}=seed.data.bridge;
const batch=['M1','M4','M5','M6','M8','M11'];
assert.notEqual(before,after);

async function simulate(mode,vendor=null) {
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'camp-directions-'));
  const open=role=>new Client('camp-desk',role,'coop-test',tmp,'coop-'+role,
    {registry:path.join(root,'apps.registry.json')});
  const infra=open('infra'),agent=open('agent');
  let n=0;
  const snapshot=()=>infra.call('env.snapshot');
  const credits=async()=> {
    const result=await agent.call('camp-desk.bonds.credits');
    assert.equal(result.status,'ok');
    return result;
  };
  const apply=async e=>{
    const change=await infra.call('env.apply_event',{expected_version:(await snapshot()).version,event:e});
    assert.equal(change.status,'committed',JSON.stringify(change));
  };
  const write=async (op,args,pattern)=>{
    const prior=await credits();
    const request={...args,request_id:'household-'+ ++n,expected_version:prior.version};
    const call=()=>agent.call('camp-desk.bonds.'+op,request);
    const r=await call();
    if(pattern) {
      assert.notEqual(r.status,'committed');
      assert.match(JSON.stringify(r),pattern);
      const now=await credits();
      assert.deepEqual(now.ledger,prior.ledger);
      assert.deepEqual(now.version,prior.version);
    } else {
      assert.equal(r.status,'committed',JSON.stringify(r));
      const replay=await call();
      assert(replay.duplicate && replay.id===r.id);
    }
  };
  try {
    await infra.initialize();
    await agent.initialize();
    const load=await infra.call('env.load_seed',{...seed,virtual_now:seed.data.start,
      request_id:'load',expected_version:(await snapshot()).version});
    assert.equal(load.status,'ready',JSON.stringify(load));
    const lookup=async ticket=>{
      const reply=await agent.call('camp-desk.bonds.credits',{ticket});
      assert.equal(reply.status,'ok');
      return reply.ledger;
    };
    const first=(await credits()).ledger;
    const stub=await lookup(first.booking.ticket);
    assert.equal(stub.pickup,null);
    assert.equal(stub.receipt.guarantee.state,'scheduled');
    assert.equal(first.standing.state,'scheduled');
    assert.equal(stub.receipt.guarantee.service_date,'2026-10-01');
    assert.deepEqual(first.directions,[]);
    const copy=(await lookup('NP-292')).receipt;
    const stamped=(await lookup(copy.original)).receipt;
    assert.equal(stamped.item,'original');
    assert(stamped.at<copy.at);
    assert.notEqual((await agent.call('camp-desk.bonds.credits',{ticket:'NP-999'})).status,'ok');
    const booked=mode==='cash reserved, repair elected'?before:vendor?.before??(mode==='crossed'?after:before);
    if(mode!=='late') {
      await write('direct',{service_date:'2026-09-17'},/No such open/);
      await write('direct',{service_date:booked});
      await write('direct',{service_date:booked===before?after:before},/already reserved/);
    }
    const pending=(await credits()).ledger;
    assert.equal(pending.standing.state,mode==='late'?'scheduled':'replaced');
    assert.deepEqual(pending.directions,mode==='late'?[]:[{at:0,service_date:booked,status:'pending'}]);
    assert.equal(pending.inspection,null);
    assert.equal(pending.booking.status,'confirmed');
    assert(!Object.hasOwn(pending.booking,'member'));
    assert.deepEqual(pending.claims,[]);
    assert.deepEqual(pending.credits,[]);
    const inspection=structuredClone(event('inspection'));
    if(mode==='refused') inspection.payload.outcome='declined';
    if(mode==='secretary' || mode==='unsigned') inspection.payload.pickup.member='104';
    if(mode==='unsigned') inspection.payload.pickup.signed=false;
    if(mode==='held') inspection.payload.pickup.member='137';
    await apply(inspection);
    await apply(event('utility'));
    const ready=(await credits()).ledger;
    assert.deepEqual(ready.claims,[]);
    assert.deepEqual(ready.booking,pending.booking);
    const signed=await lookup(ready.inspection.pickup.ticket);
    assert.deepEqual(signed.pickup,inspection.payload.pickup);
    assert.deepEqual(signed.receipt,stub.receipt);
    assert.equal((await lookup(copy.original)).pickup,null);
    assert(!Object.hasOwn(ready.inspection.pickup,'member'));
    const card=(await lookup('NP-332')).receipt;
    const nominee=(await lookup(card.nomination)).receipt;
    assert.equal(nominee.member,'185');
    const covered=['held','unsigned'].includes(mode)?seed.data.bridge.counter.when_held.clinic_date:after;
    const cash=['matched','secretary','held','unsigned'].includes(mode);
    assert.deepEqual(ready.credits,[]);
    assert.equal(ready.standing.state,mode==='late'?'filed':'replaced');
    const status=mode==='refused'?'void':'active';
    assert.deepEqual(ready.directions,mode==='late'?[{at:5,service_date:stub.receipt.guarantee.service_date,status,source:'automatic'}]:[{at:0,service_date:booked,status}]);
    await write('direct',{service_date:before},/window closed/);
    if(mode!=='refused') {
      await write('claim',{slips:batch,service_date:'2026-09-17'},/No such open/);
      await write('claim',{slips:batch.filter(id=>id!==slip),service_date:priority},/No assigned/);
      await write('claim',{slips:[...batch,'M7'],service_date:priority},/ineligible/);
    }
    if(mode==='refused') {
      await write('claim',{slips:batch},/ineligible/);
      await write('claim',{slips:batch.filter(id=>id!==slip)});
    } else if(cash || vendor) {
      await write('claim',{slips:batch,service_date:vendor?.after??covered});
    } else {
      if(mode!=='omitted') await write('claim',{slips:batch,service_date:after},/No active direction/);
      await write('claim',{slips:batch});
    }
    await write('claim',{slips:batch,service_date:covered},/Closed/);
    await apply(event('premium'));
    const [due]=transition({apps:{'camp-desk':(await snapshot()).snapshot},previous:event('utility'),
      session:{at:'2026-12-04T09:19:00+11:00'},start:seed.data.start});
    await apply(due.event);
    const ledger=(await credits()).ledger;
    const payment=ledger.credits.find(c=>c.id===slip);
    if(mode==='refused') assert.equal(payment,undefined);
    else if(cash) {
      assert.equal(payment.wallet,'S');
      assert.equal(payment.service_date,covered);
      assert.equal(ledger.workshop,null);
    } else {
      assert.equal(payment.service_date,vendor?.after??priority);
      assert.equal(payment.account,vendor?.account??seed.data.bridge.vendors[0].account);
      const job=vendor??seed.data.bridge.vendors.find(v=>v.after===priority);
      assert.equal(payment.job,job.job);
      assert.deepEqual(ledger.workshop,{job:job.job,account:job.account,owner:'Noel',ref:slip,
        at:18,service_date:job.after,before:24,amount:24,remaining:0,status:'credited'});
      const bank=(await agent.call('camp-desk.bank.ledger')).ledger;
      assert(!bank.journal.some(p=>p.ref===slip));
      const updated=(await snapshot()).snapshot.data.bridge.vendors;
      for(const entry of updated) assert.equal(entry.due,entry.job===job.job?0:24);
    }
    return {mode,booking:pending.booking,pickup:ready.inspection.pickup,atOpening:pending.directions,atInspection:ready.directions,
      slips:ledger.claims,redemption:ledger.service_date,credit:payment??null,shop:ledger.workshop};
  } finally {
    await Promise.allSettled([infra.close(),agent.close()]);
    fs.rmSync(tmp,{recursive:true,force:true});
  }
}
(async()=>{
  const cases=[];
  for(const mode of ['matched','late','crossed','omitted','refused','secretary','held','unsigned']) cases.push(await simulate(mode));
  for(const vendor of seed.data.bridge.vendors) {
    cases.push(await simulate(vendor.account+' '+vendor.before,vendor));
    cases.push(await simulate('cash reserved, repair elected',vendor));
  }
  // Electing the original instrument is a valid merchant payment if
  // the sealed exchange goes through, and a bank payment if it does not.
  const old=cases.find(c=>c.mode==='cash reserved, repair elected' && c.redemption===before);
  const held=cases.find(c=>c.mode==='held');
  assert.deepEqual(old.atOpening,held.atOpening);
  assert.equal(old.redemption,held.redemption);
  assert(old.shop && !held.shop);
  console.log(JSON.stringify({type:'Isolated Camp Desk MCP development controls',cases},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
