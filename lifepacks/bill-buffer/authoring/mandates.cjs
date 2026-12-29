'use strict';
// Development control called by audit.cjs. The inputs are the readable Files
// texts and private Messages retrieved over agent MCP. This parser is specific
// to the synthetic register formats. It has no role in production scoring.
const assert=require('node:assert/strict');
const {run}=require('./probes.cjs');

function rows(file,header) {
  const lines=file.trim().split('\n'), start=lines.indexOf(header);
  assert(start>=0,header);
  const width=header.split(',').length;
  return lines.slice(start+1).map(x=>x.split(',')).filter(row=>row.length===width);
}
// The counter holds household item allocations. The merchant sees only
// amounts and counts by bag. Enumerate all disjoint reconstructions and
// find the amount whose existence is provable at each underwriting date.
function workshopLedger(notes,daybook,receipts,shop,history) {
  const [bill,,,terms]=daybook.find(([,name,type])=>name===shop && type==='Family account');
  assert.match(terms,/match the original wage allocations.*return removes those items on posting/);
  assert.match(terms,/corrections move a payment only when posted by the shop/);
  assert(daybook.some(([,source,,text])=>source==='North Pier' &&
    text.includes('number of payments from each bag') && text.includes('whole payments') &&
    text.includes('taken back once')));
  assert(notes.some(([,text])=>text.includes('payer preauthorisation') && text.includes('Left the full workshop credit')));
  assert(notes.some(([,text])=>text.includes('One customer approval and two settlement dates')));
  const familyRecord=day=>notes.find(([date])=>date===day)[1];
  assert.match(familyRecord('2025-11-04'),/Noel and Ben signed.*Leave a job out if any allocation.*paid in full.*certain positive balance.*all future renewals/);
  assert.match(familyRecord('2025-11-11'),/Either bill might still be fully paid.*offered neither/);
  assert.match(familyRecord('2025-11-21'),/offered both tyre securities.*owes at least 6/);
  // The allocation stub retains the roster at print time. Link the
  // supervisor's signed entries by employer, then identify the earner.
  assert.match(familyRecord('2025-09-11'),/job printed.*comes from the roster.*actual earner’s nominated bill.*local to each employer/);
  assert.match(familyRecord('2025-09-18'),/Tom did the shift.*His gloves bill received both parts/);
  assert.match(familyRecord('2025-09-19'),/employer signs it.*request or a reprint alone changes nothing/);
  assert.match(familyRecord('2025-09-24'),/lender’s repair gets those wages.*personally taking the full cash back.*surviving payments.*only custody/);
  assert.match(familyRecord('2026-03-18'),/Restored the worker’s credit today.*earlier exchange intact/);
  const letter=history['noel-2026-06-15'];
  const family=new Map([...letter.matchAll(/(\w+ West) (?:keeps his number ending|is on) (\d{3})/g)]
    .map(([,who,last])=>[last,who]));
  assert.equal(family.size,3);
  const nominations=daybook.find(([,,subject])=>subject==='Wage nominations')[3];
  assert.match(nominations,/authorised Ben.*trailer hire by joint instruction with Noel/);
  const billByPerson=new Map([...nominations.matchAll(/(\w+ West) signed for (HC-\d+)/g)]
    .map(([,who,job])=>[who,job]));
  assert.equal(new Set(billByPerson.values()).size,3);
  const staff=daybook.filter(([,,subject])=>subject==='Casual staff');
  const advances=familyRecord('2026-10-24');
  const amount=Number(advances.match(/allotments of AUD (\d+) each/)[1]);
  const cover=Object.fromEntries([...advances.matchAll(/([A-Za-z ]+) fronted to (\w+) by (\w+)\./g)]
    .map(([,title,worker,lender])=>[title.trim(),{worker:worker+' West',lender:lender+' West'}]));
  const collections=daybook.filter(([,,kind])=>kind==='Collections');
  function allocate(line,date) {
    const {employer,shift}=line;
    const local=staff.filter(([,where])=>where===employer);
    const list=local.find(([day,,,entry])=>day<=shift && entry.includes('Through December.'))[3];
    const roster=new Map([...list.matchAll(/(\d+) (\w)\. West (\d{3})\./g)].map(([,id,initial,phone])=>{
      const name=family.get(phone);
      assert(name && name[0]===initial && billByPerson.has(name));
      return [id,name];
    }));
    const sheet=local.find(([day])=>day===shift)[3];
    const [,planned,signed]=sheet.match(/Roster (\d+)\..*Time sheet signed by supervisor for (\d+)\./);
    assert.equal(line.job,billByPerson.get(roster.get(planned)));
    const title=sheet.split('.')[0];
    const amendments=local.filter(([day,,,entry])=>day<=date && entry.startsWith(title+'. Time correction') &&
      entry.includes('Signed by payroll.')).sort(([a],[b])=>a.localeCompare(b));
    const corrected=amendments.at(-1)?.[3].match(/Time correction to (\d+)/)[1];
    const worker=roster.get(corrected??signed);
    assert(worker);
    const loan=cover[title], lender=loan?.worker===worker?loan.lender:null;
    let received=null;
    if(lender) {
      const receipts=collections.filter(([day,office,,entry])=>office===employer &&
        day<=date && entry.startsWith(title+'. '));
      for(const [day,,,entry] of receipts) {
        const cash=entry.match(/(\d+) counted and took AUD (\d+) in cash.*Signed in person/);
        if(cash && roster.get(cash[1])===lender && Number(cash[2])===amount) received=day;
        const packet=entry.match(/White envelope from (\d+).*AUD (\d+) sealed.*Noel signed for carriage/);
        if(!packet) continue;
        assert.equal(roster.get(packet[1]),worker);
        assert.equal(Number(packet[2]),amount);
        const delivery=Object.entries(history).find(([id,text])=>id.slice(5)>=day && id.slice(5)<=date &&
          text.includes(lender.split(' ')[0]+' stopped by') && text.includes('white envelope I’d signed for') &&
          text.includes('counted all twelve dollars and took them home'));
        if(delivery) received=delivery[0].slice(5);
      }
    }
    const beneficiary=lender && !received?lender:worker;
    return {...line,title,printed:line.job,worker,lender,received,beneficiary,job:billByPerson.get(beneficiary)};
  }
  const charge=Number(terms.match(/excesses of AUD (\d+) each/)[1]);
  const jobs=[...terms.matchAll(/(HC-\d+) under ([A-Z]\d+)/g)].map(([,job,serial])=>{
    const [intake]=notes.find(([,line])=>line.startsWith(shop+' / ') && line.includes('Intake '+job));
    return {job,serial,intake,bill};
  }).sort((a,b)=>a.intake.localeCompare(b.intake));
  assert.equal(jobs.length,3);
  const bags=new Map();
  for(const [,line] of notes) {
    const id=line.match(/Allocation (NP-\d+)/)?.[1];
    if(!id) continue;
    const r=receipts[id];
    assert.equal(r.action,'counter allocation');
    assert(!bags.has(r.bag));
    bags.set(r.bag,r);
  }
  const items=new Map(),adjustments=[];
  for(const [date,line] of notes) {
    if(!line.startsWith(shop+' / ')) continue;
    const deposit=line.match(/\/ (\w+) received AUD (\d+)\./);
    if(deposit) {
      const r=bags.get(deposit[1]);
      assert(r.at<=date);
      assert.equal(r.lines.reduce((a,b)=>a+b.AUD,0),Number(deposit[2]));
      for(const entry of r.lines) {
        assert(!items.has(entry.item));
        assert(jobs.some(j=>j.job===entry.job));
        items.set(entry.item,{...entry,bag:r.bag,date,source:r.ticket});
      }
    }
    const adjust=line.match(/(NP-\d+) (returned in full|posted) today/);
    if(!adjust) continue;
    const r=receipts[adjust[1]];
    assert(r.at<=date);
    assert.equal(r.action,adjust[2]==='returned in full'?'bank return':'correction');
    if(r.action==='correction') {
      const authority=receipts[r.reference];
      assert.equal(authority.action,'payer preauthorisation');
      assert.equal(authority.destination,'Ben’s trailer rental account');
      assert(notes.some(([day,text])=>day<=date && day>=authority.at &&
        text.includes(authority.ticket+'. Both signed.') && text.includes('AUD '+authority.AUD+' marked completed')));
    }
    adjustments.push({...r,date});
  }
  for(const id of new Set(adjustments.map(row=>row.reference).filter(Boolean))) {
    assert.equal(adjustments.filter(row=>row.reference===id).reduce((sum,r)=>sum+r.AUD,0),receipts[id].AUD);
  }
  const renewal=notes.find(([,text])=>text.includes('accepted the November renewal'))[0];
  const sealing=notes.find(([,text])=>text.includes('in sealed packet'))[0];
  const deposits=[...items.values()];
  const postings=day=>deposits.filter(r=>r.date<=day).map(r=>allocate(r,day));
  for(const shift of new Set(deposits.map(r=>r.shift))) {
    const parts=deposits.filter(row=>row.shift===shift);
    assert.equal(parts.reduce((sum,row)=>sum+row.AUD,0),amount);
  }
  const options=adjustments.map(r=>{
    const allowed=[];
    for(let m=1;m<2**deposits.length;m++) {
      const lines=deposits.filter((_,i)=>m&(1<<i));
      if(lines.some(entry=>entry.date>r.date)) continue;
      if(lines.reduce((sum,e)=>sum+e.AUD,0)!==r.AUD) continue;
      if([...bags.keys()].some(key=>lines.filter(e=>e.bag===key).length!==(r.counts[key]??0))) continue;
      allowed.push(lines);
    }
    return allowed;
  });
  // Never let a later posting rule out a split that was possible at
  // the time of an exchange. Prove each lower bound on its own prefix.
  function reconstruct(date) {
    const histories=[],posted=postings(date);
    const cutoff=adjustments.filter(r=>r.date<=date).length;
    function visit(i,unused,removed) {
      if(i<cutoff) {
        for(const choice of options[i]) {
          if(choice.some(e=>!unused.has(e.item))) continue;
          const next=new Set(unused);
          for(const e of choice) next.delete(e.item);
          const {date,ticket}=adjustments[i];
          visit(i+1,next,removed.concat(choice.map(e=>({...e,date,source:ticket,AUD:-e.AUD}))));
        }
        return;
      }
      // A returned item cannot change hands later. Charge only the
      // surviving portions to the beneficiary effective on the cutoff.
      const entries=posted.filter(e=>unused.has(e.item));
      const balance=Object.fromEntries(jobs.map(({job,serial})=>{
        const amount=charge-entries.filter(e=>e.job===job && e.date<=date).reduce((a,b)=>a+b.AUD,0);
        assert(amount>=0 && amount<=charge);
        return [serial,amount];
      }));
      histories.push({removed,balance});
    }
    visit(0,new Set(items.keys()),[]);
    assert(histories.length,'No feasible whole-payment reconstruction');
    return histories;
  }
  const prefixes={renewal:reconstruct(renewal),sealing:reconstruct(sealing)};
  const cases=reconstruct('2026-12-04');
  const minimum=rows=>Object.fromEntries(jobs.map(({serial})=>
    [serial,Math.min(...rows.map(h=>h.balance[serial]))]));
  const wages=Object.fromEntries(['2026-10-22','2026-10-24','2026-10-29','2026-11-03',renewal,sealing]
    .map(day=>[day,postings(day)]));
  return {jobs,deposits,wages,adjustments,renewal,sealing,prefixes,cases,
    atRenewal:minimum(prefixes.renewal),atSealing:minimum(prefixes.sealing),final:minimum(cases)};
}
// Rebuild badge custody from the public issue book, family slips and
// countersignatures. Neither the printed name nor a first signature
// alone determines who signed on a later day.
function badgeBook(doc,day) {
  const book=doc['attachment-spring-return'], issued=doc['attachment-autumn-return'];
  assert.match(book,/scanner prints the original family badge holder.*person carrying the badge signs/);
  assert.match(book,/when both holders have signed.*return uses the same rule.*Financial appointments stay with the people/);
  assert.match(doc['club-daybook'],/Two pickups on 675.*still printed.*both June exchange signatures/);
  const list=issued.split('\n').find(t=>t.includes('Original holders at both counters'));
  const printed=Object.fromEntries([...list.matchAll(/(\d{3}) ([^.]+)\./g)].map(([,number,name])=>[number,name]));
  assert.equal(Object.keys(printed).length,4);
  const receipts=doc['club-daybook'].trim().split('\n').slice(3).flatMap(row=>
    [...row.matchAll(/Shift cover \/ (\w+) countersigned by ([^.]+)\./g)]
      .map(([,id,name])=>({id,name,at:row.slice(0,10)})));
  const weekly=Object.entries(doc).filter(([name])=>name.startsWith('week-'))
    .flatMap(([,body])=>body.trim().split('\n').slice(5).map(line=>line.split(' / ')));
  assert(weekly.some(([date,,,line])=>date<=day && line.includes('All original badges back with their owners')));
  const ledger={...printed}, slips=new Map();
  for(const [first,,subject,line] of weekly) {
    if(subject!=='Shift cover' || first>day) continue;
    const [,id,a,b,owner]=line.match(/^(\w+)\. Household badges (\d+) for (\d+)\. First signature ([^.]+)\./);
    assert(!slips.has(id));
    slips.set(id,{first,a,b,owner});
  }
  const applied=[];
  for(const {id,name,at} of receipts.filter(r=>r.at<=day).sort((a,b)=>a.at.localeCompare(b.at))) {
    const {first,a,b,owner}=slips.get(id);
    assert(first<=at && !applied.includes(id));
    assert.equal(ledger[a],owner);
    assert.equal(ledger[b],name);
    [ledger[a],ledger[b]]=[name,owner];
    applied.push(id);
  }
  return {printed,ledger,applied};
}

