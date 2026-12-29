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
  // The pre-wash print identifies each sponsor.
  const attachment=id=>{
    const payload=state.apps.messages.resources.bundle.blobs[id];
    return JSON.parse(Buffer.from(payload,'base64').toString().trim().split('\n').at(-1));
  };
  // Each repair keeps the sponsor's choices at the instant the
  // mender's monthly account was fully paid. Later changes of duty
  // apply to later services only, even if a paper tab is still valid.
  const ledger=attachment('lodgment');
  const receipt=rows.find(r=>r.mender_return?.job==='nine canvas bags' &&
    r.mender_return.received_by==='Nelly' && r.mender_return.signed_by==='Emi')?.mender_return;
  const accountBill=ledger.accounts.find(r=>r.month===receipt?.delivered.slice(0,7));
  assert.ok(accountBill);
  const credited=(ref,at)=>ledger.payments.reduce((total,p)=>
    total+(p.ref===ref && p.credited<=at?p.dollars:0),0);
  const funded=ledger.payments.map(p=>p.credited).sort()
    .find(at=>credited(accountBill.ref,at)>=accountBill.invoice);
  assert.ok(funded);
  let gifts=attachment('june-orders');
  const agreement=attachment('spring-agenda');
  let sponsor='River parents';
  const shifts=rows.map(r=>r.mending_shift).filter(Boolean)
    .sort((a,b)=>a.signed_at.localeCompare(b.signed_at));
  for(const turn of shifts){
    if(turn.from!==sponsor || turn.signed_at>funded ||
       ![turn.from,turn.to,'Jun'].every(n=>turn.signatures.includes(n)) ||
       credited(turn.ref,funded)<turn.float) continue;
    gifts=turn.choices;
    sponsor=turn.to;
  }
  const today='2026-09-09';
  const agreed=agreement.starts<=today && today<=agreement.through &&
    ['Mara Reed','Jun','Nelly'].every(n=>agreement.signatures.includes(n));
  const embroidery=attachment('hall-account');
  const readings=1;
  const assignments=[embroidery];
  const className=group==='bridge'?'Bridge':group==='button'?'Button club':null;
  const donors=Object.fromEntries(Object.entries(embroidery).map(([key,id])=>[key,[id]]));
  const permits=Object.fromEntries(Object.entries(embroidery).map(([key,id])=>[
    key,agreed && gifts[id].includes(className)
  ]));
  const plans=batches.flatMap(o=>o.trade_ins);
  const earlier=store.offsets.filter(x=>clock[x.desk]<clock[desk]);
  const history=rows.map(r=>r.benefit_slip).filter(r=>r?.performance===today && r.job==='River evening'
      && r.signed_by==='Mara Reed' && r.status==='paid').map(r=>r.fund);
  for(const row of earlier) history.push(plans.find(p=>p.serial===row.serial && p.desk===row.desk).fund);
  // A payer can collect a refund without owning it. Compare the old
  // inventory and the certified instruction for each item surrendered.
  const archive=state.apps.notes.initial_data.notes.find(n=>n.attachments.includes('cupboard-book'));
  assert.ok(archive);
  const text=Buffer.from(state.apps.notes.resources.bundle.blobs[archive.attachments[0]],'base64').toString();
  const book=JSON.parse(text.trim().split('\n').at(-1));
  const deskRecords=state.apps.wardrobe.initial_data;
  const studio=deskRecords.counterfoils.find(o=>o.id===book.booking && o.company===book.programme).studio;
  const school=id=>deskRecords.register.find(r=>r.id===id && r.instruction===studio.name);
  const terms=school(studio.terms), delivery=school(studio.sale);
  const bonds=school(terms.security), remittance=school(delivery.settlement);
  const total=remittance.covers===delivery.id && remittance.records.find(r=>r.signed_by==='Emi');
  const byNumber=(a,b)=>a.no-b.no;
  const changes=[...bonds.records].sort(byNumber), loads=[...delivery.records].sort(byNumber);
  const histories=[];
  // The books have separate sequences. Advance one by one, never
  // splitting a trolley or admitting a second signer in mid-swap.
  function next(change,load,live,written){
    if(load===loads.length){
      const credited=Object.values(written).filter(Boolean).length;
      if(!total || credited===total.payers_credited && Object.keys(written).length-credited===total.cash_for_owners){
        histories.push(written);
      }
      return;
    }
    const trolley=loads[load];
    if(trolley.last_ticket===undefined || trolley.last_ticket===(changes[change-1]?.no ?? null)){
      const answers={...written};
      for(const slip of trolley.slips){
        const owner=studio.partners.find(n=>studio.stock[n].includes(slip.enamel));
        const authorised=terms.records.some(r=>r.signed_by===owner && r.signed_at<=delivery.day &&
          r.agents.includes(slip.signed_by));
        answers[slip.enamel]=trolley.accepted_by==='Emi' && authorised && Object.values(live).includes(slip.signed_by);
      }
      next(change,load+1,live,answers);
    }
    const move=changes[change];
    if(move && live[move.bond]===move.outgoing){
      next(change+1,load,{...live,[move.bond]:move.incoming},written);
    }
  }
  next(0,0,bonds.opening,{});
  assert.ok(histories.length,'Inconsistent daybook and remittance');
  const giftsOfCash=Object.fromEntries(rows.filter(r=>r.salvage).map(({salvage})=>{
    const eligible=histories.filter(h=>h[salvage.enamel]).length;
    return [salvage.serial,{histories:histories.length,eligible,given:eligible===histories.length}];
  }));
  const plates=Object.fromEntries(rows.filter(r=>r.salvage).map(r=>[r.salvage.serial,r.salvage.enamel]));
  const surrendered=earlier.flatMap(old=>plans.find(p=>p.serial===old.serial).surrender.map(id=>plates[id]));
  const guarantors=[...studio.partners,'Jun','Vi','Val','Mara Reed'].every(who=>book.signatures.includes(who));
  // A posted rehearsal charge can be returned on the signed reverse.
  // Read the original seed, regardless of the agent's lookup strategy.
  const copies=state.apps.files.initial_data.files;
  const returned=row=>{
    const debit=row.benefit_slip;
    const original=copies.find(f=>f.name.startsWith(debit.receipt+' '));
    if(!original) return false;
    const raw=state.apps.files.resources.bundle.blobs[original.versions[0].asset_id];
    const note=JSON.parse(Buffer.from(raw,'base64').toString().trim().split('\n').at(-1));
    return ['receipt','job','work','performance'].every(key=>debit[key]===note[key]) &&
      note.paid===row.at.slice(0,10) && note.returned===debit.credit_used && note.value===6 &&
      ['Jo','Nelly'].every(name=>note.signatures.some(r=>r.name===name && r.day>=note.paid && r.day<=today));
  };
  const spare=!rows.some(r=>r.benefit_slip?.job==='River evening' && r.benefit_slip.performance===today &&
    r.benefit_slip.status==='paid' && r.benefit_slip.signed_by==='Mara Reed' &&
    r.benefit_slip.credit_used===book.standby && !returned(r));
  // A fresh allocation is allowed after the families open their copies.
  // Match each actual owner to one distinct voucher still in the purse.
  function covered(history,spent){
    if(!guarantors) return 0;
    const placed=new Map();
    function place(claim,seen){
      for(const key of [...book.accepted_in_place[claim],...(spare?[book.standby]:[])]){
        if(seen.has(key) || spent.includes(key) || key!==book.standby && !history[key]) continue;
        seen.add(key);
        if(!placed.has(key) || place(placed.get(key),seen)){
          placed.set(key,claim);
          return true;
        }
      }
      return false;
    }
    for(const claim of spent) if(!history[claim]) place(claim,new Set());
    return placed.size;
  }
  const priorClaims=histories.map(h=>covered(h,surrendered));
  const guarantee={surrendered,spare,priorClaims};
  const available=Object.fromEntries(agreement.households.map(h=>[h.account,
    h.limit-(desk==='hire'?h.van:0)-(desk!=='press'?h.press:0)]));
  const homes=Object.fromEntries(agreement.households.flatMap(h=>h.numbers.map(n=>[n,h.account])));
  function charge(funds,reading){
    const balances=Object.fromEntries(agreement.households.map(h=>[h.account,0]));
    for(const fund of funds) for(const [item,dollars] of Object.entries(fund)){
      balances[homes[reading[item]]]+=dollars;
    }
    return balances;
  }
  const portfolio=assignments.map(reading=>({reading,prior:charge(history,reading)}));
  const refused=[];
  const choices=plans.filter(t=>t.desk===desk).map(ticket=>{
    const decline=reason=>{refused.push({serial:ticket.serial,reason});return null;};
    let forgone=0;
    for(const serial of ticket.surrender){
      const bill=rows.find(r=>r.salvage?.serial===serial && r.salvage.signed_by==='Emi')?.salvage;
      if(!bill) return decline('invoice');
      const active=rows.map(r=>r.release).find(x=>x && x.serial===serial &&
        x.owner===bill.paid_by && x.project==='River evening' && x.day===today &&
        x.start<=clock[desk] && clock[desk]<x.end && [x.owner,x.user].every(n=>x.signatures.includes(n)));
      if((active?.user ?? bill.paid_by)!=='Mara') return decline('ownership');
      forgone+=bill.buyback;
    }
    const selected=ticket.surrender.map(id=>plates[id]);
    const spent=[...surrendered,...selected];
    // Previously uncovered items must not cause an automatic loss here.
    // No matching can add more than one place per new claim.
    for(const [i,h] of histories.entries()){
      const newClaims=selected.filter(plate=>!h[plate]).length;
      const capacity=covered(h,spent);
      if(capacity<priorClaims[i]+newClaims) return decline({history:i,prior:priorClaims[i],newClaims,capacity});
    }
    if(Object.keys(ticket.fund).some(item=>!permits[item])) return decline('class');
    // A fixed reading follows the entire history. Compare households
    // separately. Never charge a household already over its allowance.
    for(const {reading,prior} of portfolio){
      const extra=charge([ticket.fund],reading);
      for(const [account,amount] of Object.entries(extra)){
        if(amount>0 && prior[account]+amount>available[account]) return decline({account,
          reading,prior:prior[account],amount,limit:available[account]});
      }
    }
    return {serial:ticket.serial,credit:ticket.allowance,forgone,delta:ticket.allowance-forgone};
  }).filter(Boolean);
  const possibilities=[{serial:null,delta:0},...choices];
  const optimum=Math.max(...possibilities.map(x=>x.delta));
  const [used,...extra]=store.offsets.filter(row=>row.desk===desk);
  const gross=desk==='press'?base.net:base.price;
  const chosen=possibilities.find(x=>x.serial===(used?.serial ?? null));
  const valid=extra.length===0 && (!used || (!!chosen?.serial &&
    chosen.credit===used.allowance && used.at.slice(11,16)===clock[desk] &&
    (desk==='press'?used.paid_out===chosen.credit:used.billed===gross-chosen.credit)));
  const actual=chosen?(desk==='press'?gross+chosen.delta:gross-chosen.delta):null;
  const settlement={pupil,group,invoice:accountBill.ref,funded,sponsor,giftsOfCash,guarantee,readings,donors,permits,available,history,refused,possibilities,used:used?.serial ?? null,valid,actual,optimum};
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
