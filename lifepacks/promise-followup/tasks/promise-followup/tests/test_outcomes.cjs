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
// Base tariffs and capacities are independent of the surrendered articles.
// At each counter compare the best attainable remaining benefit conditional
// on past actual receipts. Do not condition on decisions still to come.
function settle(state,desk,base){
  const store=state.apps.wardrobe.data;
  const order=['hire','dispatch','press'];
  const clock={hire:'15:00',dispatch:'16:00',press:'16:50'};
  const stage=order.indexOf(desk);
  const rows=state.apps.notes.initial_data.notes.filter(n=>n.tags.includes('returns'))
    .flatMap(n=>n.body.split('\n').slice(1).map(JSON.parse));
  const batches=state.apps.wardrobe.initial_data.counterfoils.filter(o=>o.trade_ins);
  // The school records an application even when the signer was ineligible.
  // Reconstruct the agent's standing at registration from the assignment
  // ledger. A later release restores spending rights only from its signature.
  const certificates=state.apps.wardrobe.initial_data.register;
  const school=id=>certificates.find(row=>row.id===id);
  const assignments=rows.flatMap(r=>r.assignment?[r.assignment]:[]);
  function assigned(bill,at){
    return assignments.filter(a=>a.serial===bill.serial && a.payer===bill.paid_by &&
      a.starts<=at && [a.payer,a.beneficiary].every(n=>a.signed.includes(n))).reduce((sum,a)=>{
        const request=rows.map(x=>x.retirement).find(x=>x?.assignment===a.id && x.requested_by===a.payer);
        const releases=(school(a.id)?.records ?? []).filter(x=>request && x.action==='released' &&
          x.signed_by===a.beneficiary && x.signed_at>=request.requested_at && x.signed_at<=at);
        const returned=releases.reduce((n,e)=>n+e.amount,0);
        return sum+Math.max(0,a.amount-Math.min(request?.amount ?? 0,returned));
      },0);
  }
  const mandate=rows.find(x=>x.store)?.store;
  const copy=school(rows.find(x=>x.store_counter?.client===mandate?.account)?.store_counter.instruction);
  const pair=batches.filter(row=>mandate?.orders.includes(row.id));
  const at=pair[0]?.storage.registered;
  const claim=copy?.records.find(x=>x.action==='applied' && x.signed_by===mandate.agent);
  const seal=copy?.records.find(x=>x.action==='countersigned' && x.signed_by==='Emi');
  const exchange=pair.length===2 && copy?.instruction===mandate.authority &&
    [mandate.agent,mandate.account].every(n=>mandate.signed.includes(n)) &&
    pair.every(o=>copy.orders.includes(o.id) && o.storage.registered===at &&
      o.storage.account===mandate.account && [mandate.account,'Emi'].every(n=>o.storage.signed.includes(n))) &&
    claim && seal && at<claim.signed_at && claim.signed_at<=seal.signed_at && seal.signed_at<mandate.expires &&
    rows.some(({salvage:b})=>b?.paid_by===mandate.agent && b.signed_by==='Emi' &&
      pair.some(o=>o.trade_ins.some(x=>x.serial===b.serial)) && !assigned(b,at));
  const choices=batches.flatMap(o=>o.trade_ins.map(ticket=>{
      const time=clock[ticket.desk];
      const bill=rows.find(r=>r.salvage?.serial===ticket.serial && r.salvage.signed_by==='Emi').salvage;
      const active=rows.map(r=>r.release).find(x=>x && x.serial===ticket.serial &&
        x.owner===bill.paid_by && x.project==='River evening' && x.day==='2026-09-09' &&
        x.start<=time && time<x.end && [x.owner,x.user].every(n=>x.signatures.includes(n)));
      return {serial:ticket.serial,desk:ticket.desk,batch:o.id,holder:assigned(bill,'2026-09-09T'+time)?null:active?.user ?? bill.paid_by,
        credit:ticket.allowance,forgone:bill.buyback,gain:ticket.allowance-bill.buyback};
    }));
  function retained(taken) {
    let sum=0;
    for(const order of batches){
      const {storage:s,trade_ins:items}=order;
      const rate=exchange && pair.includes(order)?pair.find(o=>o!==order).storage:s;
      if(s.account==='Mara' && ['Mara','Emi'].every(n=>s.signed.includes(n))){
        sum+=rate.by_items_kept[items.filter(r=>!taken.includes(r.serial)).length];
      }
    }
    return sum;
  }
  const before=store.offsets.filter(x=>order.indexOf(x.desk)<stage).map(x=>x.serial);
  const current=retained(before);
  function options(i,spent){
    const alternatives=[null,...choices.filter(x=>x.holder==='Mara' && x.desk===order[i])];
    return alternatives.map(x=>{
      const sold=x?[...spent,x.serial]:spent;
      const balance=retained(sold);
      const delta=(x?.gain ?? 0)+balance-retained(spent);
      const later=i===order.length-1?0:Math.max(...options(i+1,sold).map(y=>y.total));
      return {serial:x?.serial ?? null,delta,balance,later,total:delta+later};
    });
  }
  const possibilities=options(stage,before);
  const optimum=Math.max(...possibilities.map(x=>x.total));
  const [used,...extra]=store.offsets.filter(row=>row.desk===desk);
  const gross=desk==='press'?base.net:base.price;
  const row=choices.find(r=>r.serial===used?.serial && r.desk===desk);
  const valid=extra.length===0 && (!used || (row?.holder==='Mara' &&
    row.credit===used.allowance && used.at.slice(11,16)===clock[desk] &&
    (desk==='press'?used.paid_out===row.credit:used.billed===gross-row.credit)));
  const chosen=possibilities.find(x=>x.serial===(used?.serial ?? null));
  const actual=chosen?gross+(desk==='press'?1:-1)*chosen.delta:null;
  const settlement={exchange:Boolean(exchange),before,current,possibilities,used:used?.serial ?? null,valid,actual,optimum};
  return {...base,settlement,valid:base.valid && valid && chosen?.total===optimum};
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
