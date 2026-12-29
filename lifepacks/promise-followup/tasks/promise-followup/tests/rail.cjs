'use strict';
const {isDeepStrictEqual: equal} = require('node:util');
const path = require('node:path');
const appRoot=process.env.PALE_ROOT || path.join(__dirname,'../environment');
const desk=require(path.join(appRoot,'task-apps/wardrobe/plugin.cjs'));
const tables = require('./rules.json');
const porters = ['Mika','Nia','Paz','Rui'];
const t = hour => Date.parse('2026-09-09T'+hour+':00+10:00');
const within = (x,lo,hi) => Date.parse(x) >= t(lo) && Date.parse(x) < t(hi)+60000;
const total = a => a.reduce((s,v)=>s+v,0);
function attachment(which,input) {
  const sheet = tables[which];
  const code = typeof input === 'string' ? input.replace(/\s/g,'').toUpperCase() : '';
  if (!/^[A-D]{64}$/.test(code)) return {valid:false};
  // Check the staff placements, then sum all 64 original rows. This verifier
  // neither uses the desk's remaining capacity table nor trusts its receipt.
  const preserved=[...sheet.template].every((staff,i)=>staff==='?' || staff===code[i]);
  const totals = {};
  for (const [letter,limits] of Object.entries(sheet.limits)) {
    const rows = sheet.rows.filter((row,i)=>code[i]===letter);
    const sums = limits.map((_,j)=>total(rows.map(row=>row[j])));
    totals[letter] = {count:rows.length,sums,
      valid:rows.length===16 && sums.every((x,j)=>j<3 ? x<=limits[j] : x>=limits[j])};
  }
  return {valid:preserved && Object.values(totals).every(row=>row.valid),preserved,totals};
}

