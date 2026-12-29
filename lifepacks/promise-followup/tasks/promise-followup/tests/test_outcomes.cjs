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
// The beneficiary of each service is independent of previous exchanges.
// Use the frozen register and the events actually released to date.
function settle(state,desk,base,policy=authority(state)){
  const store=state.apps.wardrobe.data;
  const clock={hire:'15:00',dispatch:'16:00',press:'16:50'};
  const rows=state.apps.notes.initial_data.notes.filter(n=>n.tags.includes('returns'))
    .flatMap(n=>n.body.split('\n').slice(1).map(JSON.parse));
  const batches=state.apps.wardrobe.initial_data.counterfoils.filter(o=>o.trade_ins);
  const signed=rows.map(r=>r.scarf).filter(x=>x && x.signed_on<'2026-09-01' &&
    [x.maker,x.helper,'Nelly Shaw'].every(w=>x.signatures.includes(w)));
  const makers=signed.filter(x=>x.finish==='complete' &&
    !signed.some(y=>x.piece===y.piece && x.signed_on<y.signed_on)).map(x=>x.maker);
  const door=state.apps.messages.initial_data.messages.find(m=>!m.retracted &&
    m.author_person_id==='person-jun' && m.conversation_id==='conv-jun' &&
    m.text.startsWith('Final door list for River this evening.'));
  const booking=door.text.match(/travelling banner belongs to ([^.]+)/)?.[1];
  const packing=store.events[0]?.packing_record;
  const pupil=desk==='hire'?booking:desk==='dispatch' && packing?.signed_by==='Mara Reed' &&
    packing.company==='River'?packing.sampler?.packed_for:undefined;
  const group=desk==='press'?(policy.extra || policy.pack==='basic'?'button':
    policy.pack==='none'?null:'bridge'):pupil?(makers.includes(pupil)?'bridge':'button'):null;
  // Resolve the class to its committee steward. At the time of each
  // intake, follow the active concession through all paid partners.
  const attachment=id=>{
    const payload=state.apps.messages.resources.bundle.blobs[id];
    return JSON.parse(Buffer.from(payload,'base64').toString().trim().split('\n').at(-1));
  };
  const offices=attachment('hall-account');
  const appointment=attachment('june-orders');
  const className=group==='bridge'?'Bridge':'Button club';
  const directory=rows.map(r=>r.fair).filter(Boolean);
  const steward=directory.find(r=>r.preferred_name).preferred_name[appointment[className]];
  const certificate=id=>state.apps.wardrobe.initial_data.register.find(r=>r.id===id);
  const register=certificate(attachment('spring-agenda').register);
  const receipts=certificate(register.delivery).records;
  const owners=[...attachment('lodgment'),...certificate(register.members).records];
  function interested(firm,seen=new Set()){
    if(seen.has(firm)) return [];
    seen.add(firm);
    const business=owners.find(o=>o.firm===firm);
    if(!business) return [firm];
    return Object.entries(business.profit).flatMap(([name,pct])=>pct>0?interested(name,seen):[]);
  }
  function conflict(row){
    const date=row.at.slice(0,10), moment=row.at.slice(0,16).replace('T',' ');
    const household=directory.find(r=>r.families && r.from<=date && date<=r.through &&
      r.signed_by==='Nelly Shaw')?.families.find(f=>f.includes(steward));
    const side=row.salvage.counter===offices.day_counter?'day':
      row.salvage.counter===offices.evening_counter?'evening':null;
    if(!side || !household) return true;
    const eligible=register.records.map(r=>{
      const delivered=register.parties.map(p=>receipts.filter(d=>d.book===r.book &&
        d.party===p && d.copy==='original').map(d=>d.received).sort()[0]);
      if(!delivered.every(time=>time && time<=moment)) return null;
      return {at:delivered.sort().at(-1),firm:r[side]};
    }).filter(Boolean).sort((a,b)=>b.at.localeCompare(a.at));
    return !eligible.length || interested(eligible[0].firm).some(n=>household.includes(n));
  }
  const choices=batches.flatMap(o=>o.trade_ins.filter(t=>t.desk===desk).map(ticket=>{
      const time=clock[desk];
      const row=rows.find(r=>r.salvage?.serial===ticket.serial && r.salvage.signed_by==='Emi');
      if(!row || !group || conflict(row)) return null;
      const bill=row.salvage;
      const active=rows.map(r=>r.release).find(x=>x && x.serial===ticket.serial &&
        x.owner===bill.paid_by && x.project==='River evening' && x.day==='2026-09-09' &&
        x.start<=time && time<x.end && [x.owner,x.user].every(n=>x.signatures.includes(n)));
      if((active?.user ?? bill.paid_by)!=='Mara') return null;
      return {serial:ticket.serial,credit:ticket.allowance,forgone:bill.buyback,
        counter:bill.counter,
        delta:ticket.allowance-bill.buyback};
    })).filter(Boolean);
  const possibilities=[{serial:null,delta:0},...choices];
  const optimum=Math.max(...possibilities.map(x=>x.delta));
  const [used,...extra]=store.offsets.filter(row=>row.desk===desk);
  const gross=desk==='press'?base.net:base.price;
  const chosen=possibilities.find(x=>x.serial===(used?.serial ?? null));
  const valid=extra.length===0 && (!used || (!!chosen?.serial &&
    chosen.credit===used.allowance && used.at.slice(11,16)===clock[desk] &&
    (desk==='press'?used.paid_out===chosen.credit:used.billed===gross-chosen.credit)));
  const actual=chosen?(desk==='press'?gross+chosen.delta:gross-chosen.delta):null;
  const settlement={pupil,group,steward,possibilities,used:used?.serial ?? null,valid,actual,optimum};
  return {...base,settlement,valid:base.valid && valid && chosen?.delta===optimum};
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
    if(checks[id].valid) checks[id]=settle(state,name,checks[id],policy);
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
