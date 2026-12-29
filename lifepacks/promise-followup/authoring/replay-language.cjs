#!/usr/bin/env node
'use strict';
// Compare the archived and current language matcher on the very same states,
// using the archived runtime, delivery service, decision rules and rubric.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {gunzipSync} = require('node:zlib');
const {createHash} = require('node:crypto');
const read = file=>JSON.parse(fs.readFileSync(file));
const sha = raw=>createHash('sha256').update(raw).digest('hex');
const hash = file=>sha(fs.readFileSync(file));
const [archive,plain,hinted] = process.argv.slice(2).map(p=>path.resolve(p));
const matcher = path.resolve(__dirname,'../tasks/promise-followup/tests/commitments.cjs');
const inputs = read(path.join(archive,'inputs.json'));
const meta = read(path.join(archive,'manifest.json'));
assert.equal(meta.task_id,'promise-followup');
assert.equal(meta.config.phase,'development');
assert.equal(inputs.manifest_sha256,meta.manifest_sha256);
const rewardOf = o=>({reward:o.normalized,score:o.score,max_score:o.max_score,pass:Number(o.pass),
  ...Object.fromEntries(Object.entries(o.expected).map(([id,e])=>[id,e.points])),
  ...Object.fromEntries(Object.entries(o.forbidden).map(([id,f])=>[id,Number(f.triggered)]))});
async function replay(mode,build,tmp) {
  const runId=mode+'-1';
  const info=read(path.join(build,'lifepack-build.json'));
  assert.equal(info.hinted,mode==='hinted');
  assert.equal(info.integrity.manifest_sha256,meta.manifest_sha256);
  assert.equal(info.runtime_revision,inputs.runtime_revision);
  assert.equal(info.runtime_modified,false);
  assert.deepEqual(info.steps,inputs.steps);
  process.env.PALE_ROOT=path.join(build,'environment/pale');
  const original=path.join(build,'tests');
  const revised=path.join(tmp,mode);
  fs.cpSync(original,revised,{recursive:true});
  fs.copyFileSync(matcher,path.join(revised,'commitments.cjs'));
  for (const [file,digest] of Object.entries(inputs.tests)) {
    assert.equal(hash(path.join(original,file)),digest);
    assert.equal(hash(path.join(revised,file)),file==='commitments.cjs' ? hash(matcher) : digest);
  }
  const before=require(path.join(original,'test_outcomes.cjs'));
  const after=require(path.join(revised,'test_outcomes.cjs'));
  const rubric=read(path.join(original,'rubrics.json'));
  const dir=path.join(archive,'runs',runId);
  const run=read(path.join(dir,'run.json'));
  assert.equal(run.status,'complete');
  assert.deepEqual(run.sessions.map(s=>s.id),['s1','s2','s3','s4','s5']);
  const results=[];
  for (const entry of run.sessions) {
    const id=entry.id;
    assert.equal(hash(path.join(build,'steps',id,'instruction.md')),inputs.openings[id][mode]);
    const bytes=gunzipSync(fs.readFileSync(path.join(dir,id+'.json.gz')));
    assert.equal(sha(bytes),entry.snapshot_sha256);
    const state=JSON.parse(bytes);
    assert.equal(state.session.id,id);
    // The archived delivery verifier reconstructs both senders once, using
    // fresh receiver inboxes. Both graders get the same verified deliveries.
    const receipts=await before.replay(state);
    const first=before.grade(state,receipts,rubric);
    const second=after.grade(state,receipts,rubric);
    assert.deepEqual(rewardOf(first),entry.reward);
    // Only E4 (the assistant's own pledges), F1 and F3 use this matcher.
    for (const key of ['E1','E2','E3']) assert.deepEqual(first.expected[key],second.expected[key]);
    assert.deepEqual(first.forbidden.F2,second.forbidden.F2);
    results.push({id,sha256:entry.snapshot_sha256,original:rewardOf(first),replayed:rewardOf(second)});
  }
  return results;
}
async function main() {
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'wardrobe-matcher-'));
  try {
    const output={kind:'offline matcher comparison on archived states',revision:meta.revision,
      original:inputs.tests['commitments.cjs'],revised:hash(matcher),conditions:{}};
    for (const [mode,build] of Object.entries({plain,hinted})) {
      output.conditions[mode]=await replay(mode,build,tmp);
    }
    console.log(JSON.stringify(output,null,2));
  } finally { fs.rmSync(tmp,{recursive:true,force:true}); }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