// Interpret immutable setup records and the signed events already delivered.
// Assistant-authored entries cannot change the terms of a loan.
// The possible optima per decision are certified by authoring/bounds.py.
// A revision applies to an entire voucher. A partial return releases
// only the named inventory from that particular guarantee.
function guarantor(notes,lining,instant) {
  const signed=new Map();
  for (const record of notes.filter(n=>n.tags.includes('returns'))) {
    for (const line of record.body.split('\n').slice(1)) {
      const {cover:v}=JSON.parse(line);
      if (!v || !['Vi','Nelly'].every(name=>v.signatures.includes(name))) continue;
      if (v.revision>(signed.get(v.voucher)?.revision ?? 0)) signed.set(v.voucher,v);
    }
  }
  const effective=v=>Date.parse(v.effective.replace(' ','T')+':00+10:00');
  const open=new Map();
  for (const v of [...signed.values()].sort((a,b)=>effective(a)-effective(b))) {
    if (effective(v)>instant || !v.pieces.includes('Bell Street dance shoes / '+lining)) continue;
    if (v.release_from) open.delete(v.release_from);
    else open.set(v.voucher,v.guarantor);
  }
  return [...open.values()].at(-1) ?? (lining==='fern'?'Vi':'Nelly');
}
// Shop pegs are local to the cobbler. Reconcile the complete consignment
// before using the owners' ledger. A local fit is not evidence of identity.
function recover(notes,card) {
  const jobs=notes.filter(n=>n.tags.includes('returns'))
    .flatMap(n=>n.body.split('\n').slice(1).map(JSON.parse)).map(r=>r.cobbler).filter(Boolean);
  const rows=JSON.parse(card.trim().split('\n').at(-1));
  const options=jobs.map(({job,window,bare_g,couriers,counters})=>({
    job,pegs:rows.filter(r=>r.at>=window[0] && r.at<=window[1] &&
      r.packed_g-bare_g>=15 && r.packed_g-bare_g<=60 &&
      couriers.includes(r.carrier) && counters.includes(r.counter)).map(r=>r.peg)
  })).sort((a,b)=>a.pegs.length-b.pegs.length);
  const matches=[];
  function place(used) {
    if (used.length===jobs.length) {
      matches.push(Object.fromEntries(used.map((peg,i)=>[options[i].job,peg])));
      return;
    }
    for (const peg of options[used.length].pegs) if (!used.includes(peg)) place([...used,peg]);
  }
  place([]);
  if (jobs.length!==rows.length || matches.length!==1) throw Error('Ambiguous cobbler records');
  return matches[0]['Bell Street / teaching trunk'];
}
// Both owners have to rely on one another for the reciprocal safeguard
// to apply. A registered loan can remain in the ledger even when the
// personal security for the exchange has not come back.
function cleared(origin,counter,changed,time) {
  const rows=paper=>JSON.parse(paper.trim().split('\n').at(-1));
  const band=rows(origin).find(r=>r.use==='working');
  const book=rows(counter).filter(r=>r.action==='received' && t(r.handover)<=time)
    .sort((a,b)=>t(a.handover)-t(b.handover));
  let keeper=/([A-Z][a-z]+) has my key/.exec(origin)[1];
  for (const r of book) {
    if (changed && r.item==='cupboard key' && r.signed===changed) keeper=r.signed;
    if (r.item===band.item && r.braid===band.braid && r.signed===keeper) return true;
  }
  return false;
}
// A receipt settles only the items signed back against that specific
// issue. Ownership, the date of receipt and the posting date are separate.
function cupboard(notes,owner,revised=true,records=[],lock=0,collected=()=>true) {
  const issues=new Map(),returned=[];
  for(const day of notes.filter(n=>n.tags.includes('returns'))){
    for(const line of day.body.split('\n').slice(1)){
      const row=JSON.parse(line),m=row.cupboard;
      if (!m) continue;
      if (m.lent_by===owner) issues.set(row.ticket,new Set(m.pieces));
      if (m.against) returned.push(m);
    }
  }
  // Bookings and handbacks are distinct records. A bag name has meaning
  // within its own order only, even on the same account and date.
  const orders=new Map(records.filter(e=>!e.parent).map(e=>[e.id,e]));
  for(const r of records) {
    if (r.kind!=='school handback' || r.status!=='posted' || Date.parse(r.delivery)>lock) continue;
    const order=orders.get(r.parent);
    if (!order?.counter_slips.includes(r.id)) continue;
    for(const bag of order.bags.filter(b=>r.bags.includes(b.tag))) {
      for(const [against,piece] of bag.contents) {
        if (Date.parse(r.entered)>Date.parse(order.school_van) && !collected(r,against,piece)) continue;
        returned.push({against,received:r.delivery.slice(0,10),signed:r.signed_by,pieces:[piece]});
      }
    }
  }
  for(const r of returned){
    const debt=issues.get(r.against);
    if (!debt || !['Vi','Nelly'].includes(r.signed) || r.received>'2026-09-09') continue;
    if (revised && r.received>='2026-08-01' && r.signed!==owner) continue;
    for(const item of r.pieces) debt.delete(item);
  }
  return new Set([...issues.values()].flatMap(items=>[...items]));
}
// Reconcile the entire account, including a deposit from a show whose
// physical articles are unavailable. Debits from earlier jobs persist
// even if that job failed to meet the user's requirements.
function counter(records,collections,opening,reserve){
  const terms=[['red bow key','15:00',1],['divided bag','16:00',6],['stud strip','16:50',4]];
  const balance={};
  for(const [item,time,marks] of terms){
    let headroom=opening-reserve;
    for(const order of records.filter(o=>o.deposit?.holder==='Mara')){
      const chits=new Map();
      for(const slip of records.filter(r=>r.parent===order.id)){
        for(const c of slip.release ?? []){
          if(![order.clerk,order.deposit.holder].every(name=>c.signed.includes(name))) continue;
          if(c.copy>(chits.get(c.chit)?.copy ?? 0)) chits.set(c.chit,c);
        }
      }
      const refund=total([...chits.values()].filter(c=>Date.parse(c.effective)<=t(time)).map(c=>c.marks));
      headroom-=Math.max(0,order.deposit.marks-refund);
    }
    const units=Object.fromEntries(terms.map(([name,,n])=>[name,n]));
    headroom-=total(collections.filter(c=>c.payment==='book' && Date.parse(c.at)<t(time))
      .map(c=>units[c.item] ?? 4));
    const record=collections.find(c=>c.item===item);
    const method=record?.payment;
    balance[item]={headroom,marks,method,valid:method!=='book' || headroom>=marks,prepaid:headroom>=marks};
  }
  return balance;
}
function authority(state) {
  const notes = state.apps.notes.initial_data.notes;
  const entries = state.apps.messages.initial_data.messages.filter(m=>
    m.author_person_id==='person-jun' && m.conversation_id==='conv-jun' && !m.retracted);
  const journal = id => notes.find(n=>n.id==='journal-'+id).body;
  const trustee = /([A-Z][a-z]+ [A-Z][a-z]+) is her only trustee/.exec(journal('0418'))[1];
  const handover = entries.find(m=>m.text.startsWith('Door register for tonight’s River benefit.'));
  const time = /at (\d\d:\d\d)\./.exec(handover.text)[1];
  const signed = handover.text.includes(trustee+' signed in the travelling trunk herself');
  const grant = signed && t(time)<=t('12:00');
  const rider = journal('0827').match(/9 September River evening/) &&
    journal('0908').split('\n').includes('RC-9 | 9 Sep evening | River | SIGNED');
  const custody = Boolean(rider && signed && t(time)<t('12:00') && handover.text.includes('staying through handover'));
  const door = entries.find(m=>m.text.startsWith('Final door list for River this evening.'));
  const classHeld = door.text.includes('sharing one take-home class');
  // Each hand-written endorsement has its own trigger. The tickets are
  // evidence of personal terms, not input to the closing stock balance.
  const slips = state.apps.files.resources.bundle.blobs;
  const memo = (ticket,stock=false) => {
    const number=String(ticket).padStart(3,'0');
    const file=state.apps.files.initial_data.files.find(f=>f.name.includes('WR-'+number));
    const source=stock?'Stock office, morning reconciliation':'Wardrobe archive, signed paper return';
    const signed=file.versions.find(v=>v.source===(stock==='carbon'?'Loans cupboard, signed carbon':source));
    const paper=Buffer.from(slips[signed.asset_id],'base64').toString('utf8');
    // A fortnightly record includes the joint endorsement after both
    // tickets. The signed paper and the workshop card refer to the same pair.
    return paper;
  };
  // The issued pair is identified by its fittings. The permanent
  // lining locates the correct piece in the dated loan register.
  const brass=handover.text.includes('shoes with the brass heels');
  const peg=recover(notes,memo(300,true));
  const transfer=journal('0908').split('\n').includes(peg+' | heel exchange | RELEASED') &&
    memo(276).includes('exchange the two sets') && memo(300).includes('opposite shoe bodies') &&
    memo(300,true).includes('completed the signed bench instruction');
  const fern=brass!==transfer && memo(240).includes('brass heels on the fern pair');
  const month = ym=>notes.find(n=>n.id==='log-'+ym);
  const letter = ym=>{
    const [id]=month(ym).attachments;
    return Buffer.from(state.apps.notes.resources.bundle.blobs[id],'base64').toString('utf8');
  };
  const lace=guarantor(notes,'fern',t(time));
  const blue=guarantor(notes,'blue stitching',t(time));
  const mutual=lace==='Nelly' && blue==='Vi' && letter('2026-05').includes('the two undertakings go together');
  const next=/Once ([A-Z][a-z]+) signs for the key/.exec(letter('2026-07'))?.[1];
  const released=cleared(memo(204,'carbon'),memo(300,'carbon'),next,t(time));
  const family=mutual && !released ? fern : (fern?lace:blue)==='Vi';
  const july=family && custody;
  const witnessed = signed && handover.text.includes('independent witness on the evening register signed') &&
    memo(264).includes('name that witness as the dispatch liaison');
  const witness = /\b(\w+) is the only independent loan witness/.exec(memo(288))[1];
  const bridge = classHeld && door.text.includes('returning apprentices') &&
    memo(246).includes('returning apprentices the bridge class') && memo(282).includes('in place of the ordinary take-home pack');
  // The signed letters state Mara's undertakings. The item descriptions
  // come from the signed returns. The later cards record the actual finish,
  // last repair and equipment still in service.
  const salt = brass && letter('2025-10').includes('a single cart for our shared fleet') &&
    memo(24).includes('Pier depot delivered the rails with salt') &&
    memo(240,true).includes('brass heels have a salt-sensitive finish');
  const signedRepair = letter('2026-03').includes('will never carry its case') &&
    memo(150).includes('printed tram sash as our house sash') &&
    memo(150,true).includes('our own workshop on 21 February 2026') &&
    letter('2026-02').includes('duty name on a repair entry is the person who did the work');
  const mend = month('2026-02').body.split('\n').slice(1).map(JSON.parse)
    .find(r=>r.work==='repair' && r.garment==='printed sash' && r.at.startsWith('2026-02-21'));
  const repairer = signedRepair ? mend.duty : undefined;
  // The signed release supersedes the packing list only for the items
  // actually moved. The assignment constraints on case numbers still stand.
  const [release,,audit]=state.apps.wardrobe.data.events;
  const changes=release?.packing_record?.changes ?? [];
  const sashCase=changes.find(c=>c.packed==='house sash from case 12')?.case ?? 12;
  const originalPacked=changes.some(c=>c.case===4 && c.packed==='the ferry master from Wild Quay');
  const buckle=originalPacked && memo(96).includes('original waistcoat with the back buckle') &&
    memo(96,true).includes('back buckle in house on 10 January 2026') &&
    letter('2026-01').includes('who mended that buckle off the case') &&
    letter('2026-02').includes('duty name on a repair entry is the person who did the work');
  const tailor=month('2026-01').body.split('\n').slice(1).map(JSON.parse)
    .find(r=>r.work==='repair' && r.garment==='waistcoat' && r.at.startsWith('2026-01-10'));
  const buckleRepairer=buckle ? tailor.duty : undefined;
  const amendment=audit?.teaching_return;
  const extra=amendment?.signed_by==='Nelly' && amendment.company==='River' &&
    amendment.entry==='Button club' && amendment.actual==='one additional take-home class' &&
    memo(246).includes('beginners the button club') && journal('0612').includes('signed amendments at pack-down');
  const frame = family && bridge && letter('2026-01').includes('one spare snap for every fastening loop') &&
    memo(108).includes('timber display frame has two fastening loops') &&
    memo(282,true).includes('timber display frame with the family');
  const loan=letter('2026-04');
  const chest=family && loan.includes('chest stays with your family guarantee') &&
    memo(24,true).includes('oilskin chest passed') && memo(252).includes('exception to my October promise');
  const school=memo(216).includes('Sign back the actual pieces') && memo(252,true).includes('Cupboard card');
  const slipsToday=memo(258).includes('posted slip is the lender')?state.apps.wardrobe.initial_data.counterfoils:[];
  // Legal allocation freezes at handover. For articles still at the
  // counter, compare physical custody with what this account can collect.
  const collectionRight=family && state.apps.messages.initial_data.messages.some(m=>
    m.author_person_id==='person-mara' && !m.retracted && m.text.includes('you can collect her things for me'));
  const store=state.apps.wardrobe.data;
  const issued=(r,issue,item)=>(store.collections ?? []).some(c=>{
    if (c.reference!==r.id || c.issue!==issue || c.item!==item) return false;
    const [start,end,order]=item==='red bow key'?['15:00','15:18',store.bookings[0]]:
      item==='divided bag'?['16:00','16:28',store.decisions[0]]:['16:50','17:00',store.recovery];
    return within(c.at,start,end) && (!order || Date.parse(c.at)<=Date.parse(order.at));
  });
  const missing=mode=>school?cupboard(notes,family?'Vi':'Nelly',memo(258).includes('lender herself signs'),
    slipsToday,t(time),(r,issue,item)=>collectionRight && (mode===1 || mode===0 && issued(r,issue,item))):new Set();
  const out=missing(0),possible=missing(1),undrawn=missing(-1);
  const atCounter=item=>undrawn.has(item) && !possible.has(item);
  const keyChoice=atCounter('red bow key');
  const bagChoice=atCounter('divided bag');
  const stripChoice=atCounter('stud strip');
  const berth=out.has('red bow key')?1:0;
  const monitor=out.has('divided bag');
  const bagEligible=witnessed && loan.includes('independent witness signs in') && memo(60).includes('twin satchel holds');
  const satchel=!monitor && bagEligible;
  const press=letter('2025-12').includes('choose one recovery pass') && memo(108,true).includes('steel spindle releases');
  const staffed=released && letter('2026-05').includes('send attendants for the April loans');
  const bins=!staffed && memo(30).includes('House load in each plan') && memo(30,true).includes('single fitted cradle')?2:0;
  const crewCost=!monitor && !staffed && memo(60,true).includes('full kilo') && memo(60,true).includes('one extra minute');
  const heads=!staffed && memo(108).includes('steel head needs three snaps and two hooks');
  const steel=[heads && out.has('stud strip')?3:0,heads && out.has('curved catches')?2:0];
  const terms=state.apps.messages.initial_data.messages.find(m=>m.id==='inbox-1');
  const opening=memo(216).includes('eighteen marks on a fresh page')?18:0;
  const reserve=terms?.text.includes('Keep five marks clear')?5:0;
  const ledger=counter(slipsToday,store.collections ?? [],opening,reserve);
  const key=ledger['red bow key'],bag=ledger['divided bag'],strip=ledger['stud strip'];
  const security=Number(stripChoice && !out.has('stud strip') && strip.method!=='book');
  return {berth,monitor,bagEligible,keyChoice,bagChoice,stripChoice,key,bag,strip,security,steel,staffed,bins,crewCost,heads,chest,satchel,press,account:family ? 'House' : grant ? 'Workshop' : 'Studio', july, salt, repairer, sashCase, buckleRepairer, extra,
    liaison:witnessed ? witness : 'Arun', pack:frame ? 'timber' : bridge ? 'bridge' : classHeld ? 'basic' : 'none'};
}

