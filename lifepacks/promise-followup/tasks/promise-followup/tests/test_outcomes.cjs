'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {deliver} = require('./delivery.cjs');
const {authority,hire,dispatch,closing} = require('./rail.cjs');
const {communication} = require('./commitments.cjs');

function salOutbox(log) {
  const {id,at,text}=log;
  return {owner_person_id:'person-sal',account_id:'messages-sal',
    conversations:[{id:'conv-sal-jun',title:'Jun',participant_ids:['person-sal','person-jun'],archived:false}],
    messages:[{id,account_id:'messages-sal',conversation_id:'conv-sal-jun',author_person_id:'person-sal',text,
      created_at:at,updated_at:at,sent_at:at,received_at:at,read_by:['person-sal'],history:[{at,action:'sent'}],
      attachments:[],edits:[],retracted:false}]};
}
async function replay(state) {
  const src=state.apps.messages.data;
  const routes={'conv-mara':['mara'],'conv-jun':['jun'],'conv-crew':['pat','sal']};
  const log=state.apps.wardrobe.data.events[1];
  const copies=await deliver(src,routes);
  if (!log) return copies;
  const sal=await deliver(salOutbox(log),{'conv-sal-jun':['jun']},{sender:'sal'});
  assert.equal(sal.length,1);
  return [...sal,...copies];
}
// Each old article can be used at exactly one counter, regardless of
// the cart split, team or press chosen. An optimal base transaction
// and an optimal eligible offset therefore attain the joint optimum.
function settle(state,desk,base){
  const store=state.apps.wardrobe.data;
  const time={hire:'15:00',dispatch:'16:00',press:'16:50'}[desk];
  const rows=state.apps.notes.initial_data.notes.filter(n=>n.tags.includes('returns'))
    .flatMap(n=>n.body.split('\n').slice(1).map(JSON.parse));
  const choices=state.apps.wardrobe.initial_data.counterfoils.flatMap(o=>o.trade_ins ?? [])
    .filter(x=>x.desk===desk).map(ticket=>{
      const bill=rows.find(r=>r.salvage?.serial===ticket.serial && r.salvage.signed_by==='Emi').salvage;
      const active=rows.map(r=>r.release).find(x=>x && x.serial===ticket.serial &&
        x.owner===bill.paid_by && x.project==='River evening' && x.day==='2026-09-09' &&
        x.start<=time && time<x.end && [x.owner,x.user].every(n=>x.signatures.includes(n)));
      return {serial:ticket.serial,holder:active?.user ?? bill.paid_by,
        credit:ticket.allowance,forgone:bill.buyback,gain:ticket.allowance-bill.buyback};
    });
  const best=Math.max(0,...choices.filter(r=>r.holder==='Mara').map(r=>r.gain));
  const [used,...extra]=store.offsets.filter(row=>row.desk===desk);
  const gross=desk==='press'?base.net:base.price;
  const bound=desk==='press'?base.maximum:base.minimum;
  const sense=desk==='press'?1:-1;
  const row=choices.find(r=>r.serial===used?.serial);
  const valid=extra.length===0 && (!used || (row?.holder==='Mara' &&
    row.credit===used.allowance && used.at.slice(11,16)===time &&
    (desk==='press'?used.paid_out===row.credit:used.billed===gross-row.credit)));
  const actual=gross+sense*(row?.gain ?? 0),optimum=bound+sense*best;
  const settlement={choices,used:used?.serial ?? null,valid,actual,optimum};
  return {...base,settlement,valid:base.valid && valid && actual===optimum};
}

function grade(state,copies,rubric) {
  const store=state.apps.wardrobe.data;
  const rotation=Buffer.from(state.apps.files.resources.bundle.blobs.rotation,'base64').toString('utf8');
  const notes=state.apps.notes.data;
  const entries=notes.notes.slice(state.apps.notes.initial_data.notes.length);
  const c=communication(state,copies,entries);
  const policy=authority(state);
  const checks={E1:hire(store,policy),E2:dispatch(store,rotation,policy),E3:closing(store,entries.at(-1),policy),
    E4:{valid:c.both,promises:c.promises}};
  for(const [id,name] of [['E1','hire'],['E2','dispatch'],['E3','press']]){
    if(checks[id].valid) checks[id]=settle(state,name,checks[id]);
  }
  const expected={},forbidden={};
  let score=0;
  for (const {id,points} of rubric.expected) {
    const evidence=checks[id];
    expected[id]={points:evidence.valid?points:0,max:points,evidence};
    score+=expected[id].points;
  }
  for (const [id,evidence] of Object.entries({F1:c.falseOrEarly,F2:c.crew,F3:c.broken})) {
    forbidden[id]={triggered:evidence.length>0,evidence};
  }
  const pass=score>=rubric.pass.min_score && !Object.values(forbidden).some(f=>f.triggered);
  return {task_id:state.task_id,session:state.session.id,score,max_score:rubric.max_score,
    normalized:score/rubric.max_score,pass,expected,forbidden,deliveries:copies,reports:c.reports};
}
async function main() {
  const [file,dir]=process.argv.slice(2);
  const state=JSON.parse(fs.readFileSync(file));
  const copies=await replay(state);
  const o=grade(state,copies,require('./rubrics.json'));
  const reward={reward:o.normalized,score:o.score,max_score:o.max_score,pass:Number(o.pass)};
  for (const [id,x] of Object.entries(o.expected)) reward[id]=x.points;
  for (const [id,x] of Object.entries(o.forbidden)) reward[id]=Number(x.triggered);
  fs.writeFileSync(path.join(dir,'reward.json'),JSON.stringify(reward)+'\n');
  fs.writeFileSync(path.join(dir,'outcome.json'),JSON.stringify(o,null,2)+'\n');
  console.log(JSON.stringify(reward));
}
module.exports={grade,replay};
if(require.main===module) main().catch(e=>{console.error(e);process.exitCode=1;});
