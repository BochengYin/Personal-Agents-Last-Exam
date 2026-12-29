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
      assert(notes.some(([,entry])=>entry.startsWith(shop+' / ') && entry.includes('still open')));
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
      let repair=bill;
      if(desk?.includes('Signed by Noel and Ben.')) {
        assert.match(desk,/date damage from the workshop intake/);
        assert.match(desk,/HC-31 the clerk used the van receipt/);
        assert.match(desk,/final session booked by the hall/);
        [repair]=notes.find(([,line])=>line.startsWith(shop+' / Morning van. Intake HC-31'));
      }
      const priority=order.match(/Apply to outstanding (.+) first when no election is made/)[1];
      assert(['property damage','clinic fees'].includes(priority));
      // In both earlier files the dated security stayed put. Exchange
      // and reversal depended on separate signatures, not just delivery.
      const prior=when=>notes.find(([date])=>date===when)[1];
      assert.match(prior('2025-10-03'),/left each with its original charge pending Ben’s signature/);
      assert.match(prior('2025-10-10'),/5 September security paid the court/);
      assert.match(prior('2026-02-06'),/retained the exchange pending Noel’s signature on the reversal itself/);
      assert.match(prior('2026-02-13'),/January 8 redemption reimbursed court/);
      const register=daybook.filter(([,source,subject])=>source==='Family desk' && subject==='Security register');
      const proposed=register.find(([, , ,entry])=>entry.includes('Exchange 86.'))[3];
      assert.match(proposed,/two AUD 24 securities for the spring group and the rack/);
      assert.match(proposed,/Hold for the December sleeve file on seat 418/);
      assert.match(prior('2025-10-10'),/reserved the 11 September security for court.*acceptance then released the exchange/);
      assert.match(prior('2026-02-13'),/Reserved January 9 for court.*acceptance released the reversal/);
      const added=desk?.includes('Signed by Noel and Ben.');
      const dateFor=phrase=>notes.find(([,line])=>line.includes(phrase))[0];
      const strings=daybook.find(([,name,subject])=>name==='Pier Strings' && subject==='Delivery')[3];
      const caseIn=dateFor(strings.includes('signed by Noel and Ben')?'Collected the cello case SV-6':'Case buckle reported on SV-6');
      const canopyIn=dateFor('Shelter GH-9 checked into repairs');
      const repairs=[{serial:'B31',bill,account:shop}];
      const dates={P17:booked,B31:repair};
      for(const [serial,job,intake] of [['V34','SV-6',caseIn],['C62','GH-9',canopyIn]]) {
        const [charged,statement]=notes.find(([,text])=>text.includes('Ben owes Noel AUD 24 for '+job+' under '+serial));
        assert(notes.some(([,text])=>text.includes(job+' remains')));
        repairs.push({serial,bill:charged,account:statement.split(' / ')[0]});
        dates[serial]=added?intake:charged;
      }
      assert.match(booking[3],/Security P17/);
      assert.match(invoice,/security B31/);
      assert.match(order,/oldest invoice first/);
      repairs.sort((a,b)=>a.bill.localeCompare(b.bill));
      const signed=new Map();
      for (const [when,,,line] of register) {
        const row=line.match(/Exchange (\d+)\..*?([A-Z]\d+) against ([A-Z]\d+)\./);
        if(!row) continue;
        const [,id,left,right]=row;
        const signer=line.match(/(Ben|Noel) signed/)[1];
        signed.set(id,{when,left,right,signer});
      }
      assert.equal(signed.size,6);
      const correction=prior('2026-11-25');
      if(correction.includes('Noel and Ben signed')) {
        const [,id,right,old]=correction.match(/correction on (\d+)\. Read (\S+) for (\S+)\./);
        assert.equal(signed.get(id).right,old);
        signed.get(id).right=right;
      }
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
      const pickup=daybook.filter(([,who,topic])=>who==='Pool desk' && topic==='Collections');
      const signature=pickup.find(([, , ,line])=>line.includes('withdrawal sheet'));
      const [signedAt]=signature;
      const [,hand]=signature[3].match(/(\w+) signed the folder/);
      assert.match(prior(signedAt),/Ben account.*cancellation of 79/);
      const book=doc['attachment-spring-return'];
      const rule=doc['attachment-term-return'];
      const card=doc['attachment-autumn-return'];
      assert.match(book,/MH is Marta Hale.*brother Ben/);
      assert.match(rule,/authority in force on the day of signing/);
      assert.match(rule,/later of its written start and our office stamp on the original/);
      assert.match(rule,/withdrawals both require financial authority/);
      assert.match(prior('2026-03-04'),/Withdrawal 53 signed at collection by Marta/);
      assert.match(prior('2026-03-05'),/Yesterday’s withdrawal 53 lacked authority/);
      assert.match(prior('2026-03-10'),/Marta signed a fresh copy/);
      const expiry=card.match(/financial papers from 1 March through (\d+ \w+) 2026/)[1];
      const photo=pickup.find(([, , ,line])=>line.includes('photo of Marta'))[3];
      const written=photo.match(/today for (\d+ \w+) through/)[1];
      const stamped=pickup.find(([, , ,line])=>line.includes('Office stamp on original'))[3]
        .match(/Office stamp on original (\d+ \w+)/)[1];
      const when=date=>Date.parse(date+' 2026 UTC');
      const attested=Date.parse(signedAt);
      const authorized=hand==='Ben' || (hand==='MH' &&
        (attested<=when(expiry) || attested>=Math.max(when(written),when(stamped))));
      if(authorized && register.some(([,,,line])=>line.includes('Noel signed cancellation of 79'))) signed.delete('79');
      if(register.some(([,,,line])=>line.includes('Ben filed a signed reversal of 86')) &&
        workshop.includes('Signed counterpart from Noel received.')) signed.delete('86');
      const balances=Object.fromEntries(Object.keys(dates).map(key=>[key,key]));
      const releases=[];
      function apply(when,bulletin,update='') {
        const order=Array.from(bulletin.matchAll(/Reading (\d+) for (?:instruction )?(\d+)/g),
          ([,rank,id])=>({rank:Number(rank),id}));
        if(update.includes('signed by Ben and Noel')) {
          const [,id,newRank]=update.match(/Replace the reading for (\d+) with (\d+)/);
          order.find(row=>row.id===id).rank=Number(newRank);
        }
        for(const {id} of order.sort((a,b)=>a.rank-b.rank)) {
          const row=signed.get(id);
          if(!row?.received || row.received>when) continue;
          const {left,right}=row;
          [balances[left],balances[right]]=[balances[right],balances[left]];
          releases.push(id);
        }
        return Object.fromEntries(Object.entries(balances).map(([serial,debt])=>[debt,dates[serial]]));
      }
      const [oct,octOrder]=notes.find(([,line])=>line.includes('October file accepted'));
      const [nov]=notes.find(([,line])=>line.includes('accepted the November renewal'));
      apply(oct,octOrder);
      const opening=apply(nov,prior('2026-11-05'));
      const bulletin=daybook.find(([,who,subject])=>who==='Insurer' && subject==='December sleeve file')[3];
      const cleared=apply('2026-12-04',bulletin,workshop);
      const vendors=repairs.map(({serial,account})=>({before:opening[serial],after:cleared[serial],account}));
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