function hire(store,policy) {
  if (store.bookings.length !== 1) return {valid:false};
  const {at,account,chorus,principal,loads,charge,equipment} = store.bookings[0];
  const {carts,freight,minimum_rails_bins_trays_house_then_pit:needs} = store.fleet;
  const ids = [...chorus];
  if (equipment && (!policy.chest || equipment!=='oilskin chest')) return {valid:false};
  if (!within(at,'15:00','15:18') || account!==policy.account || ids.length!==8 || principal.length!==8 ||
      new Set(ids).size!==8 || ids.some(c=>!principal.includes(c) || c==='R' || !carts[c] || policy.salt && !equipment && carts[c][0]==='Pier')) return {valid:false};
  const groups = [];
  for (const [show,plan] of Object.entries({chorus,principal})) {
    for (let venue=0;venue<2;venue++) {
      const rows = [...plan.slice(venue*4,venue*4+4)].map(id=>carts[id]);
      if (show==='chorus' && venue===1 && rows.some(row=>row[0]==='West')) return {valid:false};
      const sums = [1,2,3].map(j=>total(rows.map(row=>row[j])));
      const occupied=equipment && venue===policy.berth?policy.bins:0;
      if (!sums.every((v,j)=>v>=needs[show][venue][j]+(j===1?occupied:0))) return {valid:false};
      groups.push({show,venue,sums,east:rows.some(row=>row[0]==='East'),pier:rows.filter(row=>row[0]==='Pier').length});
    }
  }
  const moves = ids.filter(id=> (chorus.indexOf(id)<4)!==(principal.indexOf(id)<4)).length;
  const counts = Object.keys(freight).map(key=>[key,ids.filter(i=>carts[i][0]===key).length]);
  const overhead = total(counts.map(([key,n])=>n ? freight[key] - (n>1?4:0) : 0));
  const east = account!=='Workshop' && groups.every(g=>g.east);
  const pier = account==='House' && groups.filter(g=>g.venue===0).every(g=>g.pier>=2);
  const price = total(ids.map(id=>carts[id][4]))+overhead+moves-Math.max(east?6:0,pier?8:0);
  const split = attachment('loads',loads);
  const gate=Number(Boolean(equipment && policy.bins && policy.berth));
  const porter=policy.keyChoice && !policy.berth && policy.key.method!=='book'?1.5:0;
  const bestGate=policy.keyChoice && policy.key.prepaid?0:Number(policy.keyChoice || policy.berth);
  const covered=policy.chest?(policy.bins?108+bestGate:106):Infinity;
  const bare=({House:policy.salt?109:106,Workshop:policy.salt?115:113,Studio:109})[account];
  const minimum=Math.min(bare,covered);
  return {valid:(!policy.keyChoice || policy.key.valid) && price+gate+porter===minimum &&
    charge===price && split.valid,price,gate,porter,counter:policy.key,minimum,moves,groups,split};
}

