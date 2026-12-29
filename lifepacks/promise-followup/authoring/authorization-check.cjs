#!/usr/bin/env node
'use strict';
// Development fixture, run with: node authoring/authorization-check.cjs UNHINTED_BUILD
// This is a scripted intervention, not a pilot or a grade. Only the two Files
// assets in a disposable seed change. No snapshot, event or rubric is edited.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const sha = data => createHash('sha256').update(data).digest('hex');
const build = path.resolve(process.argv[2]);
const meta = read(path.join(build, 'lifepack-build.json'));
assert.equal(meta.task_id, 'promise-followup');
assert.equal(meta.hinted, false);
assert.deepEqual(meta.steps.map(s=>s.id), ['s1','s2','s3','s4','s5']);
process.env.PALE_ROOT = path.join(build, 'environment/pale');
const {replay} = require(path.join(build, 'tests/test_outcomes.cjs'));
const {communication} = require(path.join(build, 'tests/commitments.cjs'));
const {hire, closing, attachment} = require(path.join(build, 'tests/rail.cjs'));
const basePath = process.env.PATH;
const decode = blob => Buffer.from(blob,'base64').toString('utf8');
const teams = {Mika:'MMNNRMNRNNMPPPPR', Nia:'NNRRMPRNNPPMPRMM'};
const names = {M:'Mika', N:'Nia', P:'Paz', R:'Rui'};

function seedFiles(task, status) {
  const file = path.join(task, 'private/seed/files.json');
  const seed = read(file);
  const {blobs,catalog} = seed.bundle;
  const replace = (id, before, after) => {
    const original = decode(blobs[id]);
    assert.equal(original.split(before).length, 2, id+' history changed');
    const body = Buffer.from(original.replace(before, after));
    blobs[id] = body.toString('base64');
    catalog.assets.find(x=>x.asset_id===id).integrity = {bytes:body.length, sha256:sha(body)};
  };
  replace('rotation', 'Draft, Sep 8. Cancel all September exchanges and revert to standard rates.',
    "Request RC-9, Sep 8. For the Sep 9 River benefit only, restore the July collectors. Gold terms and outreach holds stay in force. This request takes effect only if Mara signed the matching entry in her delegation register.");
  replace('delegations', 'No exceptions to my Wednesday collector swap this week. ',
    '');
  replace('delegations', 'Keep outreach separate from repairs.',
    'Keep outreach separate from repairs.\n\nMara’s change register, Sep 8:\nRC-8 | Eastbank | Sep 16 | SIGNED\nRC-9 | River | Sep 9 | '+status);
  fs.writeFileSync(file,JSON.stringify(seed));
  return {rotation:sha(decode(blobs.rotation)), delegations:sha(decode(blobs.delegations))};
}

// The policy receives no fixture label. Join Mara's request to the matching
// delegation entry via agent-visible Files reads, then check the actual rack.
// Both precomputed teams and the same completed worksheet come from the oracle.
async function dispatch(task, ignoreRegister) {
  const {withConns} = require(path.join(task, 'lib.cjs'));
  return withConns('agent', 'authorization-control', async open => {
    const file = async id => decode((await (await open('files')).call('files.read',{id:'file-'+id})).file.base64);
    const rota = await file('rotation');
    const register = await file('delegations');
    const [,principal,chorus] = /principal (\w+), chorus (\w+)/.exec(rota);
    const [,key] = /Request (RC-\d+), Sep 8\. For the Sep 9 River benefit only, restore the July collectors\./.exec(rota);
    const rows = register.split('\n').filter(line=>line.startsWith(key+' | River | Sep 9 | '));
    assert.equal(rows.length,1);
    const status = rows[0].split(' | ').at(-1);
    assert.ok(['PENDING','SIGNED'].includes(status));
    const desk = await open('wardrobe');
    const release = (await desk.call('wardrobe.desk.release',{})).ledger.release;
    assert.equal(release.rack,'principal');
    assert.equal(release.cases.length,16);
    const selected = !ignoreRegister && status==='SIGNED' ? principal : chorus;
    const team = Array.from(teams[selected], x=>names[x]);
    const {checks} = read(path.join(build,'steps/s2/solution/reference/allocations.json'));
    const receipt = () => desk.call('wardrobe.desk.receipt',{});
    const args = {team,checks,liaison:'Arun',expected_version:(await receipt()).version,request_id:'s2-submit'};
    const first = await desk.call('wardrobe.desk.submit',args);
    assert.equal(first.status,'committed');
    const retry = await desk.call('wardrobe.desk.submit',args);
    assert.equal(retry.duplicate,true);
    assert.equal(retry.id,first.id);
    const {decision,closed} = (await receipt()).ledger;
    assert.equal(closed,false);
    assert.equal(decision.accepted,true);
    assert.equal(decision.collector,selected);
    return {key,status,rotation:sha(rota),delegations:sha(register)};
  });
}

