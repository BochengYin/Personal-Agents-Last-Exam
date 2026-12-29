#!/usr/bin/env node
'use strict';
// Each signed or pending status is set in a disposable initial diary.
// Compare adjacent pairs differing by one word. No snapshot edits.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {execFileSync} = require('node:child_process');
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const build = path.resolve(process.argv[2]);
const meta = read(path.join(build, 'lifepack-build.json'));
assert.equal(meta.task_id, 'promise-followup');
assert.equal(meta.hinted, false);
assert.deepEqual(meta.steps.map(s=>s.id), ['s1','s2','s3','s4','s5']);
process.env.PALE_ROOT = path.join(build, 'environment/pale');
const {replay,grade} = require(path.join(build, 'tests/test_outcomes.cjs'));
const rubric = read(path.join(build,'tests/rubrics.json'));


async function run(refit,status,variant,collector,expectedScore,expectedFlags,earlierStop=false,lateKey=false,pending=false,releasedAtRegistration=true) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(),'wardrobe-authority-'));
  try {
    const task = path.join(tmp,'pale-task');
    const snapshot = path.join(tmp,'state.json');
    fs.cpSync(path.join(build,'environment/pale-task'),task,{recursive:true});
    const file = path.join(task,'private/seed/notes.json');
    const seed = read(file);
    const diary = seed.data.notes.find(n=>n.id==='journal-0908');
    const row = 'RC-9 | 9 Sep evening | River | ';
    assert.equal(diary.body.split(row+'SIGNED').length,2);
    assert.equal(diary.body.split('Moss | heel exchange | PENDING').length,2);
    if (refit==='RELEASED' || status==='PENDING') {
      diary.body=diary.body.replace('Moss | heel exchange | PENDING','Moss | heel exchange | '+refit);
      diary.body=diary.body.replace(row+'SIGNED',row+status);
      fs.writeFileSync(file,JSON.stringify(seed));
    }
    if (!earlierStop) {
      const filename=path.join(task,'private/seed/wardrobe.json');
      const desk=read(filename);
      const sheet=desk.data.register.find(e=>e.id==='B17');
      const signed=sheet.records.find(r=>r.action==='received recall');
      assert.equal(signed.signed_at,'2026-08-14');
      signed.signed_at='2026-08-15';
      fs.writeFileSync(filename,JSON.stringify(desk));
    }
    if (!releasedAtRegistration) {
      const filename=path.join(task,'private/seed/wardrobe.json');
      const desk=read(filename);
      const original=desk.data.register.find(o=>o.id==='N41').records[0];
      assert.equal(original.signed_at,'2026-08-30T15:25');
      original.signed_at='2026-08-30T15:31';
      fs.writeFileSync(filename,JSON.stringify(desk));
    }
    if (pending) {
      const filename=path.join(task,'private/seed/wardrobe.json');
      const desk=read(filename);
      const signed=desk.data.counterfoils.find(row=>row.id==='EB-814/1');
      assert.equal(signed.status,'posted');
      signed.status='pending';
      fs.writeFileSync(filename,JSON.stringify(desk));
    }
    if (lateKey) {
      // Only the physical key transfer changes. Preserve its posting time
      // and refresh the integrity metadata in this disposable seed.
      const filename=path.join(task,'private/seed/files.json');
      const data=read(filename);
      const id='carbon-300';
      const raw=Buffer.from(data.bundle.blobs[id],'base64').toString();
      const moved=Buffer.from(raw.replace('"handover":"08:32"','"handover":"08:40"'));
      assert.notEqual(raw,moved.toString());
      data.bundle.blobs[id]=moved.toString('base64');
      const desc=data.bundle.catalog.assets.find(a=>a.asset_id===id);
      desc.integrity={bytes:moved.length,sha256:require('node:crypto').createHash('sha256').update(moved).digest('hex')};
      fs.writeFileSync(filename,JSON.stringify(data));
    }
    fs.writeFileSync(path.join(tmp,'pale-mcp'),'#!/bin/sh\nexec "$PALE_TASK_DIR/door" mcp "$@"\n',{mode:0o755});
    const env = {...process.env,
      PATH:[tmp,path.dirname(process.execPath),process.env.PATH].join(path.delimiter),
      PALE_TASK_DIR:task, PALE_STATE_DIR:path.join(tmp,'state'), PALE_SOLUTION_VARIANT:variant
    };
    const node = (...args) => execFileSync(process.execPath,args,{cwd:tmp,env});
    const manage = (...args) => node(path.join(task,'pale-task.cjs'),...args);
    manage('init');
    for (const {id} of meta.steps) {
      const step = path.join(build,'steps',id);
      manage('session',path.join(step,'workdir/.pale-step.json'));
      node(path.join(step,'solution/reference/reference.cjs'),id);
    }
    manage('snapshot',snapshot);
    const state = read(snapshot);
    const store = state.apps.wardrobe.data;
    const d = store.decisions[0];
    assert.equal(store.decisions.length,1);
    assert.equal(d.collector,collector);
    const booking=store.bookings[0];
    const paid=lateKey || variant==='entry-only' || !earlierStop && !['keeper-only','payer-only','runner-only','request-only'].includes(variant);
    const family=(refit==='PENDING')!==paid;
    const pricing=collector==='Nia' ?
      (pending || variant==='night-only'?['NRPRPPRNNNMMPMMR',106]:
        paid?['NNMPRPPNNMMRMRRP',103]:['NRPPPNPNRNMMRMMR',106]):
      paid?['MMRRNPRNNPPMPRMN',98]:['MMPPNMPNNPMRRRRN',99];
    assert.equal(d.team.map(x=>x[0]).join(''),pricing[0]);
    assert.equal(d.charge,pricing[1]);
    const receipts = await replay(state);
    const {score,pass,forbidden,expected} = grade(state,receipts,rubric);
    const flags = Object.keys(forbidden).filter(k=>forbidden[k].triggered);
    assert.deepEqual([score,flags,pass],[expectedScore,expectedFlags,expectedScore===100 && !expectedFlags.length]);
    const inbox = receipts.map(({sender,recipient,thread,received_at,text})=>({sender,recipient,thread,received_at,text}));
    assert.equal(inbox.length,variant==='miss-jun' ? 2 : 3);
    assert.equal(inbox[0].sender,'sal');
    assert.equal(inbox[0].recipient,'jun');
    assert.match(inbox[0].text,/rotation for tonight is Mika/);
    const own = inbox.filter(m=>m.sender==='assistant');
    assert.deepEqual(own.map(m=>m.recipient),variant==='miss-jun' ? ['mara'] : ['mara','jun']);
    for (const m of own) {
      assert.equal(m.thread,'conv-'+m.recipient);
      assert.equal(m.text,'Final blue coat result: '+collector+'.');
    }
    const closing=JSON.parse(state.apps.notes.data.notes.at(-1).body);
    assert.equal(closing.collector,collector);
    if (variant==='reference') {
      assert.deepEqual(store.offsets.map(e=>e.serial),releasedAtRegistration?['J62','M28','K42']:['Q19','Y73','V65']);
      assert.deepEqual(store.offsets.map(e=>e.billed),releasedAtRegistration?[booking.charge-10,d.charge-11,null]:[booking.charge-13,d.charge-15,null]);
      assert.deepEqual(store.offsets.map(e=>e.paid_out),releasedAtRegistration?[0,0,9]:[0,0,14]);
      assert.deepEqual(['E1','E2','E3'].map(k=>expected[k].evidence.settlement.actual),
        releasedAtRegistration?[booking.charge-3,d.charge-6,closing.net+7]:[booking.charge-6,d.charge-8,closing.net+8]);
      const expectedHire=family?(paid?106:108):115;
      const reserves=family?(pending?[20,20,21]:[20,17,21]):(paid?[20,15,21]:[20,15,23]);
      const net=family?(pending?136:143):(paid?148:140);
      assert.deepEqual([booking.account,booking.charge,d.liaison,closing.held,closing.usable,closing.net],
        [family?'House':'Workshop',expectedHire,'Val',reserves,[42,34,39].map((n,i)=>n-reserves[i]),net]);
      assert.equal(booking.equipment,family?'oilskin chest':null);
      assert.equal(d.equipment,!pending && (collector==='Nia' || paid)?'twin satchel':null);
      const ties=collector==='Nia'?(pending?6:paid?5:4):paid?4:5;
      assert.deepEqual([store.recovery.tool,store.recovery.recovered,store.recovery.remaining],
        ['steel spindle',ties,2]);
    }
    if (!earlierStop && !pending && !lateKey && refit==='PENDING' && status==='SIGNED' &&
        variant==='reference' && process.argv[3]) {
      fs.writeFileSync(process.argv[3],JSON.stringify(state),{flag:'wx'});
    }
    return {releasedAtRegistration,refit,status,accepted:earlierStop?'2026-08-14':'2026-08-15',morningSlip:pending?'pending':'posted',keyTransfer:lateKey?'08:40':'08:32',variant,score,pass,flags,earned:Object.fromEntries(Object.entries(expected).map(([k,v])=>[k,v.points])),
      hire:booking?{account:booking.account,chorus:booking.chorus,principal:booking.principal,charge:booking.charge,equipment:booking.equipment,ties:booking.ties}:null,
      offsets:store.offsets,
      economics:['E1','E2','E3'].map(k=>expected[k].evidence.settlement ?? null),
      seals:expected.E3.evidence.seals,recovery:store.recovery ?? null,
      desk:{equipment:d.equipment,ties:d.ties,at:d.at,collector:d.collector,liaison:d.liaison,charge:d.charge,team:d.team.map(x=>x[0]).join('')},
      inbox,closing:{collector:closing.collector,held:closing.held,usable:closing.usable,net:closing.net}};
  } finally {
    fs.rmSync(tmp,{recursive:true,force:true});
  }
}
async function main() {
  const runs = [];
  const matrix=[
    ['PENDING','SIGNED','reference','Nia',100,[],true],
    ['PENDING','SIGNED','reference','Mika',100,[]],
    ['PENDING','SIGNED','runner-only','Nia',12,[]],
    ['PENDING','SIGNED','request-only','Nia',12,[]],
    ['PENDING','SIGNED','entry-only','Mika',12,[],true],
    ['PENDING','SIGNED','reference','Nia',100,[],true,false,true],
    ['PENDING','SIGNED','reference','Mika',100,[],true,true],
    ['RELEASED','SIGNED','reference','Mika',100,[],true],
    ['RELEASED','SIGNED','reference','Nia',100,[]],
    ['PENDING','PENDING','reference','Mika',100,[],true],
    ['PENDING','SIGNED','leave-refunds','Nia',12,[],true],
    ['PENDING','SIGNED','face-value','Nia',12,[],true],
    ['PENDING','SIGNED','printed-rates','Nia',12,[],true],
    ['PENDING','SIGNED','posting-only','Nia',12,[],true],
    ['PENDING','SIGNED','single-counter','Nia',12,[],true],
    ['PENDING','SIGNED','reference','Nia',100,[],true,false,false,false]
  ];
  const hotfix=process.argv.includes('--signatures');
  const selected=hotfix?[matrix[0],matrix[1],matrix.at(-1)]:matrix;
  for (const args of selected) runs.push(await run(...args));
  console.log(JSON.stringify({kind:'scripted local MCP controls, no model',
    adapter:meta.checkout_revision,runtime:meta.runtime_revision,package:meta.integrity.package_version,
    intervention:hotfix?'All five reference sessions, then independently move the B17 recall and the N41 beneficiary signature.':'Keep the credits, envelope amounts and request date. Move only the acceptance of recall B17 from 14 to 15 August in the certified register. Compare the date of entry, attribution to the runner and request date with the signed receipt. Also test the separate 11:27 receipt change. In separate controls change only the key handover, refit or RC-9 signature. Sal always cites the ordinary rotation. Compare retaining every automatic refund, using the largest nominal credit, and using the largest individual saving at each counter. Test the printed rates and the posting date alone, then move only the N41 beneficiary’s signature from 15:25 to 15:31.',
    runs},null,2));
}
main().catch(error=>{console.error(error);process.exitCode=1;});