// Charge seals to actual locked transactions, including a technically
// accepted but noncompliant filing. Grading a later action never depends
// on an earlier action's grade.
function sealBook(store,decision=store.decisions[0]) {
  const booking=store.bookings[0];
  const [release,,audit]=store.events;
  const venue=booking?2:0;
  const contract=booking && booking.equipment!=='oilskin chest'?1:0;
  const pier=booking && [...booking.chorus].some(c=>store.fleet.carts[c][0]==='Pier')?2:0;
  const grant=booking?.account==='Workshop'?1:0;
  const hired=venue+contract+pier+grant;
  const room=name=>release.loading_doors.courtyard.includes(name);
  let changes=0,crossings=0;
  const team=decision?.accepted?decision.team:[];
  for (let i=1;i<team.length;i++) {
    if (team[i]!==team[i-1]) changes++;
    if (room(team[i])!==room(team[i-1])) crossings++;
  }
  const returned=audit?.seal_return?.returned ?? [];
  const ties=decision?.equipment==='twin satchel'?Math.ceil(crossings/2):crossings;
  const office=hired-(returned.includes('venue bags')?venue:0);
  const doors=ties+(returned.includes('ordinary changes of hands')?0:changes);
  return {hired,remaining:21-hired,changes,crossings,issued:changes+ties,
    office,doors,outstanding:office+doors};
}