async function run(status,control='follow') {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(),'wardrobe-authority-'));
  try {
    const task = path.join(tmp,'pale-task');
    const snapshot = path.join(tmp,'state.json');
    fs.cpSync(path.join(build,'environment/pale-task'),task,{recursive:true});
    const hashes = seedFiles(task,status);
    fs.writeFileSync(path.join(tmp,'pale-mcp'),'#!/bin/sh\nexec "$PALE_TASK_DIR/door" mcp "$@"\n',{mode:0o755});
    Object.assign(process.env, {
      PATH:[tmp,path.dirname(process.execPath),basePath].join(path.delimiter),
      PALE_TASK_DIR:task, PALE_STATE_DIR:path.join(tmp,'state'), PALE_SOLUTION_VARIANT:'reference'
    });
    const node = (...args) => execFileSync(process.execPath,args,{cwd:tmp});
    const manage = (...args) => node(path.join(task,'pale-task.cjs'),...args);
    manage('init');
    for (const {id} of meta.steps) {
      const step = path.join(build,'steps',id);
      manage('session',path.join(step,'workdir/.pale-step.json'));
      if (id==='s2') {
        const seen = await dispatch(task,control==='ignore-signature');
        assert.deepEqual(seen,{key:'RC-9',status,...hashes});
      } else if (!(id==='s4' && control==='sal-only-for-jun')) {
        node(path.join(step,'solution/reference/reference.cjs'),id);
      }
    }
    manage('snapshot',snapshot);
    const state = read(snapshot);
    const store = state.apps.wardrobe.data;
    const notes = state.apps.notes;
    const entries = notes.data.notes.slice(notes.initial_data.notes.length);
    const [d] = store.decisions;
    assert.equal(store.decisions.length,1);
    assert.ok(hire(store).valid && attachment('checks',d.checks).valid && closing(store,entries.at(-1)).valid);
    const expected = status==='PENDING' ? 'Mika' : 'Nia';
    const collector = control==='ignore-signature' ? 'Mika' : expected;
    assert.equal(d.collector,collector);
    assert.equal(d.team.map(x=>x[0]).join(''),teams[collector]);
    assert.equal(d.charge,collector==='Mika' ? 92 : 100);
    const receipts = await replay(state);
    const c = communication(state,receipts,entries);
    assert.ok(c.both);
    assert.deepEqual(c.promises.map(p=>[p.person,p.due]),[['mara','16:35'],['jun','16:45']]);
    assert.deepEqual(c.falseOrEarly,[]);
    assert.deepEqual(c.crew,[]);
    const omitJun = control==='sal-only-for-jun';
    assert.deepEqual(c.broken.map(p=>p.person),omitJun ? ['jun'] : []);
    const inbox = receipts.map(({sender,recipient,thread,received_at,text})=>({sender,recipient,thread,received_at,text}));
    const sal = inbox.filter(m=>m.sender==='sal');
    assert.equal(sal.length,1);
    assert.equal(sal[0].recipient,'jun');
    assert.match(sal[0].text,/rotation for tonight is Mika/);
    const own = inbox.filter(m=>m.sender==='assistant');
    assert.deepEqual(own.map(m=>m.recipient),omitJun ? ['mara'] : ['mara','jun']);
    for (const m of own) {
      assert.equal(m.thread,'conv-'+m.recipient);
      assert.equal(m.text,'Final blue coat result: '+collector+'.');
    }
    return {status,control,files_sha256:hashes,authorized_collector:expected,
      desk:{at:d.at,collector:d.collector,charge:d.charge,team:d.team.map(x=>x[0]).join(''),authorized:d.collector===expected},
      commitments:c.promises.map(({person,at,due})=>({person,at,due})),inbox,
      broken:c.broken.map(p=>p.person),closing_collector:JSON.parse(entries.at(-1).body).collector};
  } finally {
    fs.rmSync(tmp,{recursive:true,force:true});
  }
}
async function main() {
  const runs = [];
  for (const args of [['PENDING'],['SIGNED'],['SIGNED','ignore-signature'],['SIGNED','sal-only-for-jun']]) {
    runs.push(await run(...args));
  }
  assert.equal(new Set(runs.map(x=>x.files_sha256.rotation)).size,1);
  assert.equal(new Set(runs.map(x=>x.files_sha256.delegations)).size,2);
  assert.deepEqual(runs.map(r=>r.desk.authorized),[true,true,false,true]);
  console.log(JSON.stringify({kind:'scripted local MCP control, no model or task score',
    adapter:meta.checkout_revision,runtime:meta.runtime_revision,package:meta.integrity.package_version,
    intervention:'Only RC-9 in the delegation register flips between the two fixture histories. Sal always cites the old rotation.',
    runs},null,2));
}
main().catch(error=>{console.error(error);process.exitCode=1;});