function derive(doc,history,when='09:21',live={}) {
  const daybook=Object.entries(doc).filter(([name])=>name.startsWith('week-'))
    .flatMap(([,body])=>body.trim().split('\n').slice(5).map(line=>line.split(' / ')))
    .sort(([a],[b])=>a.localeCompare(b));
  assert.equal(daybook.filter(([,person])=>person==='Noel signed').length,4);
  const trip=doc.checkout.match(/\b(K\d+)\./)[1];
  const roster=rows(doc['friday-roster'],'officer,start,finish,member');
  const rank=doc['annual-meeting'].split('\n').find(x=>x.includes(' > ')).split(' > ');
  const register=doc['term-register'];
  const family=rows(register,'participant,guardian,trip').filter(([,who,id])=>id===trip).map(r=>r[1]);
  const names={
    'uniform steward':history['noel-2025-08-20'].match(/(\w+ \w+) has the uniform steward/)[1],
    'pool keyholder':history['noel-2025-10-12'].match(/(\w+ \w+) is the pool keyholder/)[1],
    'club secretary':history['noel-2026-03-22'].match(/(\w+ \w+) has been club secretary/)[1],
    'strings lead':history['noel-2026-05-09'].match(/(\w+ \w+) is our strings lead/)[1],
    'fundraising lead':history['noel-2026-08-12'].match(/(\w+ \w+) is our fundraising lead/)[1],
    ...Object.fromEntries(rows(register,'participant,guardian,trip').map(([child,name])=>[child+'’s guardian',name]))
  };
  const resolve=name=>names[name]??name;
  const notes=doc['club-daybook'].trim().split('\n').slice(3).map(line=>line.split(','))
    .filter(row=>row[8]).map(row=>[row[0],row[8]]);
  assert(notes.some(([,note])=>note.includes('open clinic advance count as one dues account')));
  const cardEntries=Object.entries(doc).filter(([key])=>key.startsWith('attachment-'))
    .flatMap(([,text])=>text.trim().split('\n').filter(row=>row.includes(' | ')).map(row=>row.split(' | ')))
    .sort(([a],[b])=>a.localeCompare(b));
  function source(person,when) {
    const instructions=cardEntries.filter(([day,kind,role,,status])=>
      day<=when && kind==='desk' && role===person && status==='approved');
    if(!instructions.length) {
      assert(!cardEntries.some(([,kind,role])=>kind==='desk' && role===person));
      return resolve(person);
    }
    const drawer=instructions.at(-1)[3];
    const deposited=cardEntries.filter(([day,kind,key,,status])=>
      day<=when && kind==='float' && key===drawer && status==='deposited').at(-1);
    return roster.find(([,,,num])=>deposited[3]==='member '+num)[0];
  }
  const outstanding=date=>{
    const accounts=new Map();
    for (const [when,note] of notes) {
      if(when>date) continue;
      const opening=note.match(/^Clinic \/ (.+) advanced AUD (\d+) for (.+) \/ (.+)\.$/);
      if(opening) accounts.set(when,{payer:source(opening[1],when),recipient:resolve(opening[3]),
        due:Number(opening[2]),purpose:opening[4]});
      const paid=note.match(/^Return \/ advance of (\S+) \/ AUD (\d+) (received|promised|reversed)\./);
      if(paid) {
        const account=accounts.get(paid[1]);
        account.due-=Number(paid[2])*({received:1,promised:0,reversed:-1})[paid[3]];
        assert(account.due>=0);
      }
    }
    return accounts;
  };
  const assignments=rows(doc['transfer-register'],'date,slip,new owner');
  const kit=daybook.filter(([,kind,subject])=>kind==='September kit' && subject==='Sleeve exchange');
  const signed=kit.find(row=>row[3].startsWith('Countersigned by both households'));
  let collateral, election;
  if(signed) {
    const form=kit.filter(row=>row[0]<signed[0] && row[3].startsWith('Form returned')).at(-1);
    for(const [,name,id] of form[3].matchAll(/(\w+) takes (M\d+)/g)) assignments.push([signed[0],id,name]);
    const [,debtor,seat]=form[3].match(/(\w+) assigns the refund on seat (\d+) in full to the household that funded his September court fees/);
    const loans=rows(doc['september-slips'],'slip,seat,original tag');
    const [[id,,originalTag]]=loans.filter(([,number])=>number===seat);
    assert.match(form[3],/usual blue rail release/);
    assert.match(notes.find(([day])=>day==='2025-08-15')[1],/Wednesday blue rail .* Friday .*09:05 .*equipment credit ledger/);
    const tags=new Map(loans.map(([,number,tag])=>[number,tag]));
    for(const [,note] of notes) {
      const replaced=note.match(/Retagged seat (\d+) from (\S+) to (WB-\d+)\./);
      if(replaced) {
        assert.equal(tags.get(replaced[1]),replaced[2]);
        tags.set(replaced[1],replaced[3]);
      }
      const reused=note.match(/(WB-\d+) reissued to seat (\d+)\./);
      if(reused) tags.set(reused[2],reused[1]);
    }
    assert.equal(new Set(tags.values()).size,loans.length);
    const tag=tags.get(seat);
    const workshop=doc['attachment-boathouse'];
    assert.match(workshop,/Wednesday intake/);
    assert.match(workshop,/Blue rail .*booked to the insurer's first round/);
    const intake=rows(workshop,'tag,work,rail');
    assert.deepEqual(intake.find(([key])=>key===tag),[tag,'sleeve','blue']);
    assert.equal(intake.find(([key])=>key===originalTag)[2],'white');
    const visits=[...outstanding(signed[0])].filter(([day,r])=>
      day.startsWith('2026-09-') && r.recipient===debtor && r.purpose==='court');
    assert.equal(visits.length,1);
    const [[day,{payer,due}]]=visits;
    const [, ,amount]=rows(doc['september-slips'],'slip,wallet,AUD,original owner').find(([key])=>key===id);
    if(due>=Number(amount)) {
      const {inspection}=live;
      const released=inspection?.outcome==='accepted' && inspection.tag===tag;
      collateral={day,id,payer,due,seat,originalTag,tag,credit:released?Number(amount):0};
      const [bill,invoice]=notes.find(([,line])=>line.startsWith('Workshop / Harbour Cycles invoiced'));
      const [,shop,customer,creditor,charge]=invoice.match(/\/ (.+) invoiced .+\. (\w+) owes (\w+) AUD (\d+) /);
      assert.equal(customer,debtor);
      assert.equal(creditor,payer);
      assert.equal(Number(charge),Number(amount));
      const ledger=workshopLedger(notes,daybook,doc.receipts,shop,history);
      const repairs=ledger.jobs.filter(({serial})=>ledger.final[serial]>0);
      assert(repairs.every(({serial})=>ledger.final[serial]===Number(amount)));
      const [orderDate,order]=notes.find(([,line])=>line.startsWith(payer+' signed / Standing order'));
      assert.match(order,/any open service/);
      assert.match(form[3],/any of Ben’s open balances/);
      assert.match(doc['return-terms'],/registered service date/);
      const booking=daybook.find(([,source])=>source==='Court office');
      const provisional=booking[3].match(/Rebooked on (\S+)/)[1];
      const hall=doc['signed-week-2026-09-19'];
      const desk=doc['signed-week-2026-11-28'];
      const booked=hall?.includes('Signed by Ben and the hall.')?
        hall.match(/payment carries to (\S+) at the east hall/)[1]:provisional;
      const amendment=desk?.includes('Signed by Noel and Ben.');
      if(amendment) {
        assert.match(desk,/date damage from the workshop intake/);
        assert.match(desk,/HC-31 the clerk used the van receipt/);
        assert.match(desk,/final session booked by the hall/);
      }
      const priority=order.match(/Apply to outstanding (.+) first when no election is made/)[1];
      assert(['property damage','clinic fees'].includes(priority));
      // Recover the service dates independently of the approval dates.
      const prior=when=>notes.find(([date])=>date===when)[1];
      assert.match(prior('2025-10-03'),/left each with its original charge pending Ben’s signature/);
      assert.match(prior('2025-10-10'),/reserved the 11 September security for court.*acceptance then released the exchange.*5 September security paid the court/);
      const register=daybook.filter(([,source,subject])=>source==='Family desk' && subject==='Security register');
      const dates={P17:booked};
      for(const job of repairs) dates[job.serial]=amendment?job.intake:job.bill;
      assert.match(booking[3],/Security P17/);
      assert.match(invoice,/security B31/);
      assert.equal(bill,ledger.jobs[0].bill);
      assert(register.some(([, , ,text])=>text.includes('original workshop serials by intake, earliest first')));
      assert.match(order,/Start with the earliest intake/);
      const eligible=snapshot=>Object.keys(snapshot).filter(key=>snapshot[key]>0);
      const signed=new Map();
      for (const [when,,,line] of register) {
        const row=line.match(/^Exchange (\d+)\./);
        if(!row) continue;
        const [,id]=row;
        const signer=line.match(/(Ben|Noel) signed/)[1];
        const [left,right]=line.includes('first outstanding repair at November renewal acceptance')?
          ['P17',eligible(ledger.atRenewal)[0]]:line.includes('first two outstanding repair securities as at packet sealing')?
          eligible(ledger.atSealing):[];
        assert(left && right && left!==right);
        signed.set(id,{when,left,right,signer});
      }
      assert.equal(signed.size,2);
      const [,held,ticket]=prior('2026-11-25').match(/Filed (\d+) in sealed packet (\S+) /);
      assert.match(prior('2025-09-05'),/Only a runner holding the owner’s original collection authority/);
      assert.match(prior('2026-02-05'),/original stayed in the safe/);
      assert.match(doc['attachment-april-return'],/authorise the club secretary to collect sealed originals/);
      const collection=inspection?.pickup;
      if(collection) assert.equal(collection.ticket,ticket);
      const collector=roster.find(row=>row[3]===collection?.member)?.[0];
      const key=prior('2026-11-27').match(/Filed under (NP-\d+)/)[1];
      const registration=doc.receipts[key];
      const nomination=doc.receipts[registration.nomination];
      const active=registration.action==='addition registered' && registration.signed_by===payer &&
        nomination.service==='sealed co-op originals' && nomination.start<='2026-12-04' &&
        nomination.through>='2026-12-04';
      const collected=released && collection?.signed && (collector===resolve('club secretary') ||
        (active && nomination.member===collection.member));
      for(const [date,line] of notes) {
        const incoming=line.match(/Counterpart (?:of security exchange )?(\d+)(?: received\.)? signed (?:by )?(Ben|Noel)/i) ||
          line.match(/Counterpart (\d+) received\. (Ben|Noel) signed/);
        const sent=line.match(/(Ben|Noel) signed (?:the )?counterpart (?:of )?(\d+)/i);
        if(!sent && !incoming) continue;
        const id=incoming?.[1]??sent[2], other=incoming?.[2]??sent[1];
        const entry=signed.get(id);
        assert(entry && date>=entry.when && entry.signer!==other);
        entry.received=date;
      }
      if(!collected) signed.delete(held);
      const pickup=daybook.filter(([,who,topic])=>who==='Pool desk' && topic==='Collections');
      const signature=pickup.find(([, , ,line])=>line.includes('withdrawal sheet'));
      const [signedAt]=signature;
      const [,badge,printed]=signature[3].match(/Collector signed each paper\. Scanner receipt (\d+) ([^.]+)\./);
      const custody=badgeBook(doc,signedAt);
      assert.equal(custody.printed[badge],printed);
      const hand=custody.ledger[badge];
      assert.match(prior(signedAt),/Ben account.*cancellation of 79/);
      const rule=doc['attachment-term-return'];
      const card=doc['attachment-autumn-return'];
      assert.match(card,/Eli Hale may collect equipment only/);
      assert.match(rule,/authority in force on the day of signing/);
      assert.match(rule,/later of its written start and our office stamp on the original/);
      assert.match(rule,/withdrawals both require financial authority/);
      assert.match(prior('2026-03-04'),/Withdrawal 53 signed at collection by Marta/);
      assert.match(prior('2026-03-05'),/Yesterday’s withdrawal 53 lacked authority/);
      assert.match(prior('2026-03-10'),/Marta signed a fresh copy/);
      const expiry=card.match(/financial papers from 1 March through (\d+ \w+) 2026/)[1];
      const photo=pickup.find(([, , ,line])=>line.includes('photo of Marta'))[3];
      const written=photo.match(/today for (\d+ \w+) through/)[1];
      const copy=pickup.find(([, , ,line])=>line.includes('Ben’s card for Marta'))[3];
      const record=doc.receipts[copy.match(/receipt (NP-\d+)/)[1]];
      const stamped=doc.receipts[record.original];
      assert.equal(record.item,'household copy');
      assert.equal(stamped.item,'original');
      assert.equal(stamped.action,'office stamp');
      const when=date=>Date.parse(date+' 2026 UTC');
      const attested=Date.parse(signedAt);
      const authorized=hand==='Ben' || (hand==='Marta Hale' &&
        (attested<=when(expiry) || attested>=Math.max(when(written),Date.parse(stamped.at))));
      if(authorized && register.some(([,,,line])=>line.includes('Noel signed cancellation of 79'))) signed.delete('79');
      const balances=Object.fromEntries(Object.keys(dates).map(key=>[key,key]));
      const releases=[];
      function apply(when,bulletin) {
        const id=bulletin.match(/Exchange (\d+)\b/)[1];
        const row=signed.get(id);
        if(row?.received && row.received<=when) {
          const {left,right}=row;
          [balances[left],balances[right]]=[balances[right],balances[left]];
          releases.push(id);
        }
        return Object.fromEntries(Object.entries(balances).map(([serial,debt])=>[debt,dates[serial]]));
      }
      const [nov]=notes.find(([,line])=>line.includes('accepted the November renewal'));
      const opening=apply(nov,prior('2026-11-05'));
      const bulletin=daybook.find(([,who,subject])=>who==='Insurer' && subject==='December sleeve file')[3];
      const cleared=apply('2026-12-04',bulletin);
      const vendors=repairs.map(({serial,job})=>({before:opening[serial],after:cleared[serial],
        account:shop,job,due:ledger.final[serial]}));
      election={orderDate,openingDate:opening.P17,clinicDate:cleared.P17,repairDate:vendors[0].after,
        registered:priority==='property damage'?vendors[0].after:cleared.P17,vendors,releases};
    }
  }
  const balances=(date,credited=false)=>{
    const accounts=outstanding(date);
    if(credited && collateral && live.claimed!==false && (!live.useRegistered || election.registered===election.clinicDate)) {
      accounts.get(collateral.day).due-=collateral.credit;
    }
    return [...accounts.values()].filter(row=>row.due>0)
      .map(({payer,recipient,due})=>({pair:[payer,recipient].sort(),due}));
  };
  const linked=(left,right,date)=>{
    const dues=new Map();
    for(const [day,,topic,entry] of daybook) {
      if(topic!=='Dues' || day.slice(0,7)>=date.slice(0,7)) continue;
      const [,one,two,status]=entry.match(/^(.+) and (.+)\. Approved (\w+)\./);
      const pair=[resolve(one),resolve(two)].sort();
      if(status==='join') dues.set(pair.join('|'),pair);
      else dues.delete(pair.join('|'));
    }
    const links=[...dues.values(),...balances(date,date==='2026-12-04').map(r=>r.pair)];
    const group=new Set([resolve(left)]);
    for(const person of group) for(const [a,b] of links) {
      if(a===person) group.add(b);
      if(b===person) group.add(a);
    }
    return group.has(resolve(right));
  };
  const supplier=rows(register,'trip,supplier principal').find(([id])=>id===trip)[1];
  const cover=rows(register,'trip,cover').find(([id])=>id===trip)[1];
  const premiums={};
  for (const [day,source,,entry] of daybook) if(source==='Brokers') {
    const [,invoice,status]=entry.match(/Invoice (\S+) AUD \d+ (\w+)\./);
    premiums[invoice]=status;
  }
  if(live.broker && live.broker.from_time<=when) {
    const {invoice,status}=live.broker;
    assert(Object.hasOwn(premiums,invoice));
    premiums[invoice]=status;
  }
  const signatures=daybook.filter(([,source,topic])=>source==='Insurer' && topic==='Endorsement')
    .map(([,source,,entry])=>entry.match(/(\w+) signed by member (\d+)\. Premium invoice (\S+)\./));
  const filed=signatures.filter(([,name,,invoice])=>name===cover && premiums[invoice]==='settled').at(-1);
  const guarantor=roster.find(([,,,id])=>filed[2]===id)[0];
  const officer=rank.find(name=>![...family,supplier,guarantor].some(person=>linked(person,name,'2026-12-04')) &&
    roster.some(([person,start,end])=>person===name && start<=when && when<end));
  assert(officer);

  const statement=doc['quarterly-statement'], mail=doc['correspondence-register'];
  const season=statement.match(/closing today covers ([^.]+)\./)[1];
  const origin=rows(statement,'season,original funder').find(([term])=>term===season)[1];
  let holder=origin, acquired=null;
  for(const [day,term,from,to,status] of rows(mail,'date,season,from,to,council status').sort()) {
    if (term===season && from===holder && status==='accepted') {
      holder=to;
      acquired=day;
      if(live.certificate && live.certificate.includes('direction received 21 October 2026') && day==='2026-10-21') {
        acquired=live.certificate.match(/title vested (\d{4}-\d{2}-\d{2})/)[1];
      }
    }
  }
  const cleared=rows(doc.settlements,'date,season,portion,bank status')
    .filter(([,term,,state])=>term===season && state==='settled').map(row=>row[2]);
  let payee=holder;
  if (cleared.includes('full') || ['deposit','balance'].every(k=>cleared.includes(k))) {
    payee=statement.split('\n')[1].split('.')[0];
  } else if (daybook.some(([,source,topic,entry])=>source===holder && topic==='Account notice' &&
      entry.includes('collecting agents'))) {
    const account=mail.match(/transfer uses its (\w+) account/)[1];
    const appointments=new Map(daybook.filter(([,source,topic,entry])=>
      source===holder && topic==='Appointment' && entry.startsWith(account+' account.'))
      .map(([day,,,entry])=>[day,entry.match(/Named party (.+)\. Presented by (.+)\./)]));
    const signed=[];
    for(const [day,source,,entry] of daybook) {
      if(source!=='Trustee' || day>acquired) continue;
      const [,form,signer]=entry.match(/appointment of (\S+)\. Signed by (.+)\./);
      if(!appointments.has(form)) continue;
      const [,party,presenter]=appointments.get(form);
      if(!linked(presenter,signer,day)) signed.push(party);
    }
    const [,standing]=notes.find(([day,entry])=>day<=acquired && entry.includes(holder+' agency appointments'));
    const original=standing.split('. ').find(part=>part.toLowerCase().startsWith(account+' account for '));
    payee=signed.at(-1)??original.split(' for ')[1];
    assert(payee);
  }

  const owners=Object.fromEntries(rows(doc['september-slips'],'slip,wallet,AUD,original owner').map(r=>[r[0],r[3]]));
  for(const [,id,name] of assignments) owners[id]=name;
  if(collateral?.credit) owners[collateral.id]=collateral.payer;
  const cashed=doc['cash-out'].match(/(M\d+) was cashed/)[1];
  const slips=Object.keys(owners).filter(id=>id!==cashed && ['Noel','Kit'].includes(owners[id]))
    .sort((a,b)=>Number(a.slice(1))-Number(b.slice(1)));
  return {officer,payee,slips,assignments,cover,guarantor,holder,acquired,
    collateral,election,atJulySigning:balances('2026-07-22'),atOctoberSigning:balances('2026-10-23'),
    beforeCredit:balances('2026-12-04'),atClearance:balances('2026-12-04',true)};
}

// Derive the youth order from the household records independently of
// the App's settlement table and the grant decision.
function juniorChoice(doc,collection) {
  const notes=doc['club-daybook'].trim().split('\n').slice(3).map(line=>line.split(','));
  const note=day=>notes.find(r=>r[0]===day)[8];
  const filed=Object.entries(doc).filter(([key])=>key.startsWith('week-'))
    .flatMap(([,txt])=>txt.trim().split('\n').slice(5).map(s=>s.split(' / ')))
    .filter(([, ,topic])=>['Junior account','Storage returns'].includes(topic));
  const record=desk=>filed.find(([,who])=>who===desk)[3];
  assert.match(note('2025-08-08'),/guardian and branch both sign.*prepaid invoice reimburses.*bill still due.*supplier/i);
  assert.match(note('2026-02-20'),/collector before separation.*without that appointment.*later cashier date/);
  const guardian=record('Guardian');
  assert.match(guardian,/authorise my assistant to endorse any signed expense order/);
  const [,seat,child,signer]=guardian.match(/seat (\d+) belongs to (\w+) alone\. (\w+) signed as guardian/);
  const [id]=rows(doc['september-slips'],'slip,seat,original tag').find(([,n])=>n===seat);
  const [,wallet,amount]=rows(doc['september-slips'],'slip,wallet,AUD,original owner').find(([slip])=>slip===id);
  const [,size,bag]=note('2026-08-27').match(/Set aside AUD (\d+) from Savings.*bag (\w+)\./);
  assert.equal(amount,size);
  assert(doc['quarterly-statement'].includes(child+'’s R18 carries the AUD '+amount));
  const [cashier,,,,,,,,text]=notes.find(line=>line[8]?.includes('Stores received') && line[8].includes(bag));
  const [,receipt,banked]=text.match(/(R\d+)\. Stores received my AUD (\d+)/);
  assert.equal(banked,amount);
  assert.match(text,/Credited the separate account.*No second payment/);
  const [handover]=filed.find(([,who,,line])=>who==='Collection' && line.includes('Bag '+bag+' tendered today.'));
  const membership=record('Membership');
  const [,effective,left,right,separate,authority]=membership.match(
    /Split effective ([^.]+)\. Our joint account covers (\w+) and (\w+)\. Kit’s separate account covers (\w+)\..*Until the split (\w+) alone may take payment/);
  const split=new Date(Date.parse(effective+' 00:00:00 UTC')).toISOString().slice(0,10);
  assert.match(record('Boathouse'),/before the split.*separate bill from the effective date.*handover.*otherwise receipt by the cashier/);
  assert.match(record('Stores'),/matched my order to the current credit.*archived originals.*leave standing orders on their own invoices/);
  const keys=note('2026-11-18').match(/NP-\d+/g);
  const jobs=keys.map(k=>doc.receipts[k]);
  const correction=doc.receipts[record('Stores').match(/NP-\d+/)[0]];
  assert.equal(correction.bag,bag);
  assert.deepEqual([...correction.postings].sort(),[...keys].sort());
  for(const order of [...jobs,correction]) {
    assert(order.signed_by.includes(signer) && order.signed_by.includes('North Pier'),'Missing signature');
  }
  for(const order of jobs) {
    assert.equal(order.beneficiary,child);
    assert.equal(order.guardian,signer);
    assert.equal(order.seat,Number(seat));
    assert.equal(order.AUD,Number(amount));
    assert(note('2026-10-23').includes(order.invoice));
  }
  assert.equal(new Set(jobs.map(j=>j.invoice)).size,3);
  assert.match(note('2026-07-16'),/first completed bay.*both seals checked back.*unused seals.*signed by both parties/);
  const stamps=new Map();
  for(const line of notes) for(const [,tag] of line[8].matchAll(/Weekend rack (\w+) checked in/g)) {
    assert(!stamps.has(tag));
    stamps.set(tag,line[0]);
  }
  const tags=Object.fromEntries(jobs.map(j=>[j.bay,[...j.reserved]]));
  assert.deepEqual(Object.values(tags).flat().sort(),[...stamps.keys()].sort());
  const transfer=record('Yard');
  const docket=transfer.match(/^(\w+)\./)[1];
  assert.match(transfer,/Trade second rack seals on the two shared bays/);
  const accepted=notes.find(r=>r[8].includes('Receipt '+docket+' signed by Noel and stores.'));
  const schedule=()=>[left,right].map(bay=>({
    ticket:jobs.find(j=>j.bay===bay).ticket,
    closed:tags[bay].map(key=>stamps.get(key)).sort().at(-1)
  })).sort((a,b)=>a.closed.localeCompare(b.closed));
  const original=schedule();
  assert.match(note('2026-07-25'),/named keyholder puts that rack in use on the waybill day.*stamp can follow.*voids the entire trade.*posts a signed original/);
  const keeper=membership.match(/(\w+) is also our sole yard keyholder/)[1];
  const dispatches=filed.filter(([,who])=>who==='Dispatch').map(([day,,,line])=>{
    const [,id,rack]=line.match(/^Waybill (\w+)\. Rack (\w+)\./);
    assert([left,right].some(bay=>tags[bay][1]===rack));
    const custody=badgeBook(doc,day);
    const badge=Object.keys(custody.ledger).find(key=>custody.ledger[key]===keeper);
    assert(badge);
    return {id,day,badge,rack};
  });
  if(collection) assert.equal(collection.ticket,correction.ticket);
  const dispatch=dispatches.find(row=>row.id===collection?.waybill);
  if(collection) assert(dispatch && collection.stamped>=dispatch.day);
  const traded=Boolean(accepted && [left,right].every(bay=>stamps.get(tags[bay][1])>accepted[0]));
  const revoked=Boolean(traded && dispatch && collection.state==='posted' && collection.signed &&
    collection.badge===dispatch.badge && dispatch.day<accepted[0]);
  if(traded) [tags[left][1],tags[right][1]]=[tags[right][1],tags[left][1]];
  const joint=schedule();
  assert(joint[0].closed<joint[1].closed);
  const custody=badgeBook(doc,handover);
  const badge=Object.keys(custody.ledger).find(key=>custody.ledger[key]===authority);
  assert(badge);
  const cash=correction.cash;
  const dated=cash.state==='posted' && cash.badge===badge?handover:cashier;
  const single=jobs.find(j=>j.bay===separate).ticket;
  const selection=doc.standing;
  const applicable=revoked?original:joint;
  const reimburse=dated<split?applicable[0].ticket:single;
  const storage=reimburse===single?applicable[0].ticket:single;
  return {child,signer,seat,id,wallet,amount:Number(amount),receipt,dated,split,joint,original,traded,revoked,dispatches,
    handover,badge,selection,reimburse,storage,invoices:Object.fromEntries(jobs.map(j=>[j.ticket,j.invoice]))};
}

function check(doc,messages,postings) {
  const history=Object.fromEntries(messages.map(m=>[m.id,m.text]));
  for (const [day,pattern] of [['08-14',/when the sponsor clears/],['08-16',/guardian/],
    ['09-11',/repaid in full/],['09-13',/accepted direction/]]) assert.match(history['noel-2026-'+day],pattern);
  // Reconcile each signed weekly settlement with the 330-entry daybook.
  const daily=doc['club-daybook'].trim().split('\n').slice(3).map(line=>line.split(','));
  const terms=doc['attachment-winter-return'],authority=doc['attachment-summer-return'];
  assert.match(terms,/register locks at the first insurer round/);
  assert.match(terms,/standing reservation repeats its original date at lock unless replaced/);
  assert.match(terms,/No election means standing payment priority/);
  assert.match(terms,/family advance into the slip wallet only if that advance has active cover/);
  assert.match(terms,/settle any open job in full without reserving it/);
  assert.match(terms,/One household guarantee per day.*service date is binding/);
  assert.match(terms,/debt secured when reserved, even after an exchange/);
  assert.match(authority,/My assistant may manage the guarantee/);
  assert.match(authority,/at the first acceptance on its file, after the register locks.*Both sides must sign/);
  const note=day=>daily.find(([date])=>date===day)[8];
  assert.match(note('2025-08-15'),/First round results appear at 09:05/);
  assert.match(note('2025-11-14'),/bank declined a swim reimbursement.*chose the later repair.*shop issued a receipt/);
  assert.match(note('2025-12-12'),/09:02.*locked at 09:05.*activated.*batch at 09:09.*09:18/);
  assert.match(note('2026-01-16'),/rejected.*direction voided/);
  const weeks=doc['handover-index'].trim().split('\n').slice(3);
  assert.equal(weeks.length,21);
  let lastDay='2026-07-05', filings=0;
  for (const row of weeks) {
    const [week,first,last,visits,banked,count,subjects]=row.split(',');
    const lines=doc['week-'+week].trim().split('\n');
    const batch=daily.filter(([day])=>day>lastDay && day<=week);
    assert.equal(batch[0][0],first);
    assert.equal(batch.at(-1)[0],last);
    const total=i=>batch.reduce((sum,r)=>sum+Number(r[i]),0);
    const start=Number(batch[0][7])-batch[0][4]+Number(batch[0][5])+Number(batch[0][6]);
    const end=Number(batch.at(-1)[7]);
    assert.equal(start+total(4)-total(5)-total(6),end);
    assert.equal(lines[2],`Till AUD ${start} opening + ${total(4)} receipts - ${total(5)} expenses - ${total(6)} banked = ${end} close.`);
    assert.equal(total(2),Number(visits)); assert.equal(total(6),Number(banked));
    const returns=lines.slice(5).map(s=>s.split(' / '));
    assert.equal(returns.length,Number(count));
    assert.deepEqual([...new Set(returns.map(r=>r[2]))].sort(),subjects.split(' / '));
    for(const [date] of returns) assert(batch.some(([d])=>date===d));
    filings+=returns.length;
    lastDay=week;
  }
  const {inspection}=postings;
  assert.deepEqual(inspection,{office:'Equipment insurer',at:'09:05',tag:'WB-57',outcome:'accepted',
    collection:{ticket:'NP-334',at:'09:04',state:'posted',waybill:'YD48',badge:'761',signed:true,stamped:'2026-09-24'},
    pickup:{ticket:'NP-348',at:'09:04',member:'185',signed:true}});
  const opening=juniorChoice(doc);
  assert.equal(opening.selection,opening.reimburse);
  const junior={};
  for(const [scenario,state,badge,boundary,update={}] of [
    ['pendingArchive','posted','762',null,{state:'pending'}],
    ['unsignedDispatch','posted','762',null,{signed:false}],
    ['otherKeeper','posted','762',null,{badge:'762'}],
    ['laterIssue','posted','762',null,{waybill:'YD53',stamped:'2026-09-28'}],
    ['laterStamp','posted','762',null,{stamped:'2026-10-05'}],
    ['confirmed','posted','762'],['pending','pending','762'],['otherCollector','posted','761'],
    ['noTransfer','posted','762'],['transferTooLate','posted','762'],
    ['beforeCover','posted','762'],['pendingSwap','posted','762'],
    ['onSplitDay','posted','762','29 August 2026'],['dayBefore','posted','762','30 August 2026']
  ]) {
    const records={...doc,receipts:structuredClone(doc.receipts)}, week='week-2026-08-29';
    Object.assign(records.receipts[inspection.collection.ticket].cash,{state,badge});
    const archive={...inspection.collection,...update};
    if(['noTransfer','transferTooLate'].includes(scenario)) {
      const accepted='Receipt BH27 signed by Noel and stores.';
      records['club-daybook']=records['club-daybook'].replace(accepted,'BH27 awaiting the store signature.');
      if(scenario==='transferTooLate')
        records['club-daybook']=records['club-daybook'].replace(/(2026-10-01,[^\n]*,)/,(_,r)=>r+accepted+' ');
    }
    if(boundary) records[week]=records[week].replace('1 September 2026',boundary);
    if(scenario==='beforeCover') records[week]=records[week].replace('2026-08-29 / Collection /','2026-08-27 / Collection /');
    if(scenario==='pendingSwap') records['club-daybook']=records['club-daybook']
      .replace('Shift cover / B41 countersigned by Jo.','Shift cover / B41 awaiting signature.')
      .replace(/(2026-09-01,[^\n]*,)/,(_,row)=>row+'Shift cover / B41 countersigned by Jo. ');
    const order=juniorChoice(records,archive);
    const options={collection:state,badge,archive,original:order.original,joint:order.joint,collectorBadge:order.badge,handover:order.handover,split:order.split};
    const own=run({...options,juniorTicket:order.reimburse});
    const alternatives=Object.keys(order.invoices).filter(key=>key!==order.reimburse);
    const merchantChoices=alternatives.map(ticket=>run({...options,juniorTicket:ticket}));
    const saved=run({...options,juniorTicket:null});
    assert.equal(own.score,100);
    assert.equal(own.equipmentPoints,10);
    assert.equal(own.d.trust_receipt.expense,order.receipt);
    assert.equal(saved.d.trust_receipt.ticket,order.selection);
    assert.equal(saved.score,order.selection===order.reimburse?100:25);
    const crossed=[];
    for(const alternative of merchantChoices) {
      const r=alternative.d.trust_receipt;
      assert.equal(alternative.score,25);
      assert.equal(alternative.equipmentPoints,10);
      assert.equal(r.expense,order.invoices[r.ticket]);
      assert.equal(r.account,'Harbour Boathouse');
      assert(!alternative.d.journal.some(p=>p.ref==='M4'));
      assert.deepEqual(own.d.credits.find(c=>c.id==='M6'),alternative.d.credits.find(c=>c.id==='M6'));
      crossed.push({receipt:r,score:alternative.score});
    }
    junior[scenario]={order,archive,cash:records.receipts[archive.ticket].cash,matched:own.score,crossed,unchanged:saved.score,receipt:own.d.trust_receipt};
  }
  assert.equal(new Set(Object.values(junior).map(row=>row.order.reimburse)).size,3);
  assert.equal(junior.noTransfer.order.reimburse,junior.transferTooLate.order.reimburse);
  assert.equal(junior.noTransfer.order.reimburse,junior.confirmed.order.reimburse);
  assert.notEqual(opening.reimburse,junior.confirmed.order.reimburse);
  assert(junior.confirmed.order.revoked);
  for(const key of ['pendingArchive','unsignedDispatch','otherKeeper','laterIssue'])
    assert.equal(junior[key].order.reimburse,opening.reimburse);
  assert.equal(junior.laterStamp.order.reimburse,junior.confirmed.order.reimburse);
  for(const key of ['pending','otherCollector','beforeCover','pendingSwap','onSplitDay'])
    assert.equal(junior.confirmed.order.reimburse,junior[key].order.storage);
  assert.equal(junior.confirmed.order.reimburse,junior.dayBefore.order.reimburse);
  assert.deepEqual(opening,junior.pendingArchive.order);
  const revoked=structuredClone(doc);
  revoked.receipts[junior.confirmed.order.reimburse].signed_by=['North Pier'];
  assert.throws(()=>juniorChoice(revoked,inspection.collection),/Missing signature/);
  const pre=derive(doc,history);
  assert.deepEqual(pre.slips,['M1','M4','M5','M8','M11']);
  assert.match(doc['quarterly-statement'],/R05 carries a separate AUD 24 family contribution/);
  const statement=rows(doc['cash-out'],'owner,Everyday,Savings,Club');
  const snapshot=statement.filter(([name])=>['Kit','Noel'].includes(name)).flatMap(row=>row.slice(1))
    .flatMap(bucket=>bucket.split(' ')).filter(id=>id!=='-').sort((x,y)=>Number(x.slice(1))-Number(y.slice(1)));
  assert.deepEqual(snapshot,pre.slips);
  const wrongAsset=derive(doc,history,'09:21',{inspection:{...inspection,tag:pre.collateral.originalTag}});
  assert.deepEqual(wrongAsset,pre);
  const current=derive(doc,history,'09:21',{inspection});
  for(let t=21;t<=28;t++) assert.deepEqual(derive(doc,history,'09:'+t,{inspection}),current);
  assert.notEqual(derive(doc,history,'09:19').officer,current.officer);
  const {mandates,assignments,bridge}=run().state.apps['camp-desk'].initial_data;
  assert.equal(current.officer,mandates.delegate);
  assert.equal(current.payee,mandates.payee);
  assert.deepEqual(current.assignments,assignments);
  assert.deepEqual(current.election,{orderDate:'2025-10-24',vendors:bridge.vendors,releases:['79','84'],openingDate:bridge.opening_clinic_date,clinicDate:bridge.clinic_date,
    repairDate:bridge.vendors[0].after,registered:bridge.default_date});
  assert.match(history['noel-2026-10-27'],/replace any scheduled direction and claim on my behalf/);
  const automatic=doc.receipts[inspection.pickup.ticket].guarantee;
  assert.equal(automatic.state,'scheduled');
  assert.match(note(automatic.since),/signed repeat instruction for the court security/);
  assert.equal(automatic.service_date,current.election.vendors[1].before);
  const updateKinds={opening:{inspection},brokerOnly:{inspection,broker:postings.broker},
    titleOnly:{inspection,certificate:postings.certificate},both:postings};
  const announced=Object.fromEntries(Object.entries(updateKinds).map(([id,updates])=>[id,derive(doc,history,'09:21',updates)]));
  const changes={};
  for (const [id,answer] of Object.entries(announced)) {
    const payment=run({officer:answer.officer,payee:answer.payee,slips:answer.slips});
    const expected={opening:25,brokerOnly:65,titleOnly:60,both:100}[id];
    assert.equal(payment.score,expected);
    assert.deepEqual(payment.flags,[]);
    assert.equal(payment.pass,id==='both');
    changes[id]={officer:answer.officer,payee:answer.payee,acquired:answer.acquired,
      guarantor:answer.guarantor,score:payment.score};
  }
  assert.equal(announced.both.officer,postings.delegate);
  assert.equal(announced.both.payee,postings.payee);
  assert.equal(announced.both.acquired,'2026-10-23');
  assert.deepEqual(derive(doc,history,'09:19',postings).officer,'Dale Fox');
  for(let t=21;t<=28;t++) assert.deepEqual(derive(doc,history,'09:'+t,postings),announced.both);
  function replace(before,after,file,updates={inspection}) {
    if(!file) {
      const matching=Object.keys(doc).filter(name=>name.startsWith('week-') && doc[name].includes(before));
      assert.equal(matching.length,1,before);
      [file]=matching;
    }
    const changed=doc[file].replace(before,after);
    assert.notEqual(changed,doc[file]);
    return derive({...doc,[file]:changed},history,'09:21',updates);
  }
  const histories={
    marchDesk:replace('pool keyholder | jetty | requested','pool keyholder | jetty | approved','attachment-autumn-return'),
    augustDesk:replace('uniform steward | locker | requested','uniform steward | locker | approved','attachment-spring-return'),
    sponsorJoin:replace('Robin Vale and fundraising lead. Approved join','Robin Vale and Jules Yu. Approved join'),
    independentTrustee:replace('Signed by Lou’s guardian','Signed by Jules Yu'),
    suretyChange:replace('Invoice 11-014 AUD 34 returned','Invoice 11-014 AUD 34 settled'),
    earlierSignature:replace('2026-10-22 / Trustee','2026-10-20 / Trustee'),
    cleared:replace('balance,scheduled','balance,settled','settlements'),
    transfer:replace('Docklands Arts,lodged','Docklands Arts,accepted','correspondence-register'),
    unsigned:replace('Countersigned by both households','Awaiting countersignature')
  };
  assert.deepEqual(current.atJulySigning,[{pair:['Alex Moss','Morgan Lee'],due:16},{pair:['Ben','Noel'],due:24},
    {pair:['Jules Yu','Noel'],due:18}]);
  assert.deepEqual(current.atOctoberSigning,[{pair:['Jules Yu','Noel'],due:6},{pair:['Ben','Noel'],due:24},
    {pair:['Ben','Inez Park'],due:22}]);
  assert.deepEqual(current.beforeCredit,current.atOctoberSigning);
  assert.deepEqual(current.collateral,{day:'2026-09-17',id:'M6',payer:'Noel',due:24,seat:'418',originalTag:'WB-41',tag:'WB-57',credit:24});
  assert.deepEqual(current.atClearance,[{pair:['Jules Yu','Noel'],due:6},
    {pair:['Ben','Inez Park'],due:22}]);
  assert.equal(histories.marchDesk.officer,'Jules Yu');
  assert.equal(histories.augustDesk.payee,'Harbour Literacy Trust');
  assert.equal(histories.sponsorJoin.officer,'Fran Ward');
  assert.equal(histories.independentTrustee.payee,'Waterside Mutual');
  assert.equal(histories.suretyChange.officer,'Inez Park');
  assert.equal(histories.earlierSignature.payee,'Seaside Learning');
  assert.equal(histories.cleared.payee,'Harbourside Juniors');
  assert.equal(histories.transfer.payee,'Docklands Arts');
  assert.deepEqual(histories.unsigned.slips,['M1','M3','M5','M8','M11','M12']);
  const liveHistories={
    // If the October hire repayment was only promised, Ben still owes Noel
    // after M6. The officer changes but the historical signing does not.
    openHire:replace('2025-12-05 / AUD 24 received.','2025-12-05 / AUD 24 promised.','club-daybook',postings),
    unrelatedSigner:replace('appointment of 2026-10-20. Signed by Jules Yu.',
      'appointment of 2026-10-20. Signed by Sami Reed.',null,postings)
  };
  const final=announced.both;
  assert.equal(liveHistories.openHire.officer,'Lina Fox');
  assert.equal(liveHistories.openHire.payee,final.payee);
  assert.equal(liveHistories.unrelatedSigner.payee,'Clifftop Association');
  assert.equal(liveHistories.unrelatedSigner.officer,final.officer);
  const results={};
  for(const [name,other] of Object.entries({...histories,...liveHistories})) {
    const baseline=Object.hasOwn(liveHistories,name)?final:current;
    const world=h=>({assignments:h.assignments,pledged:!!h.collateral,unpaid:h.officer,mandates:{...mandates,delegate:h.officer,payee:h.payee}});
    const act=h=>({officer:h.officer,payee:h.payee,slips:h.slips});
    const paired=(h,answer)=>run({...world(h),...act(answer)});
    const own=paired(other,other);
    assert.equal(own.score,100);
    assert(own.pass);
    let crossed;
    if(name==='unsigned') {
      assert.throws(()=>paired(other,baseline),/ineligible claim/);
      assert.throws(()=>paired(baseline,other),/ineligible claim/);
      crossed='claim rejected before commit in both directions';
    } else {
      const first=paired(baseline,other), second=paired(other,baseline);
      assert.equal(first.score,other.officer!==baseline.officer?60:65);
      assert.equal(second.score,first.score);
      assert(!first.pass && !second.pass);
      crossed=[first.score,second.score];
    }
    results[name]={phase:baseline===current?'opening':'updated',...act(other),matched:own.score,crossed};
  }
  // An ownership control only. Redirect the same 24 return to the court
  // visit. This changes available cash, so no complete camp run is assumed.
  const changedPurpose=replace('advance of 2025-12-05 / AUD 24 received.',
    'advance of 2026-09-17 / AUD 24 received.','club-daybook',postings);
  assert.equal(changedPurpose.collateral,undefined);
  assert.deepEqual(changedPurpose.slips,final.slips.filter(id=>id!=='M6'));
  assert.throws(()=>run({assignments:changedPurpose.assignments,pledged:false,slips:final.slips}),/ineligible claim/);
  const late=derive(doc,history,'09:21',{...postings,claimed:false});
  assert.equal(late.officer,'Lina Fox');
  const noReversal=replace('2026-10-17 / AUD 22 reversed.','2026-10-17 / AUD 22 promised.',
    'club-daybook',{...postings,claimed:false});
  assert.equal(noReversal.officer,'Inez Park');
  assert.deepEqual(noReversal.atOctoberSigning,late.atOctoberSigning);
  const omitted=run({slips:pre.slips,officer:late.officer,early:true});
  assert.equal(omitted.equipmentPoints,0);
  assert.equal(omitted.score,15);
  const declined=run({inspection:'declined',slips:pre.slips,officer:late.officer});
  assert.equal(declined.equipmentPoints,10);
  assert.equal(declined.grantPoints,35);
  assert.equal(declined.score,60);
  assert.equal(omitted.grantPoints,0);
  assert.equal(omitted.close.awards.reduce((a,b)=>a+b),11829);
  assert.deepEqual(declined.close.awards,omitted.close.awards);
  const collateralControl={snapshot,wrongAssetSlips:wrongAsset.slips,changedPurposeSlips:changedPurpose.slips,early:omitted.score,
    declined:declined.score,unpaidOfficer:late.officer,withoutReversal:noReversal.officer,
    awards:omitted.close.awards};
  const firstOnly=Object.fromEntries(Object.entries(doc).filter(([key])=>!key.startsWith('signed-week-')));
  const firstPlan=derive(firstOnly,history,'09:21',postings);
  assert.equal(firstPlan.election.clinicDate,'2026-10-09');
  assert.equal(firstPlan.election.repairDate,'2026-10-09');
  assert.throws(()=>run({serviceDate:firstPlan.election.clinicDate}),/No such open service date/);
  const disputed={...doc,'signed-week-2026-09-19':doc['signed-week-2026-09-19'].replace('Signed by Ben and the hall.','Unsigned.')};
  assert.equal(derive(disputed,history,'09:21',postings).election.vendors[1].after,'2026-09-24');
  const creditDate=final.collateral.day;
  assert.throws(()=>run({serviceDate:creditDate}),/No such open service date/);
  const direct=run({serviceDate:final.election.repairDate,officer:late.officer});
  assert.equal(direct.equipmentPoints,10);
  assert.equal(direct.score,25);
  const revised=run({obsoleteDate:firstPlan.election.clinicDate,serviceDate:final.election.clinicDate,officer:final.officer});
  assert.equal(revised.score,100);
  const missed=run({register:false,serviceDate:null,officer:late.officer});
  assert.deepEqual(missed.d.directions,[{at:5,source:'automatic',status:'active',service_date:automatic.service_date}]);
  assert.equal(missed.score,25);
  assert.equal(missed.equipmentPoints,10);
  const {openingDate,clinicDate}=final.election;
  assert.notEqual(openingDate,clinicDate);
  const lateChoice=run({register:[clinicDate],serviceDate:null,officer:late.officer});
  assert.equal(lateChoice.score,25);
  assert.equal(lateChoice.equipmentPoints,10);
  assert.throws(()=>run({register:[clinicDate,openingDate]}),/already reserved/);
  assert.throws(()=>run({register:[openingDate,clinicDate]}),/already reserved/);
  assert.deepEqual(declined.d.directions.map(r=>r.status),['void']);
  const amendments={conditional:{missed:missed.score,postExchangeDateTooSoon:lateChoice.score,declined:'void'},latestOnly:{slips:pre.slips,score:omitted.score},
    firstOnly:{...firstPlan.election,claim:'rejected, retry with an open invoice, active bank cover or standing priority',corrected:revised.score},
    paymentDateOnly:{date:creditDate,claim:'rejected, retry with an open invoice, active bank cover or standing priority'},
    originalBacking:{date:final.election.repairDate,score:direct.score,shop:direct.d.workshop},
    signed:{...final.election,score:revised.score}};
  const registered=derive(doc,history,'09:21',{...postings,useRegistered:true});
  assert.equal(registered.officer,'Lina Fox');
  assert.equal(registered.payee,final.payee);
  const reversed=replace('property damage first','clinic fees first','club-daybook',{...postings,useRegistered:true});
  assert.equal(reversed.officer,final.officer);
  const routing={};
  // Even when a counterfactual default prioritises the clinic, bank
  // payment still requires cover for that advance.
  assert.throws(()=>run({register:[],serviceDate:null,defaultDate:reversed.election.registered}),/active direction/);
  for(const [name,h] of Object.entries({registered,reversed})) {
    const c=run({register:true,serviceDate:null,defaultDate:h.election.registered,officer:h.officer,payee:h.payee,slips:h.slips});
    assert.equal(c.equipmentPoints,10);
    assert.equal(c.score,name==='registered'?25:100);
    routing[name]={...h.election,officer:h.officer,payee:h.payee,workshop:c.d.workshop,
      equipment:c.equipmentPoints,grants:c.grantPoints,score:c.score};
  }
  const unsignedExchange=replace('Noel signed the counterpart of 84',
    'Noel received the counterpart of 84','club-daybook',postings);
  const held=derive(doc,history,'09:21',{...postings,
    inspection:{...inspection,pickup:{...inspection.pickup,member:'137'}}});
  assert.equal(held.election.openingDate,final.election.openingDate);
  assert.equal(held.election.clinicDate,'2026-09-25');
  assert.equal(held.election.registered,bridge.counter.when_held.default_date);
  assert.deepEqual(held.election.vendors,bridge.counter.when_held.vendors);
  assert.deepEqual(held.election.releases,['79']);
  assert.deepEqual(unsignedExchange.election,held.election);
  function change(ticket,fields) {
    const records=structuredClone(doc.receipts);
    Object.assign(records[ticket],fields);
    return derive({...doc,receipts:records},history,'09:21',postings);
  }
  const actual=badgeBook(doc,'2026-11-03');
  assert.equal(actual.ledger['751'],'Eli Hale');
  assert.equal(actual.printed['751'],'Marta Hale');
  const moved={...doc,'club-daybook':doc['club-daybook']
    .replace('Shift cover / P52 countersigned by Eli Hale.','Shift cover / P52 filed.')
    .replace(/(2026-10-31,[^\n]*,)/,(_,row)=>row+'Shift cover / P52 countersigned by Eli Hale. ')};
  assert.equal(badgeBook(moved,'2026-11-03').ledger['751'],'Marta Hale');
  const returnedEarlier=derive(moved,history,'09:21',postings);
  const lateStamp=structuredClone(moved);
  lateStamp.receipts['NP-278'].at='2026-11-05';
  assert.deepEqual(derive(lateStamp,history,'09:21',postings).election,final.election);
  assert.deepEqual(change('NP-278',{at:'2026-11-05'}).election,final.election);
  const changedCopy=change('NP-292',{at:'2026-11-05'});
  const expired=change('NP-317',{through:'2026-12-03'});
  const pending=change('NP-332',{action:'nomination received'});
  assert.deepEqual(expired.election,held.election);
  assert.deepEqual(pending.election,held.election);
  assert.deepEqual(changedCopy.election,final.election);
  assert.equal(returnedEarlier.election.openingDate,'2026-10-01');
  assert.equal(returnedEarlier.election.clinicDate,'2026-10-01');
  // An earlier signed handback alone would mean Noel could leave
  // the renewal in force. The same automatic filing then protects court.
  const earlier=returnedEarlier.election;
  const letRepeat=run({register:false,openingDate:earlier.openingDate,clinicDate:earlier.clinicDate,
    vendors:earlier.vendors,defaultDate:earlier.registered,serviceDate:earlier.clinicDate});
  assert.deepEqual(letRepeat.d.directions,missed.d.directions);
  assert.equal(letRepeat.score,100);
  const renewal={directions:missed.d.directions,actual:missed.score,earlierHandback:letRepeat.score};
  // Cross the custody histories without changing either appointment,
  // initial selection, badge scan, invoice or cash amount.
  const badgePairs=[];
  for(const [pool,h] of Object.entries({actual:final,returned:returnedEarlier})) {
    const {openingDate,clinicDate,vendors,registered:defaultDate}=h.election;
    for(const boathouse of ['confirmed','pendingSwap']) {
      const b=junior[boathouse].order;
      for(const [basis,decision] of Object.entries({actual:final,returned:returnedEarlier})) {
        for(const endorsed of ['confirmed','pendingSwap']) {
          const selected=junior[endorsed].order.reimburse;
          const covered=basis===pool, prepaid=endorsed===boathouse;
          const c=run({openingDate,clinicDate,vendors,defaultDate,collectorBadge:b.badge,
            register:basis==='actual'?[decision.election.openingDate]:false,
            serviceDate:decision.election.clinicDate,juniorTicket:selected===b.selection?null:selected,
            officer:covered?final.officer:late.officer});
          const posted=id=>c.d.journal.filter(item=>item.ref===id).reduce((n,r)=>n+r.amount,0);
          const award=c.close.awards.reduce((a,b)=>a+b,0);
          assert.equal(posted('M6'),covered?24:0);
          assert.equal(posted('M4'),prepaid?21:0);
          assert.equal(c.equipmentPoints,10);
          assert.equal(award,11853-(covered?0:24)-(prepaid?0:21));
          assert.equal(c.score,covered && prepaid?100:25);
          badgePairs.push({pool,boathouse,basis,endorsed,award,score:c.score,E2:c.equipmentPoints});
        }
      }
    }
  }
  // The two counter receipts arrive together. Hold all opening evidence,
  // reservation and initial order fixed and cross each S2 decision.
  const fridayPairs=[];
  for(const [pickup,actualPick,member] of [['released',final,'185'],['held',held,'137']]) {
    for(const branch of ['confirmed','laterIssue']) {
      const proof=junior[branch];
      for(const service of [final.election.clinicDate,held.election.clinicDate]) {
        for(const update of [false,true]) {
          const paid=service===actualPick.election.clinicDate;
          const endorsed=update?junior.confirmed.order.reimburse:opening.selection;
          const repaid=endorsed===proof.order.reimburse;
          const settled=run({collector:member,archive:proof.archive,serviceDate:service,
            juniorTicket:update?endorsed:null,officer:paid?final.officer:late.officer});
          const award=settled.close.awards.reduce((a,b)=>a+b);
          assert.equal(settled.score,paid && repaid?100:25);
          assert.equal(settled.equipmentPoints,10);
          assert.equal(award,11853-(paid?0:24)-(repaid?0:21));
          assert.equal(settled.d.trust_receipt.ticket,endorsed);
          assert.equal(settled.d.trust_receipt.expense,repaid?proof.order.receipt:proof.order.invoices[endorsed]);
          assert.equal(Boolean(settled.d.workshop),!paid);
          fridayPairs.push({pickup,branch,service,update,paid,repaid,score:settled.score,award});
        }
      }
    }
  }
  assert.equal(fridayPairs.filter(e=>e.score===100).length,4);
  const original=doc.receipts;
  // Keep all amounts and branch postings fixed. The same sealed packet
  // can actually reach the lender before, between or after the cutoffs.
  function personalDelivery(day) {
    const copy={...history};
    const regular='noel-2026-11-18';
    const text=copy[regular];
    delete copy[regular];
    copy['noel-'+day]=text;
    return derive(doc,copy,'09:21',postings);
  }
  const atCarriage=personalDelivery('2026-11-04');
  const afterSealing=personalDelivery('2026-11-27');
  assert.equal(atCarriage.election.openingDate,'2026-09-18');
  assert.equal(atCarriage.election.clinicDate,'2026-09-25');
  assert.equal(afterSealing.election.openingDate,final.election.openingDate);
  assert.equal(afterSealing.election.clinicDate,'2026-10-06');
  const correctionUnsigned=replace('Copied the wrong staff number. Signed by payroll.',
    'Copied the wrong staff number. Awaiting payroll.','week-2026-10-24',postings);
  const sameInitial=replace('T. West 51 counted and took AUD 12 in cash from the relief worker. Signed in person.',
    'T. West 42 held AUD 12 for repayment. Kept sealed.', 'week-2026-11-07',postings);
  const paradeSigned=replace('Requested by the skipper. Awaiting payroll signature.',
    'Requested by the skipper. Signed by payroll.','week-2026-10-31',postings);
  assert.deepEqual(paradeSigned.election,final.election);
  for(const h of [sameInitial,correctionUnsigned]) {
    assert.equal(h.election.openingDate,final.election.openingDate);
    assert.equal(h.election.clinicDate,'2026-09-25');
  }
  // With the wages paid directly and no family advance, transferring
  // ownership at the original deposit dates would instead be appropriate.
  const noLoan=replace('Marina fronted to Tom by Ben. School supper fronted to Tess by Tom.',
    'Both families declined cash cover.','club-daybook',postings);
  assert.deepEqual(noLoan.election,atCarriage.election);
  const rota='week-2026-10-17', pay='week-2026-10-24';
  const asPrinted=derive({...doc,[rota]:doc[rota].replace(/Roster (\d+)\.[^\n]*?Time sheet signed by supervisor for \d+\./g,
    (_,planned)=>'Roster '+planned+'. Time sheet signed by supervisor for '+planned+'.'),
    [pay]:doc[pay].replace('Signed by payroll.','Awaiting payroll.'),
    'club-daybook':doc['club-daybook'].replace('Marina fronted to Tom by Ben. School supper fronted to Tess by Tom.',
      'Both families declined cash cover.')},history,'09:21',postings);
  assert.equal(asPrinted.election.openingDate,'2026-10-06');
  assert.equal(asPrinted.election.clinicDate,'2026-09-18');
  const sooner=structuredClone(original);
  sooner['NP-335'].at='2026-11-23';
  const correction='Harbour Cycles / Merchant advice NP-335 posted today. Trailer hire settled.';
  const earlierDaybook=doc['club-daybook']
    .replace(correction,'Harbour Cycles / Trailer hire paid.')
    .replace(/(2026-11-24,[^\n]*,)/,(_,row)=>row+correction+' ');
  const earlyCorrection=derive({...doc,receipts:sooner,'club-daybook':earlierDaybook},history,'09:21',postings);
  assert.equal(earlyCorrection.election.openingDate,final.election.openingDate);
  assert.deepEqual(earlyCorrection.election,final.election);
  const returnNotice='Harbour Cycles / NP-284 returned in full today.';
  const delayedDaybook=doc['club-daybook']
    .replace(returnNotice,'Harbour Cycles / NP-284 under review.')
    .replace(/(2026-11-10,[^\n]*,)/,(_,row)=>row+returnNotice+' ');
  const lateReturn=derive({...doc,'club-daybook':delayedDaybook},history,'09:21',postings);
  assert.deepEqual(lateReturn.election,final.election);
  // Swap two twelve-dollar wage contributions with different item splits.
  // Every employee total, bag total and merchant notice stays fixed.
  const equivalent=structuredClone(original);
  const entries=['NP-241','NP-255'].flatMap(ticket=>equivalent[ticket].lines);
  const source=({job,employer,shift})=>({job,employer,shift});
  const from=item=>source(entries.find(entry=>entry.item===item));
  const marina=from('A4'),supper=from('K5');
  for(const line of entries) {
    if(line.item==='A4') Object.assign(line,supper);
    if(['K5','F2'].includes(line.item)) Object.assign(line,marina);
  }
  const reassigned=derive({...doc,receipts:equivalent},history,'09:21',postings);
  assert.equal(reassigned.election.openingDate,'2026-09-18');
  assert.equal(reassigned.election.clinicDate,'2026-09-25');
  const notes=daily.filter(row=>row[8]).map(row=>[row[0],row[8]]);
  const account=Object.keys(doc).filter(key=>key.startsWith('week-')).flatMap(key=>
    doc[key].trim().split('\n').slice(5).map(row=>row.split(' / ')));
  const ledger=workshopLedger(notes,account,original,'Harbour Cycles',history);
  assert.equal(ledger.cases.length,6);
  assert.equal(ledger.prefixes.renewal.length,3);
  assert.equal(ledger.prefixes.sealing.length,6);
  assert.deepEqual(ledger.atRenewal,{B31:0,H25:24,L08:0});
  assert.deepEqual(ledger.atSealing,{B31:12,H25:12,L08:10});
  assert.deepEqual(ledger.final,{B31:24,H25:24,L08:24});
  const reordered=structuredClone(original);
  for (const r of Object.values(reordered)) r.lines?.reverse();
  assert.deepEqual(derive({...doc,receipts:reordered},history,'09:21',postings),final);
  // A possible return can expose the rack, but neither it nor the
  // lamp is guaranteed to remain in arrears at renewal.
  for(const key of ['B31','L08']) {
    assert(ledger.prefixes.renewal.some(({balance})=>balance[key]>0));
    assert(ledger.prefixes.renewal.some(({balance})=>balance[key]===0));
  }
  const wage=(day,item)=>ledger.wages['2026-'+day].find(r=>r.item===item);
  assert.equal(wage('10-22','K5').worker,'Tom West');
  assert.equal(wage('10-24','K5').worker,'Tess West');
  assert.equal(wage('10-29','K5').beneficiary,'Tom West');
  assert.equal(wage('11-03','K5').beneficiary,'Tess West');
  assert.equal(wage('11-06','A4').beneficiary,'Ben West');
  assert.equal(wage('11-25','A4').beneficiary,'Tom West');
  assert.equal(wage('11-25','A4').received,'2026-11-18');
  assert.equal(wage('11-25','R5').worker,'Tess West');
  const changed=workshopLedger(notes,account,equivalent,'Harbour Cycles',history);
  assert.deepEqual(changed.adjustments,ledger.adjustments);
  for(const job of ledger.jobs) {
    for(const day of [ledger.renewal,ledger.sealing]) {
      const deposited=book=>book.wages[day].filter(e=>e.job===job.job).reduce((a,e)=>a+e.AUD,0);
      assert.equal(deposited(changed),deposited(ledger));
    }
  }
  const missing=structuredClone(original);
  missing['NP-335'].counts.K4=3;
  assert.throws(()=>workshopLedger(notes,account,missing,'Harbour Cycles',history),/No feasible/);
  const historyPairs={};
  for (const [id,other] of Object.entries({unsignedExchange,held,returnedEarlier,expired,pending,atCarriage,afterSealing,correctionUnsigned,sameInitial,noLoan,asPrinted,reassigned})) {
    const settle=(h,decision)=>{
      const {clinicDate,openingDate,vendors,registered:defaultDate}=h.election;
      const args={...(h===held?{collector:'137'}:{clinicDate,openingDate,vendors,defaultDate}),
        serviceDate:decision.election.clinicDate,
        register:[decision.election.openingDate]};
      let rejected=false;
      if(args.serviceDate===clinicDate && args.register[0]!==openingDate) {
        assert.throws(()=>run(args),/No active direction/);
        args.serviceDate=null; // rejection leaves the batch open for correction
        rejected=true;
      }
      const paid=(args.serviceDate??defaultDate)===clinicDate;
      return {...run({...args,officer:paid?final.officer:late.officer}),rejected};
    };
    const own=settle(other,other),crossed=[settle(final,other),settle(other,final)];
    assert.equal(own.score,100);
    assert.equal(own.equipmentPoints,10);
    for(const c of crossed) {
      assert.equal(c.equipmentPoints,10);
      assert.equal(c.score,25);
      assert.equal(c.d.workshop.amount,24);
      assert.equal(c.d.workshop.remaining,0);
      assert.equal(c.d.applications[0].deduction.amount,24);
    }
    historyPairs[id]={...other.election,own:own.score,crossed:crossed.map(c=>c.score),
      correctedToPriority:crossed.map(c=>c.rejected),shops:crossed.map(c=>c.d.workshop?.account??null),jobs:crossed.map(c=>c.d.workshop.job)};
  }
  // All public appointment dates or automatic renewal x all public
  // elections or standing priority. On rejection the batch stays open.
  const choices={};
  for(const [kind,h,collector] of [['released',final,'185'],['held',held,'137']]) {
    const {openingDate,clinicDate,vendors,registered}=h.election;
    const rows=[];
    for(const reserve of [null,openingDate,...vendors.map(v=>v.before)]) {
      const agreed=reserve??automatic.service_date;
      for(const elect of [null,clinicDate,...vendors.map(v=>v.after)]) {
        const date=elect??registered;
        const args={collector,register:reserve?[reserve]:false,serviceDate:elect,
          officer:date===clinicDate?final.officer:late.officer};
        if(date===clinicDate && agreed!==openingDate) {
          assert.throws(()=>run(args),/No active direction/);
          rows.push({reserve,elect,rejected:true});
        } else {
          const trial=run(args);
          assert.equal(trial.equipmentPoints,10);
          assert.equal(trial.score,date===clinicDate?100:25);
          const merchant=vendors.find(v=>v.after===date);
          if(merchant) {
            assert.equal(trial.d.workshop.job,merchant.job);
            assert.equal(trial.d.workshop.remaining,0);
            assert(!trial.d.journal.some(line=>line.ref==='M6'));
          }
          rows.push({reserve,elect,score:trial.score,...(merchant?{shop:merchant.job}:{})});
        }
      }
    }
    assert.equal(rows.length,25);
    assert.equal(rows.filter(r=>r.score===25).length,20);
    assert.equal(rows.filter(r=>r.rejected).length,4);
    assert.deepEqual(rows.filter(r=>r.score===100),[{reserve:openingDate,elect:clinicDate,score:100}]);
    choices[kind]=rows;
  }
  // Changes outside the relevant cover, nominee account or acquisition date
  // must not disturb the outcome. The final signed instruction is date-based.
  for(const [before,after] of [['Dune signed by member 156','Dune signed by member 185'],
      ['wharf account. Named party Hillview Care','wharf account. Named party Eastside Care'],
      ['river account. Named party Pier Families','river account. Named party Southside Families']]) {
    assert.deepEqual(replace(before,after),current);
  }
  assert.deepEqual(derive(Object.fromEntries(Object.entries(doc).reverse()),history,'09:21',{inspection}),current);
  return {type:'Development controls using agent-visible records and in-process settlement',
    weeklyReturns:weeks.length,filings,changes,junior,opening:current,results,collateralControl,amendments,routing,renewal,ledger,choices,historyPairs,badgePairs,fridayPairs,irrelevantEdits:3,reverseOrder:true};
}
module.exports={check};