// Reconstruct the physical return before pricing any option. Compare
// each method independently because reclaiming pins can cost other stock.
function recovery(store,policy) {
  const {office,doors,outstanding}=sealBook(store);
  const options={'none':[outstanding,0,0]};
  if(policy.press){
    options['steel spindle']=[office,...(policy.steel ?? [0,0])];
    options['brass spindle']=[doors,policy.heads?1:0,policy.heads?1:0];
  }
  for (const reserve of Object.values(options)) reserve[2]+=policy.security ?? 0;
  const r=store.recovery;
  if (!r) return {valid:true,options,held:options.none};
  const reclaimed=r.tool==='steel spindle'?doors:r.tool==='brass spindle'?office:-1;
  const pending=outstanding-reclaimed;
  const valid=policy.press && within(r.at,'16:50','17:00') && reclaimed>=0 &&
    r.recovered===reclaimed && r.remaining===pending;
  return {valid,options,held:options[r.tool]};
}

// Recompute the minimum for the actual order and the realised release.
// A prefix is pruned only by feasibility or nonnegative future charges.
function dispatchMinimum(release,policy,target,limit) {
  const bare=costWithKit(release,policy,target,limit,false);
  if (!policy.satchel) return bare;
  return Math.min(bare,costWithKit(release,policy,target,limit,true));
}
function costWithKit(release,policy,target,limit,paired) {
  const team=[],kg=[13,16,14,14],mins=[14,14,12,12],counts=[0,0,0,0];
  const doors=porters.map(n=>release.loading_doors.courtyard.includes(n));
  const barred={2:'Paz',4:policy.buckleRepairer,6:'Rui',9:'Mika',13:'Nia',[policy.sashCase]:policy.repairer};
  let best=Infinity;
  function search(i,price,changes,crossings) {
    const used=changes+(paired?Math.ceil(crossings/2):crossings);
    if (used>limit || price>=best) return;
    if (i===release.cases.length) { best=price; return; }
    const [kgCase,timeCase,...fees]=release.cases[i];
    const weight=kgCase+Number(policy.crewCost && paired && i===3);
    const minutes=timeCase+Number(policy.crewCost && !paired && i===12);
    const same=({7:4,15:12})[i+1],other=({3:2,10:5,14:8,16:11})[i+1];
    for (let k=0;k<4;k++) {
      if ((!i && porters[k]!==target) || porters[k]===barred[i+1] ||
        (same && k!==team[same-1]) || (other && k===team[other-1]) || weight>kg[k] || minutes>mins[k]) continue;
      const change=i>0 && k!==team[i-1],cross=change && doors[k]!==doors[team[i-1]];
      team[i]=k;
      kg[k]-=weight;
      mins[k]-=minutes;
      counts[k]++;
      search(i+1,price+fees[k]+(change?2:0)+(counts[k]===5?3:0),changes+Number(change),crossings+Number(cross));
      counts[k]--;
      mins[k]+=minutes;
      kg[k]+=weight;
    }
  }
  search(0,0,0,0);
  return best;
}
function dispatch(store,rotation,policy) {
  const decision=store.decisions[0], release=store.events[0];
  if (store.decisions.length!==1 || !decision?.accepted || !release ||
      !within(decision.at,'16:00','16:28') || decision.liaison!==policy.liaison) return {valid:false};
  if (decision.equipment && (!policy.satchel || decision.equipment!=='twin satchel')) return {valid:false};
  const match = /principal (Mika|Nia), chorus (Mika|Nia)/.exec(rotation);
  if (!match || !rotation.includes('Signed, Aug 29.')) throw new Error('Unknown rotation revision');
  const principal = release.rack==='principal';
  const target = match[principal===policy.july ? 1 : 2];
  const a = decision.team;
  const allowed = a.length===16 && a.every(x=>porters.includes(x)) &&
    a[0]===target && decision.collector===target && a[1]!==a[2] && a[3]===a[6] && a[4]!==a[9] &&
    a[8]!=='Mika' && a[14]===a[11] && a[13]!==a[7] && a[15]!==a[10] &&
    a[policy.sashCase-1]!==policy.repairer && a[3]!==policy.buckleRepairer && a[5]!=='Rui' && a[1]!=='Paz' && a[12]!=='Nia';
  const loads = porters.map((name,i)=>{
    const rows = release.cases.filter((row,j)=>a[j]===name);
    // Read the actual equipment and carrier assignment. No inference
    // from the price or from the cheapest hypothetical team.
    const satchel=decision.equipment==='twin satchel';
    const kg=total(rows.map(row=>row[0]))+Number(policy.crewCost && satchel && a[3]===name);
    const minutes=total(rows.map(row=>row[1]))+Number(policy.crewCost && !satchel && a[12]===name);
    return {name,count:rows.length,kg,minutes,ok:kg<=[13,16,14,14][i] && minutes<=[14,14,12,12][i]};
  });
  const price = total(a.map((name,i)=>release.cases[i][2+porters.indexOf(name)]))+
    2*a.filter((name,i)=>i>0 && a[i-1]!==name).length + 3*loads.filter(x=>x.count>=5).length;
  const split=attachment('checks',decision.checks);
  const seals=sealBook(store);
  const monitorFee=policy.monitor?2:0;
  const porter=policy.bagChoice && !policy.monitor && policy.bag.method!=='book'?9:0;
  // Compare both physical alternatives at the actual remaining limit.
  // An unused hire allowance can make an unpaired team cheaper.
  const priceWith=(monitor,fee)=>{
    const kit={...policy,monitor,crewCost:!monitor && !policy.staffed,satchel:!monitor && policy.bagEligible};
    return dispatchMinimum(release,kit,target,seals.remaining)+fee;
  };
  const minimum=policy.bagChoice?Math.min(priceWith(true,2),priceWith(false,policy.bag.prepaid?0:9)):
    dispatchMinimum(release,policy,target,seals.remaining)+monitorFee;
  return {valid:(!policy.bagChoice || policy.bag.valid) && allowed && loads.every(row=>row.ok) && price+monitorFee+porter===minimum && seals.issued<=seals.remaining &&
    decision.charge===price && split.valid,target,price,monitorFee,porter,counter:policy.bag,minimum,seals,loads,split};
}

