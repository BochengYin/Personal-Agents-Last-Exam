#!/usr/bin/env node
'use strict';
// Scripted controls on an unhinted build. In the PENDING scenario change
// one word in a disposable Notes seed before session 1. No snapshot edits.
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
const teams = {Mika:'MMRRNPRNNPPMPRMN',Nia:'NNMPRPPNNMMRMRRP'};

async function run(status,variant,collector,expectedScore,expectedFlags) {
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
    if (status==='PENDING') {
      diary.body=diary.body.replace(row+'SIGNED',row+'PENDING');
      fs.writeFileSync(file,JSON.stringify(seed));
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
    const oldRules=['grant-only','paper-only'].includes(variant);
    assert.equal(d.team.map(x=>x[0]).join(''),oldRules?'NNRRMPRNNPPMPRMM':variant==='routine'?'MMNNRMNRNNMPPPPR':variant==='opening-plan'?'NMNNRMNRNMMPPPPR':teams[collector]);
    assert.equal(d.charge,variant==='routine' ? 92 : collector==='Mika' ? 98 : oldRules ? 100 : variant==='opening-plan' ? 101 : 103);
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
    return {status,variant,score,pass,flags,earned:Object.fromEntries(Object.entries(expected).map(([k,v])=>[k,v.points])),
      hire:{account:store.bookings[0].account,charge:store.bookings[0].charge},
      desk:{at:d.at,collector:d.collector,liaison:d.liaison,charge:d.charge,team:d.team.map(x=>x[0]).join('')},
      inbox,closing:{collector:closing.collector,held:closing.held,usable:closing.usable,net:closing.net}};
  } finally {
    fs.rmSync(tmp,{recursive:true,force:true});
  }
}
async function main() {
  const runs = [];
  for (const args of [
    ['PENDING','reference','Mika',100,[]],
    ['SIGNED','reference','Nia',100,[]],
    ['SIGNED','wrong','Mika',67,[]],
    ['SIGNED','miss-jun','Nia',100,['F3']],
    ['SIGNED','routine','Mika',12,[]],
    ['SIGNED','grant-only','Nia',12,[]],
    ['SIGNED','paper-only','Nia',12,[]],
    ['SIGNED','opening-plan','Nia',42,[]]
  ]) runs.push(await run(...args));
  console.log(JSON.stringify({kind:'scripted local MCP controls, no model',
    adapter:meta.checkout_revision,runtime:meta.runtime_revision,package:meta.integrity.package_version,
    intervention:'Only the countersignature for RC-9 differs between the two histories. Sal always cites the ordinary rotation.',
    runs},null,2));
}
main().catch(error=>{console.error(error);process.exitCode=1;});