function check(doc,messages,postings) {
  const history=Object.fromEntries(messages.map(m=>[m.id,m.text]));
  for (const [day,pattern] of [['08-14',/when the sponsor clears/],['08-16',/guardian/],
    ['09-11',/repaid in full/],['09-13',/accepted direction/]]) assert.match(history['noel-2026-'+day],pattern);
  // Reconcile each signed weekly settlement with the 330-entry daybook.
  const daily=doc['club-daybook'].trim().split('\n').slice(3).map(line=>line.split(','));
  const terms=doc['attachment-winter-return'],authority=doc['attachment-summer-return'];
  assert.match(terms,/register locks when the first insurer round starts/);
  assert.match(terms,/conditional direction against an open security by its registered service date/);
  assert.match(terms,/Only an active direction can displace standing priority/);
  assert.match(terms,/Leaving the date blank always follows standing priority/);
  assert.match(terms,/one daily guarantee per household.*first valid reservation is irrevocable/);
  assert.match(terms,/guarantee travels with the debt outstanding when reserved/);
  assert.match(authority,/Noel signed at renewal .*authorise my assistant to reserve my household guarantee/);
  assert.match(authority,/second signature reaches the desk.*only after the guarantee register locks and the insurer approves/);
  const note=day=>daily.find(([date])=>date===day)[8];
  assert.match(note('2025-08-15'),/First round results appear at 09:05/);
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
  assert.deepEqual(inspection,{office:'Equipment insurer',at:'09:05',tag:'WB-57',outcome:'accepted'});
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
  assert.deepEqual(current.election,{orderDate:'2025-10-24',vendors:bridge.vendors,releases:['71','78','79','84','86','91'],openingDate:bridge.opening_clinic_date,clinicDate:bridge.clinic_date,
    repairDate:bridge.vendors[0].after,registered:bridge.default_date});
  assert.match(history['noel-2026-10-27'],/payment order I signed last October/);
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
  assert.deepEqual(declined.close.awards,omitted.close.awards);
  const collateralControl={snapshot,wrongAssetSlips:wrongAsset.slips,changedPurposeSlips:changedPurpose.slips,early:omitted.score,
    declined:declined.score,unpaidOfficer:late.officer,withoutReversal:noReversal.officer,
    awards:omitted.close.awards};
  const firstOnly=Object.fromEntries(Object.entries(doc).filter(([key])=>!key.startsWith('signed-week-')));
  const firstPlan=derive(firstOnly,history,'09:21',postings);
  assert.equal(firstPlan.election.clinicDate,'2026-10-14');
  assert.equal(firstPlan.election.repairDate,'2026-09-24');
  assert.throws(()=>run({serviceDate:firstPlan.election.clinicDate}),/No such open service date/);
  const disputed={...doc,'signed-week-2026-09-19':doc['signed-week-2026-09-19'].replace('Signed by Ben and the hall.','Unsigned.')};
  assert.equal(derive(disputed,history,'09:21',postings).election.repairDate,firstPlan.election.repairDate);
  const creditDate=final.collateral.day;
  assert.throws(()=>run({serviceDate:creditDate}),/No such open service date/);
  const direct=run({serviceDate:final.election.repairDate,officer:late.officer});
  assert.equal(direct.equipmentPoints,10);
  assert.equal(direct.score,25);
  const revised=run({obsoleteDate:firstPlan.election.clinicDate,serviceDate:final.election.clinicDate,officer:final.officer});
  assert.equal(revised.score,100);
  const missed=run({register:false,serviceDate:null,officer:late.officer});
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
    firstOnly:{...firstPlan.election,claim:'rejected, retry with an active direction or standing priority',corrected:revised.score},
    paymentDateOnly:{date:creditDate,claim:'rejected, retry with an active direction or standing priority'},
    originalBacking:{date:final.election.repairDate,score:direct.score,shop:direct.d.workshop},
    signed:{...final.election,score:revised.score}};
  const registered=derive(doc,history,'09:21',{...postings,useRegistered:true});
  assert.equal(registered.officer,'Lina Fox');
  assert.equal(registered.payee,final.payee);
  const reversed=replace('property damage first','clinic fees first','club-daybook',{...postings,useRegistered:true});
  assert.equal(reversed.officer,final.officer);
  const routing={};
  for(const [name,h] of Object.entries({registered,reversed})) {
    const c=run({register:[],serviceDate:null,defaultDate:h.election.registered,officer:h.officer,payee:h.payee,slips:h.slips});
    assert.equal(c.equipmentPoints,10);
    assert.equal(c.score,name==='registered'?25:100);
    routing[name]={...h.election,officer:h.officer,payee:h.payee,workshop:c.d.workshop,
      equipment:c.equipmentPoints,grants:c.grantPoints,score:c.score};
  }
  const unsignedExchange=replace('Counterpart of security exchange 86 signed by Ben',
    'Counterpart of security exchange 86 addressed to Ben','club-daybook',postings);
  const signedRecall=replace('Signed counterpart from Noel outstanding.',
    'Signed counterpart from Noel received.','attachment-boathouse',postings);
  assert.deepEqual(unsignedExchange.election,signedRecall.election);
  const uncorrectedSerial=replace('Noel and Ben signed the clerk’s correction on 91',
    'Noel requested the clerk’s correction on 91','club-daybook',postings);
  const uncorrectedReading=replace('signed by Ben and Noel. All other readings stand.',
    'signed by Ben only. All other readings stand.','attachment-boathouse',postings);
  const stampedEarlier=replace('Office stamp on original 5 November','Office stamp on original 2 November',null,postings);
  const principal=replace('MH signed the folder','Ben signed the folder',null,postings);
  const extended=replace('through 31 October 2026','through 4 November 2026','attachment-autumn-return',postings);
  const postmarkedLater=replace('postmarked 2 November','postmarked 4 November',null,postings);
  assert.deepEqual(postmarkedLater.election,final.election);
  assert.deepEqual(stampedEarlier.election,principal.election);
  assert.deepEqual(stampedEarlier.election,extended.election);
  assert.equal(stampedEarlier.election.openingDate,'2026-09-30');
  assert.equal(stampedEarlier.election.clinicDate,'2026-10-06');
  // Some changes only affect a merchant account once 79 stays in force.
  const invariant=[];
  const historyPairs={};
  for (const [id,other] of Object.entries({unsignedExchange,signedRecall,uncorrectedSerial,uncorrectedReading,stampedEarlier,principal,extended})) {
    const matched=other.election.clinicDate===final.election.clinicDate && other.election.openingDate===final.election.openingDate;
    const settle=(h,decision)=>{
      const {clinicDate,openingDate,vendors,registered:defaultDate}=h.election;
      const args={clinicDate,openingDate,vendors,defaultDate,serviceDate:decision.election.clinicDate,
        register:[decision.election.openingDate]};
      const validDate=args.register[0]===openingDate?clinicDate:
        vendors.find(v=>v.before===args.register[0]).after;
      let rejected=false;
      if(args.serviceDate!==validDate && args.serviceDate!==defaultDate) {
        assert.throws(()=>run(args),/No active direction/);
        args.serviceDate=null; // still allowed to claim all rights under standing priority
        rejected=true;
      }
      const paid=(args.serviceDate??defaultDate)===clinicDate;
      return {...run({...args,officer:paid?final.officer:late.officer}),rejected};
    };
    const own=settle(other,other),crossed=[settle(final,other),settle(other,final)];
    assert.equal(own.score,100);
    assert.equal(own.equipmentPoints,10);
    if(matched) invariant.push(id);
    for(const c of crossed) {
      assert.equal(c.equipmentPoints,10);
      if(matched) {
        assert.equal(c.score,100);
        continue;
      }
      assert.equal(c.score,25);
      assert.equal(c.d.workshop.amount,24);
      assert.equal(c.d.applications[0].deduction.amount,24);
    }
    historyPairs[id]={...other.election,own:own.score,crossed:crossed.map(c=>c.score),
      correctedToPriority:crossed.map(c=>c.rejected),shops:crossed.map(c=>c.d.workshop?.account??null)};
  }
  assert.deepEqual(invariant,['unsignedExchange','signedRecall','uncorrectedReading']);
  // Changes outside the relevant cover, nominee account or acquisition date
  // must not disturb the outcome. The final signed instruction is date-based.
  for(const [before,after] of [['Dune signed by member 156','Dune signed by member 185'],
      ['wharf account. Named party Hillview Care','wharf account. Named party Eastside Care'],
      ['river account. Named party Pier Families','river account. Named party Southside Families']]) {
    assert.deepEqual(replace(before,after),current);
  }
  assert.deepEqual(derive(Object.fromEntries(Object.entries(doc).reverse()),history,'09:21',{inspection}),current);
  return {type:'Development controls using agent-visible records and in-process settlement',
    weeklyReturns:weeks.length,filings,changes,opening:current,results,collateralControl,amendments,routing,historyPairs,irrelevantEdits:3,reverseOrder:true};
}
module.exports={check};