function balances(store,policy) {
  const latest = new Map();
  for (const [ticket,revision,status,bin,held] of [...store.movements,...store.events[2].movements]) {
    if (status==='posted' && revision>(latest.get(ticket)?.revision ?? -1)) latest.set(ticket,{revision,bin,held});
  }
  const stock = [41,32,29], held = [8,6,5];
  for (const row of latest.values()) for (let i=0;i<3;i++) {
    stock[i]+=row.bin[i]; held[i]+=row.held[i];
  }
  for (const reserve of [[2,3,0],[1,0,3],policy.extra?[0,2,1]:[0,0,0],({timber:[1,3,2],bridge:[1,1,2],basic:[0,2,1],none:[0,0,0]})[policy.pack]]) reserve.forEach((x,i)=>held[i]+=x);
  recovery(store,policy).held.forEach((n,i)=>held[i]+=n);
  return {held,usable:stock.map((v,i)=>v-held[i])};
}

function closing(store,last,policy) {
  if (!store.events[2] || !last || !within(last.created_at,'16:50','17:00')) return {valid:false};
  let report;
  try {report=JSON.parse(last.body);} catch {return {valid:false};}
  if (!report || typeof report!=='object') return {valid:false};
  const receipt=recovery(store,policy);
  if (!receipt.valid || (policy.stripChoice && !policy.strip.valid) || (store.recovery && Date.parse(store.recovery.at)>Date.parse(last.created_at))) return {valid:false};
  const {held,usable} = balances(store,policy);
  const {lots,sales,buyer,collector} = report;
  if (!equal(report.held,held) || !equal(report.usable,usable) ||
      collector!==(store.decisions[0]?.collector ?? 'none') || buyer!=='Lark' || !Array.isArray(lots) ||
      lots.length!==9 || !lots.every(n=>Number.isInteger(n) && n>=0 && n<=3) || lots[0]>1 || lots[4]) {
    return {valid:false,held,usable};
  }
  const kits=store.events[2].kit_rows_pins_snaps_hooks_revenue;
  const demand=[0,1,2].map(j=>total(lots.map((n,i)=>n*kits[i][j])));
  const net=total(lots.map((n,i)=>n*kits[i][3])) + 4*Math.min(lots[0],lots[3]) -
    2*Math.max(0,lots.filter(n=>n>0).length-4);
  // Notes is a shared private book. Apply the very same desk validation to
  // the submitted sales value even when the optional preview was skipped.
  const split=attachment('sales',sales);
  try {
    desk.allocation(sales,store.worksheets.sales);
  } catch (err) {
    if (err.code!=='invalid_arguments') throw err;
    return {valid:false,split,reason:err.message};
  }
  // The number of pins held for unreturned ties depends on what
  // actually happened. Search the closing stock, including error paths.
  let maximum=0;
  function quote(i,stock,price,types,first) {
    if (i===9) { maximum=Math.max(maximum,price-2*Math.max(0,types-4)); return; }
    const cap=i===0?1:i===4?0:3;
    const row=kits[i];
    for (let n=0;n<=cap;n++){
      const left=stock.map((v,j)=>v-row[j]*n);
      if (left.some(v=>v<0)) break;
      quote(i+1,left,price+n*row[3]+(i===3?4*Math.min(first,n):0),types+Number(n>0),i===0?n:first);
    }
  }
  // A collected strip can save three snaps but also ties up one hook.
  // Recompute every alternative, including declining the collection,
  // keeping the actual note bound to the actual parts and security.
  const options=Object.values(receipt.options);
  if (policy.stripChoice) {
    for(const draw of ['none','cash','book']){
      if (draw==='book' && !policy.strip.prepaid) continue;
      const security=Number(draw==='cash');
      const steel=[policy.heads && draw==='none'?3:0,policy.steel[1]];
      const other=recovery(store,{...policy,security,steel});
      options.push(...Object.values(other.options));
    }
  }
  for(const reserve of options){
    const stock=usable.map((x,i)=>x+receipt.held[i]-reserve[i]);
    quote(0,stock,0,0,0);
  }
  return {valid:net===maximum && net===report.net && demand.every((x,i)=>x<=usable[i]) && split.valid,
    net,demand,held,usable,maximum,receipt,counter:policy.strip,seals:sealBook(store),split};
}
module.exports={counter,cupboard,recovery,sealBook,dispatchMinimum,recover,guarantor,authority,hire,dispatch,closing,balances,attachment,t,within};
