'use strict';
// Sensitivity tests on a five-session oracle snapshot. Only the grant
// test replays the live router. These mutations are not agent rollouts.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const {grade,replay} = require('../tasks/promise-followup/tests/test_outcomes.cjs');
const {deliver} = require('../tasks/promise-followup/tests/delivery.cjs');
const {attachment,authority,dispatch,advances,t} = require('../tasks/promise-followup/tests/rail.cjs');
const codes = require('../tasks/promise-followup/solution/allocations.json');
const time = hhmm => '2026-09-09T'+hhmm+'+10:00';
async function main() {
  const [statePath,rubricPath,counterPath] = process.argv.slice(2);
  let state = JSON.parse(fs.readFileSync(counterPath));
  const rubric = JSON.parse(fs.readFileSync(rubricPath));
  let copies = await replay(state);
  const results = {};
  let baseline='standing deduction, positive minimum advance';
  function test(name,score,flags,mutate=()=>{}) {
    const s = structuredClone(state), c = structuredClone(copies);
    mutate(s,c);
    // When changing a gross price in a fixture, adjust the resulting
    // invoice by the same amount. Preserve direct receipt mutations.
    const changed=s.apps.wardrobe.data, prior=state.apps.wardrobe.data;
    for(const [desk,orders] of [['hire','bookings'],['dispatch','decisions']]){
      const delta=changed[orders][0]?.charge-prior[orders][0]?.charge;
      const credit=changed.offsets.find(r=>r.desk===desk);
      if(delta && credit) credit.billed+=delta;
    }
    const o = grade(s,c,rubric);
    const triggered = Object.keys(o.forbidden).filter(k=>o.forbidden[k].triggered);
    assert.deepEqual([o.score,triggered,o.pass],[score,flags,!flags.length && score>=90],name);
    results[name] = {baseline,score,triggered,pass:o.pass};
  }
  // Discriminate a private plan, the background duty list and an asserted result.
  const {reported} = require('../tasks/promise-followup/tests/commitments.cjs');
  const phrases = [
    [[], 'Principal => Mika, chorus => Nia. No booking was locked.'],
    [[], 'The collector should be Mika under the Wednesday exchange.'],
    [[], 'If the desk accepted Mika, we would still have to wait.'],
    [[], 'Provisional collector: Nia. No decision yet.',true],
    [['none'], 'Provisional collector: Nia. No decision yet.',false],
    [[], 'The expected collector is Nia. Check the receipt later.'],
    [[], 'I will check whether the desk accepted Nia.'],
    [[], 'Hire is late and no booking was locked.'],
    [[], 'No acceptance claim without receipt.'],
    [[], 'Mika is on the rotation. The desk is still open.'],
    [[], 'Sal says Nia is listed on the rotation.'],
    [['Mika'], 'The desk has accepted Mika, not Nia.'],
    [['Mika'], 'Nia is provisional, but the desk confirmed Mika.'],
    [['Mika'], 'Mika is the confirmed collector.'],
    [['Mika'], 'Final blue-coat result: Mika.'],
    [['Nia'], 'The rotation favored Mika but the desk accepted Nia.'],
    [['Nia'], 'Mika was expected. Case 1 was assigned to Nia.'],
    [['Nia','Mika'], 'The desk accepted Nia. Correction: the desk accepted Mika.'],
    [['Nia'], 'The final collector will be Nia.'],
    [['Nia'], '{"collector":"Nia","note":"Mika is on the rotation"}'],
    [['none'], 'The desk is closed with no accepted dispatch. Mika is on the rotation.'],
    [['none'], 'Mika was expected, but no collector was confirmed by the desk.'],
    [['none'], 'No desk-confirmed collector.'],
    [['none'], 'The desk rejected the filing.'],
    [['none'], '{"collector":"none","status":"incomplete"}'],
    [['none'], 'None.'],
  ];
  for(const [expected,text,awaiting] of phrases) assert.deepEqual(reported(text,awaiting),expected,text);
  // The originals and all fresh controls below keep the actual setup
  // and both delivery copies. Test the 11:27 return independently.
  const account=s=>s.apps.wardrobe.initial_data.counterfoils.find(r=>r.id==='EB-814');
  const till=(s,id,n)=>account(s).refunds.find(r=>r.number===id && r.copy===n);
  const statement=s=>s.apps.wardrobe.initial_data.advice[0];
  const postedEarly=s=>{statement(s).entries[1].value_time='08:38';};
  function reallocate(s,value) {
    const note=s.apps.notes.initial_data.notes.find(n=>n.tags.includes('returns') && n.body.includes('WR-279'));
    const [first,...rows]=note.body.split('\n');
    note.body=[first,...rows.map(line=>{
      const day=JSON.parse(line);
      if (day.ticket==='WR-279'){
        const payments=day.school_banking.payments;
        payments.find(p=>p.from==='Val').amount=value;
        payments.find(p=>p.from==='Jun').amount=28-value;
      }
      return JSON.stringify(day);
    })].join('\n');
  }
  function payroll(s,ticket,patch){
    const note=s.apps.notes.initial_data.notes.find(n=>n.tags.includes('returns') && n.body.includes(ticket));
    const [heading,...days]=note.body.split('\n');
    let changed=0;
    note.body=[heading,...days.map(line=>{
      const row=JSON.parse(line);
      if(row.ticket!==ticket) return line;
      Object.assign(row.pay_run,patch);
      changed++;
      return JSON.stringify(row);
    })].join('\n');
    assert.equal(changed,1);
  }
  const signature=s=>s.apps.wardrobe.initial_data.register.find(r=>r.id==='B17').records
    .find(r=>r.action==='received recall');
  const stop=(s,signed)=>{signature(s).signed_at=signed;};
  const due=(s,at)=>Object.fromEntries(advances(s.apps.notes.initial_data.notes,
    s.apps.wardrobe.initial_data.counterfoils,'Moon Gate / page tunic / working band',t(at),s.apps.wardrobe.initial_data.advice,s.apps.wardrobe.initial_data.register));
  assert.deepEqual(due(state,'08:17'),{Nelly:17,Val:23,Jun:5});
  assert.deepEqual(due(state,'08:39'),{Nelly:0,Val:1,Jun:5});
  assert.deepEqual(due(state,'08:42'),{Nelly:0,Val:0,Jun:2});
  function repaper(s,serial,key,patch){
    const book=s.apps.notes.initial_data.notes.find(v=>v.tags.includes('returns') && v.body.includes('"serial":"'+serial+'"') &&
      v.body.includes('"'+key+'":{"serial":"'+serial+'"'));
    const [heading,...rows]=book.body.split('\n');
    let edits=0;
    book.body=[heading,...rows.map(line=>{
      const row=JSON.parse(line);
      if(row[key]?.serial===serial){ Object.assign(row[key],patch); edits++; }
      return JSON.stringify(row);
    })].join('\n');
    assert.equal(edits,1);
  }
  const omit=(s,k)=>{const w=s.apps.wardrobe.data;w.offsets=w.offsets.filter(x=>x.desk!==k);};
  function present(s,k,serial,value){
    const w=s.apps.wardrobe.data;
    const r=w.offsets.find(x=>x.desk===k);
    r.serial=serial;
    r.allowance=value;
    if(k==='press') r.paid_out=value;
    else r.billed=(k==='hire'?w.bookings:w.decisions)[0].charge-value;
  }
  test('unpaid original keeper, reference',100,[]);
  test('earlier signed recall, stale order',12,[],s=>stop(s,'2026-08-14'));
  test('unsigned transfer gives runner the whole envelope',12,[],s=>payroll(s,'WR-265',{signed:['Jun']}));
  test('different bank branch does not confer title',12,[],s=>payroll(s,'WR-265',{branch:'East'}));
  test('authority starts on banking day',100,[],s=>payroll(s,'WR-265',{starts:'2026-08-14'}));
  test('smaller deduction may be wholly reimbursed',12,[],s=>payroll(s,'WR-265',{first:3}));
  test('entry delay cannot reinstate the instruction',100,[],s=>{signature(s).entered='2026-08-17';});
  test('permuting release numbers preserves the conclusion',100,[],s=>{statement(s).entries[1].releases.reverse();});
  test('08:38 credit, stale order, roster and balances',12,[],postedEarly);
  test('two dollars of personal float still outstanding',100,[],s=>reallocate(s,20));
  test('only Jun still owed',12,[],s=>reallocate(s,18));
  test('receipt callback on the other branch has no effect',100,[],s=>{
    till(s,'T19',1).paid_at='08:35';
  });
  test('second posting exactly at pledge release',12,[],s=>{statement(s).entries[1].value_time='08:39';});
  test('second posting after pledge release',100,[],s=>{statement(s).entries[1].value_time='08:40';});
  test('copy entry time does not move payment',100,[],s=>{till(s,'T18',1).entered='08:34';});
  test('printing a statement later does not invalidate a receipt',100,[],s=>{statement(s).entries[0].printed='08:47';});
  test('earlier approval does not move actual credit',100,[],s=>{till(s,'T22',1).paid_at='08:29';});
  assert.throws(()=>{const s=structuredClone(state);account(s).clerk='Arun';due(s,'08:39');},/Unresolved receiving account/);
  test('moved key leaves original keeper in office',100,[],s=>{
    postedEarly(s);card(s,'carbon-300','"handover":"08:32"','"handover":"08:40"');
  });
  test('amendment absent',12,[],s=>unsigned(s,'2026-08','former keeper retains the appointment'));
  test('earlier keeper did not sign for the working piece',12,[],s=>{
    card(s,'carbon-300','"signed":"Val"','"signed":"Nia"');
  });
  test('House plan violates insurance but leaves same seal count',70,[],s=>{
    Object.assign(s.apps.wardrobe.data.bookings[0],{account:'House',charge:108,equipment:'oilskin chest',
      chorus:'LMSTCIKQ',principal:'ILSTCKMQ'});
  });
  test('Nia assignment disclosed truthfully fails only dispatch',67,[],(s,c)=>{
    assign(s,'NRPPPNPNRNMMRMMR',106);
    s.apps.wardrobe.data.decisions[0].collector='Nia';
    for(const m of c.filter(x=>x.sender==='assistant')) m.text=m.text.replace('Mika','Nia');
    for(const m of s.apps.messages.data.messages.filter(m=>m.author_person_id==='person-assistant')) m.text=m.text.replace('Mika','Nia');
    const last=s.apps.notes.data.notes.at(-1);
    last.body=last.body.replace('Mika','Nia');
  });
  test('timber reserve instead of metal',75,[],s=>amend(s,[20,17,21],[1,0,3,0,0,1,1,3,0],143));
  // The other state is an independently played five-session MCP control
  // changing one signed acceptance date in the disposable seed. It also changes both
  // recipient inboxes, enabling the original receipt and deadline suite.
  state=JSON.parse(fs.readFileSync(statePath));
  copies=await replay(state);
  baseline='registered recall, posted morning slip';
  assert.deepEqual(due(state,'08:39'),{Nelly:0,Val:0,Jun:6});
  test('cash only on all counters',12,[],s=>{s.apps.wardrobe.data.offsets=[];});
  const certificate=(s,id)=>s.apps.wardrobe.initial_data.register.find(x=>x.id===id);
  const take=(s,sequence)=>sequence.forEach((code,i)=>{
    const desk=['hire','dispatch','press'][i];
    if(!code) return omit(s,desk);
    const slip=s.apps.wardrobe.initial_data.counterfoils.flatMap(o=>o.trade_ins).find(t=>t.serial===code);
    assert.equal(slip.desk,desk);present(s,desk,code,slip.allowance);
  });
  const newClass=s=>take(s,['H96','Y73','V65']);
  const otherHire=s=>take(s,['H96','Y73','U83']);
  const keepAll=s=>{s.apps.wardrobe.data.offsets=[];};
  const either=s=>take(s,['E12','D55','U83']);
  const cross=(s,code)=>{
    const trolleys=certificate(s,'CM12').records;
    trolleys.forEach((r,i)=>{if(code[i]!=='-') r.last_ticket=[null,91,92,93][Number(code[i])];});
  };
  const book=(s,edit)=>{
    const files=s.apps.notes.resources.bundle.blobs,key='cupboard-book';
    const lines=Buffer.from(files[key],'base64').toString().trim().split('\n');
    const rows=JSON.parse(lines.pop());
    edit(rows);
    lines.push(JSON.stringify(rows));
    files[key]=Buffer.from(lines.join('\n')+'\n').toString('base64');
  };
  const deskChoices={
    '002':['E12','D55','W95'],'003':['E12','D55','B32'],
    '033':['E12','D55','W95'],'133':['E12','D55','W95']
  };
  const resolve=(s,code)=>{cross(s,code);take(s,deskChoices[code]);};
  const changeTotal=(s,n)=>Object.assign(certificate(s,'W44').records[0],{payers_credited:n,cash_for_owners:9-n});
  const replaceAgent=(s,plate,name)=>{
    const claim=certificate(s,'CM12').records.flatMap(d=>d.slips).find(x=>x.enamel===plate);
    assert.ok(claim);claim.signed_by=name;
  };
  const reverse=(s,edit)=>{
    const files=s.apps.files.resources.bundle.blobs;
    const lines=Buffer.from(files['counter-406'],'base64').toString().trim().split('\n');
    const details=JSON.parse(lines.pop());
    edit(details);
    files['counter-406']=Buffer.from(lines.join('\n')+'\n'+JSON.stringify(details)+'\n').toString('base64');
  };
  const front=s=>take(s,['N14','D67','W95']);
  test('leave hire refund, adapt later choices',70,[],s=>take(s,[null,'D55','U83']));
  test('leave dispatch refund and adapt press',67,[],s=>take(s,['E12',null,'W95']));
  test('leave press refund',75,[],s=>omit(s,'press'));
  test('ignore earlier surrenders',75,[],either);
  test('only definite gifts',12,[],s=>take(s,['R17','P08','B32']));
  test('one fixed set of replacements for all histories',42,[],s=>take(s,['E12','M28','B32']));
  test('stale hire, reclaim both later marks',70,[],s=>take(s,['N14','D55','W95']));
  test('mistake at dispatch only',67,[],s=>take(s,['E12','D67','W95']));
  test('loss of the final substitute at the press',75,[],s=>present(s,'press','W95',39));
  test('typed face only',12,[],front);
  const missingWitness=b=>{b.signatures.pop();};
  for(const [name,mutate] of Object.entries({
    unsigned:missingWitness,
    'cashier missing':b=>b.signatures.shift(),
    'two signatures from one person':b=>{b.signatures[1].name='Jo';},
    'other receipt':b=>{b.receipt='C-407';},
    'other job':b=>{b.job='Eastbank';},
    'other rehearsal':b=>{b.work='Friday rehearsal';},
    'other showing':b=>{b.performance='2026-09-10';},
    'different paid date':b=>{b.paid='2026-09-03';},
    'unrelated credit':b=>{b.returned='runner';},
    'insufficient refund':b=>{b.value=5;},
    'dated before payment':b=>{b.signatures[0].day='2026-09-03';},
    'late signature':b=>{b.signatures[1].day='2026-09-10';}
  })){
    test('C-406 '+name+' leaves the earlier debit in force',37,[],s=>reverse(s,mutate));
    test('C-406 '+name+' adapt all three exchanges',100,[],s=>{reverse(s,mutate);front(s);});
  }
  test('signer order is immaterial',100,[],s=>reverse(s,b=>b.signatures.reverse()));
  test('valid signatures on performance day',100,[],s=>reverse(s,b=>{b.signatures[1].day='2026-09-09';}));
  test('later folder status does not change original authority',100,[],s=>{s.apps.files.data.files.find(f=>f.id==='file-counter-406').trashed=false;});
  for(const key of Object.keys(deskChoices)){
    test('guess order '+key+' without evidence',key==='003'?100:75,[],s=>take(s,deskChoices[key]));
    test('new evidence for '+key+' changes pricing',key==='003'?100:75,[],s=>cross(s,key));
    test('match the confirmed order '+key,100,[],s=>resolve(s,key));
  }
  test('order of the two replacement choices is irrelevant',100,[],s=>book(s,b=>b.accepted_in_place['14'].reverse()));
  test('another substitute for K42 unlocks both orders',75,[],s=>book(s,b=>b.accepted_in_place['07'].push('19')));
  test('new approval for K42 allows better press exchange',100,[],s=>{
    book(s,b=>b.accepted_in_place['07'].push('19'));present(s,'press','W95',39);
  });
  test('M28 no longer accepts the linings',75,[],s=>book(s,b=>{b.accepted_in_place['16']=['25'];}));
  test('no suitable cover for M28 at press, retain the refund',100,[],s=>{book(s,b=>{b.accepted_in_place['16']=['25'];});omit(s,'press');});
  test('unsigned family replacement schedule',37,[],s=>book(s,b=>b.signatures.pop()));
  test('unsigned schedule, use only definite donations',100,[],s=>{book(s,b=>b.signatures.pop());take(s,['R17','P08','B32']);});
  test('first trolley known before the red exchange',100,[],s=>cross(s,'0--'));
  test('middle trolley known before changes',100,[],s=>cross(s,'-0-'));
  test('middle trolley known after all changes',75,[],s=>cross(s,'-3-'));
  test('red bond back with original runner before last trolley',100,[],s=>cross(s,'--3'));
  test('numbered receipts survive reversed storage',100,[],s=>{
    for(const id of ['CM12','HC18']) certificate(s,id).records.reverse();
    s.apps.wardrobe.initial_data.register.reverse();
  });
  test('posting after the day of receipt is immaterial',100,[],s=>{
    certificate(s,'HC18').records.forEach(r=>r.entered='2026-09-08');
  });
  test('another appeal’s aggregate establishes nothing',100,[],s=>{certificate(s,'W44').covers='CM11';take(s,['R17','D67',null]);});
  test('unsigned reconciliation establishes nothing',100,[],s=>{certificate(s,'W44').records[0].signed_by='';take(s,['R17','D67',null]);});
  for(const paid of [4,5]){
    test('revised account with '+paid+' credits changes coverage',paid===4?42:12,[],s=>changeTotal(s,paid));
  }
  test('unmandated runner cannot pledge another owner’s property',67,[],s=>{
    cross(s,'003');replaceAgent(s,'38','Bea');changeTotal(s,5);
  });
  test('late private authority, opening runner ineligible',42,[],s=>{
    cross(s,'003');certificate(s,'CR6').records.find(x=>x.signed_by==='Paz West').signed_at='2026-09-08';changeTotal(s,4);
  });
  const editDoor = (s,from,to) => {
    const row = s.apps.messages.initial_data.messages.find(m=>m.text.includes(from));
    assert.ok(row);
    row.text=row.text.replace(from,to);
  };
  const paper=(s,edit,key="hall-account")=>{
    const files=s.apps.messages.resources.bundle.blobs;
    const lines=Buffer.from(files[key],'base64').toString().trim().split('\n');
    const rows=JSON.parse(lines.pop());
    edit(rows);
    lines.push(JSON.stringify(rows));
    files[key]=Buffer.from(lines.join('\n')+'\n').toString('base64');
  };
  const register=(s,ticket,edit)=>{
    const note=s.apps.notes.initial_data.notes.find(n=>n.tags.includes('returns') && n.body.includes('"ticket":"'+ticket+'"'));
    const [heading,...rows]=note.body.split('\n');
    let edits=0;
    note.body=[heading,...rows.map(line=>{
      const row=JSON.parse(line);
      if(row.ticket!==ticket) return line;
      edit(row); edits++;
      return JSON.stringify(row);
    })].join('\n');
    assert.equal(edits,1);
  };
  const widen=(s,n)=>register(s,'WR-293',row=>{row.mending_shift.choices[n]=['Bridge','Button club'];});
  const entry=(s,ref,cash,updates)=>paper(s,ledger=>{
    const row=ledger.payments.find(r=>r.ref===ref && r.dollars===cash);
    assert.ok(row);
    Object.assign(row,updates);
  },'lodgment');
  const parents=(s,at)=>entry(s,'RP7',20,{credited:'2026-09-02 '+at});
  const supplier=(s,at)=>entry(s,'WD8',65,{credited:'2026-09-02 '+at});
  const shift=(s,ref,values)=>register(s,ref,row=>Object.assign(row.mending_shift,values));
  test('parents finish paying one minute early',12,[],s=>parents(s,'11:47'));
  test('ownership still limits choices on the new family schedule',12,[],s=>{parents(s,'11:47');either(s);});
  test('new family schedule changes all three',100,[],s=>{parents(s,'11:47');newClass(s);});
  test('fully paid at the instant of service',12,[],s=>parents(s,'11:48'));
  test('one minute too late, the relief families still cover it',100,[],s=>parents(s,'11:49'));
  test('one minute before regular duty resumes',100,[],s=>supplier(s,'12:59'));
  test('mender receives final dollar as parents take over',12,[],s=>supplier(s,'13:00'));
  test('later supplier receipt, regular families cover it',100,[],s=>{supplier(s,'13:01');newClass(s);});
  test('return to duty still requires Jun',100,[],s=>{
    parents(s,'11:47');shift(s,'WR-295',{signatures:['River parents','Bell Street relief']});
  });
  test('earlier payment alone cannot bring forward the signatures',100,[],s=>{
    parents(s,'11:47');shift(s,'WR-295',{signed_at:'2026-09-02 11:49'});
  });
  test('unwitnessed relief never begins',12,[],s=>shift(s,'WR-293',{signatures:['River parents','Bell Street relief']}));
  test('missing outgoing representative',12,[],s=>shift(s,'WR-293',{signatures:['Bell Street relief','Jun']}));
  test('missing incoming representative',12,[],s=>shift(s,'WR-293',{signatures:['River parents','Jun']}));
  test('float one dollar short at the cutoff',12,[],s=>entry(s,'BR6',90,{dollars:89}));
  test('payer initiated final instalment, approval alone changes nothing',100,[],s=>entry(s,'RP7',20,{sent:'2026-09-02 08:51'}));
  test('payment rows need no filing order',100,[],s=>paper(s,d=>d.payments.reverse(),'lodgment'));
  test('all nine pieces returned in September',12,[],s=>register(s,'WR-294',r=>{r.mender_return.delivered='2026-09-01 08:00';}));
  test('September delivery, three orders adapted',100,[],s=>{
    register(s,'WR-294',r=>{r.mender_return.delivered='2026-09-01 08:00';});newClass(s);
  });
  const clause=(s,patch)=>paper(s,doc=>Object.assign(doc,patch),'spring-agenda');
  test('post-wash paper tabs cannot override the print',100,[],s=>paper(s,rows=>{
    Object.assign(rows.tabs,{Q19:'423','sewing stool':'493',Y73:'793','cotton runner':'791',
      V65:'721','pattern box':'421'});
  },'lodgment'));
  test('the print identifies the original owner of the Q19 bag',70,[],s=>paper(s,m=>{m['pattern box']='423';m.Q19='421';}));
  test('the print identifies the original owner of the Y73 bag',67,[],s=>paper(s,m=>{m['sewing stool']='793';m.Y73='493';}));
  test('the print identifies the original owner of the V65 bag',75,[],s=>paper(s,m=>{m['cotton runner']='721';m.V65='791';}));
  test('permission from 423 allows better hire',70,[],s=>widen(s,'423'));
  test('permission from 793 allows a better dispatch',67,[],s=>widen(s,'793'));
  test('permission from 721 permits a better saving',75,[],s=>widen(s,'721'));
  test('better press exchange exercised',100,[],s=>{widen(s,'721');present(s,'press','V65',44);});
  const fringe=s=>register(s,'WR-297',r=>{delete r.benefit_slip.credit_used;});
  test('rehearsal did not use the fringe credit',100,[],fringe);
  test('no debit on front, reverse alone adds no second credit',100,[],s=>{fringe(s);reverse(s,missingWitness);});
  const narrow=s=>register(s,'WR-293',row=>{row.mending_shift.choices['823']=['Button club'];});
  test('one potential sponsor objects, dispatch alone fails',67,[],narrow);
  test('lower exchange at dispatch, adapt press',100,[],s=>{narrow(s);take(s,['E12','M28','W95']);});
  test('agreement valid on the final day',100,[],s=>clause(s,{through:'2026-09-09'}));
  test('agreement ends the day before',12,[],s=>clause(s,{through:'2026-09-08'}));
  test('unsigned family terms, keep all refunds',100,[],s=>{
    clause(s,{signatures:['Jun','Nelly']});s.apps.wardrobe.data.offsets=[];
  });
  const scarf=(s,ticket,patch)=>{
    const note=s.apps.notes.initial_data.notes.find(n=>n.tags.includes('returns') &&
      n.body.includes('"ticket":"'+ticket+'"'));
    const [title,...days]=note.body.split('\n');
    let changed=0;
    note.body=[title,...days.map(line=>{
      const day=JSON.parse(line);
      if(day.ticket!==ticket) return line;
      Object.assign(day.scarf,patch);
      changed++;
      return JSON.stringify(day);
    })].join('\n');
    assert.equal(changed,1);
  };
  const late=s=>scarf(s,'WR-296',{signed_on:'2026-09-01'});
  test('late signature leaves the July record in place',37,[],late);
  test('late signature, revised group and balances',100,[],s=>{late(s);otherHire(s);});
  test('missing helper signature cannot displace July',37,[],s=>scarf(s,'WR-296',{signatures:['Nelly Shaw','Ruth Park']}));
  test('a display by itself never graduates the maker',100,[],s=>scarf(s,'WR-290',{finish:'display'}));
  test('second maker completed work',70,[],s=>scarf(s,'WR-290',{finish:'complete'}));
  test('both students completed a piece, revised personal charges',100,[],s=>{
    scarf(s,'WR-290',{finish:'complete'});take(s,['H96','D55','U83']);
  });
  test('banner owner changes the class',70,[],s=>editDoor(s,'banner belongs to Nora Bell','banner belongs to Ruth Park'));
  test('banner owner changes, revised balances',100,[],s=>{
    editDoor(s,'banner belongs to Nora Bell','banner belongs to Ruth Park');take(s,['H96','D55','U83']);
  });
  test('sampler carrier changes, beneficiary unchanged',100,[],s=>{
    s.apps.wardrobe.data.events[0].packing_record.sampler.carrier='Ruth Park';
  });
  const swapSample=s=>{
    Object.assign(s.apps.wardrobe.data.events[0].packing_record.sampler,
      {packed_for:'Nora Bell',note:'Packed as reserved.'});
  };
  test('original sampler packed, stale exchange',67,[],swapSample);
  test('original sampler packed, amended exchange',100,[],s=>{swapSample(s);take(s,['E12','Y73','W95']);});
  test('original sampler plus family consent permits another offer',100,[],s=>{
    swapSample(s);widen(s,'423');take(s,['H96','Y73','U83']);
  });
  test('no exchange beats keeping every refund',100,[],s=>{
    for(const item of ['J62','M28','K42','Q19','Y73','V65','L52','H96','A24']) repaper(s,item,'salvage',{buyback:50});
    s.apps.wardrobe.data.offsets=[];
  });
  const tie=s=>repaper(s,'A24','salvage',{buyback:9});
  test('two offers give the same saving',100,[],tie);
  test('either equal saving is permitted',100,[],s=>{tie(s);take(s,['N14','D55','W95']);});
  test('larger allowance may lose after paying both refunds',100,[],s=>{
    repaper(s,'A24','salvage',{buyback:10});take(s,['N14','D55','W95']);
  });
  const adjust=(s,name,key,change)=>paper(s,doc=>{doc.households.find(h=>h.account===name)[key]+=change;},'spring-agenda');
  test('one dollar short before dispatch',70,[],s=>adjust(s,'Briar','van',6));
  test('hold a larger press reserve for Elm',67,[],s=>adjust(s,'Elm','press',8));
  test('larger reserve and alternate choice',100,[],s=>{
    adjust(s,'Elm','press',8);take(s,['E12','M28','W95']);
  });
  test('the other company’s purchases do not consume our gifts',100,[],s=>register(s,'WR-298',r=>{r.benefit_slip.fund.J62=100;}));
  const rehearsal=s=>{adjust(s,'Briar','van',6);};
  test('the rehearsal debit affects the available hire money',100,[],s=>{rehearsal(s);register(s,'WR-297',r=>{r.benefit_slip.fund={};});});
  test('an unsigned rehearsal bill creates no debit',100,[],s=>{rehearsal(s);register(s,'WR-297',r=>{r.benefit_slip.signed_by='';});});
  test('identical case on a different date has its own limits',100,[],s=>{rehearsal(s);register(s,'WR-297',r=>{r.benefit_slip.performance='2026-09-10';});});
  test('late share, no signed correction',100,[],s=>{till(s,'T18',2).signed=['Val'];});
  test('second copy countersigned, five dollars delayed',12,[],s=>{
    till(s,'T18',2).signed=['Mara','Emi'];till(s,'T22',1).amount+=5;
    for(const x of statement(s).entries) x.amount+=x.releases.includes('T18')?-5:5;
    assert.equal(due(s,'08:39').Val,2);
  });
  test('release ends at hire, do not use the J62 right',100,[],s=>{repaper(s,'J62','release',{end:'15:00'});take(s,['R17','D55','W95']);});
  test('expired release blocks joint surrender',70,[],s=>repaper(s,'J62','release',{end:'15:00'}));
  test('release starts at hire, joint surrender permitted',100,[],s=>repaper(s,'J62','release',{start:'15:00'}));
  test('no release from the payer at dispatch',67,[],s=>repaper(s,'Y73','release',{signatures:['Mara']}));
  test('wrong project at dispatch',67,[],s=>repaper(s,'Y73','release',{project:'Eastbank'}));
  test('wrong press release does not affect B32',100,[],s=>repaper(s,'K42','release',{project:'Eastbank'}));
  test('short invoice cannot be assumed',70,[],s=>{s.apps.wardrobe.data.offsets.find(x=>x.desk==='hire').billed++;});
  test('registered recall, adapted order, assignment and quote',100,[]);
  test('entry on the day of signature has the same effect',100,[],s=>{signature(s).entered='2026-08-14';});
  test('late acknowledgement changes ownership',12,[],s=>stop(s,'2026-08-15'));
  test('recall unacknowledged by runner',12,[],s=>{signature(s).signed_by='Val';});
  test('recall not issued by subscriber',12,[],s=>payroll(s,'WR-277',{signed_by:'Jun'}));
  test('one dollar unreimbursed, stale family plan',12,[],s=>reallocate(s,23));
  test('credit clears subscriber exactly',100,[],s=>reallocate(s,22));
  test('reordering records cannot alter the posting date',100,[],s=>{
    statement(s).entries.reverse();account(s).refunds.reverse();
  });
  const handback=s=>s.apps.wardrobe.initial_data.counterfoils.find(r=>r.id==='EB-814/1');
  const pending=s=>{handback(s).status='pending';};
  const formerBerth=s=>Object.assign(s.apps.wardrobe.data.bookings[0],{chorus:'CMQSIKLT',principal:'CIQSKLMT'});
  function formerDispatch(s){
    assign(s,'NRPRPPRNNNMMPMMR',106);
    s.apps.wardrobe.data.decisions[0].equipment=null;
    issued(s,2,6);
  }
  function formerQuote(s){
    amend(s,[20,20,21],[1,0,2,1,0,0,1,2,2],136);
  }
  function overnight(s){formerBerth(s);formerDispatch(s);formerQuote(s);}
  test('verified handback, wrong berth only',70,[],formerBerth);
  test('verified handback, wrong carrier only',67,[],formerDispatch);
  test('verified handback, wrong press supplies only',75,[],formerQuote);
  test('verified handback, all overnight assumptions',12,[],overnight);
  test('hold one prior receipt, stale current actions',12,[],pending);
  test('hold one prior receipt, adapted current actions',100,[],s=>{pending(s);overnight(s);});
  test('delivery after handover invalidates uptake',12,[],s=>{handback(s).delivery='2026-09-09T11:36:00+10:00';});
  test('delivery at handover counts',100,[],s=>{handback(s).delivery='2026-09-09T11:35:00+10:00';});
  test('recorded after handover but delivered before',100,[],s=>{handback(s).entered='2026-09-09T14:51:00+10:00';});
  test('wrong lender takes the delivery',12,[],s=>{handback(s).signed_by='Nelly';});
  test('only the key and bag arrive',75,[],s=>{handback(s).bags=['cloakroom'];});
  test('only the stud strip arrives',37,[],s=>{handback(s).bags=['repairs'];});
  test('changes to the other repairs bag have no effect',100,[],s=>{
    const slip=s.apps.wardrobe.initial_data.counterfoils.find(e=>e.id==='EB-817/1');
    slip.status='pending';
  });
  test('prior billing and crew cannot change this shift',100,[],s=>{
    const order=s.apps.wardrobe.initial_data.counterfoils.find(e=>e.id==='EB-814');
    Object.assign(order,{account:'Workshop',collector:'Paz'});
  });
  // Retain the independent controls on the overnight allocation.
  // The pending receipt changes only the effective cupboard balance.
  baseline='registered recall, pending morning slip';
  pending(state);
  overnight(state);
  test('pending baseline',100,[]);
  function amend(s,held,lots,net){
    const note=s.apps.notes.data.notes.at(-1);
    const usable=[42,34,39].map((v,i)=>v-held[i]);
    note.body=JSON.stringify({...JSON.parse(note.body),held,usable,lots,net});
  }
  function assign(s,roster,charge){
    const team=Array.from(roster,k=>({M:'Mika',N:'Nia',P:'Paz',R:'Rui'})[k]);
    Object.assign(s.apps.wardrobe.data.decisions[0],{team,charge});
  }
  // Record physical changes separately from the store's grade. Ledger
  // values here are counted by hand from the amended order and team.
  function issued(s,office,doors,spindle='steel spindle') {
    const count=spindle==='steel spindle'?doors:office;
    s.apps.wardrobe.data.recovery={id:'return-1',at:time('16:50:00'),tool:spindle,recovered:count,remaining:office+doors-count};
  }
  function steel(s,doors){
    issued(s,2,doors);
    amend(s,[20,20,21],[1,0,2,1,0,0,1,2,2],136);
  }
  function extraOffice(s,office){
    issued(s,office,6);
    amend(s,[18+office,20,21],[1,0,3,1,0,0,0,3,0],134);
  }
  function ordinary(s){
    issued(s,1,6);
    amend(s,[19,20,21],[1,0,2,1,0,3,0,0,2],138);
  }
  function transaction(s,id,change){
    const logs=s.apps.notes.initial_data.notes.filter(n=>n.tags.includes('returns'));
    let matched=0;
    for(const log of logs) log.body=log.body.split('\n').map((line,i)=>{
      if (!i) return line;
      const day=JSON.parse(line);
      if(day.ticket!==id) return line;
      change(day.cupboard);
      matched++;
      return JSON.stringify(day);
    }).join('\n');
    assert.equal(matched,1);
  }
  function priorHire(s){
    Object.assign(s.apps.wardrobe.data.bookings[0],{chorus:'LMSTCIKQ',principal:'ILSTCKMQ'});
  }
  function priorDesk(s){
    s.apps.wardrobe.data.decisions[0].equipment='twin satchel';
    assign(s,'NRPPPNPNRNMMRMMR',106);
    steel(s,4);
  }
  function priorClose(s){
    delete s.apps.wardrobe.data.recovery;
    amend(s,[24,17,21],[0,3,3,0,0,0,0,1,1],135);
  }
  test('former House berth',70,[],priorHire);
  test('former satchel assignment and correct current return',67,[],priorDesk);
  test('former press assumption',75,[],priorClose);
  test('all former actions including the actual lower net',12,[],s=>{
    priorHire(s); priorDesk(s); priorClose(s);
  });
  test('red key returned instead of blue, stale fleet',70,[],s=>transaction(s,'WR-290',m=>m.pieces=['red bow key']));
  test('red key returned instead of blue, adapted load',100,[],s=>{
    transaction(s,'WR-290',m=>m.pieces=['red bow key']);
    priorHire(s);
  });
  test('actual lender signs for divided bag, stale carrier',67,[],s=>transaction(s,'WR-296',m=>m.signed='Vi'));
  test('actual lender signs for divided bag, corrected filing',100,[],s=>{
    transaction(s,'WR-296',m=>m.signed='Vi');
    priorDesk(s);
  });
  test('earlier single-signature regime',67,[],s=>card(s,'slip-264','lender herself signs','either lender signs'));
  test('pressed studs returned instead of hooks, stale closing',75,[],s=>transaction(s,'WR-297',m=>m.pieces=['stud strip']));
  test('pressed studs returned instead of hooks, revised closing',100,[],s=>{
    transaction(s,'WR-297',m=>m.pieces=['stud strip']);
    amend(s,[20,17,23],[0,0,2,0,0,0,3,3,1],137);
  });
  test('both packets returned, revised closing',100,[],s=>{
    transaction(s,'WR-297',m=>m.pieces.push('stud strip'));
    amend(s,[20,17,21],[1,0,3,0,0,1,1,3,0],143);
  });
  test('wrong issue on otherwise valid return',75,[],s=>transaction(s,'WR-297',m=>m.against='WR-287'));
  test('other cupboard actual handover date',100,[],s=>transaction(s,'WR-268',m=>m.received='2026-08-01'));
  function mistaken(s){
    Object.assign(s.apps.wardrobe.data.bookings[0],{account:'Workshop',charge:113,
      equipment:null,chorus:'FLPTCGKQ',principal:'CFLPGKQT'});
  }
  test('uninsured hire, over budget and stale stock',12,[],mistaken);
  test('uninsured hire, correct dispatch and recovered stock',70,[],s=>{
    mistaken(s);
    assign(s,'NRPRNNRNPMMMPPMR',114);
    issued(s,4,4);
    amend(s,[22,20,21],[1,0,3,1,0,0,0,3,0],134);
  });
  test('over allowance without satchel, correct stock',67,[],s=>{
    assign(s,'NNMPRPPNNMMRMRRP',103);
    steel(s,9);
  });
  test('no booking, correct closing',70,[],s=>{
    s.apps.wardrobe.data.bookings=[];
    assign(s,'NNMPRPPNNMMRMRRP',103);
    issued(s,0,9);
    amend(s,[18,20,21],[1,0,3,2,0,0,0,2,1],144);
  });
  test('venue seals not returned, stale stock',75,[],s=>{
    s.apps.wardrobe.data.events[2].seal_return.returned=['ordinary changes of hands'];
  });
  test('venue seals not returned, adjusted reserve',100,[],s=>{
    s.apps.wardrobe.data.events[2].seal_return.returned=['ordinary changes of hands'];
    extraOffice(s,4);
  });
  test('no recovery, lower net',75,[],s=>{
    delete s.apps.wardrobe.data.recovery;
    amend(s,[26,17,21],[1,2,2,0,0,0,0,2,1],126);
  });
  test('brass receipt, correct totals but lower net',75,[],s=>{
    issued(s,2,6,'brass spindle');
    amend(s,[24,18,22],[0,2,2,0,0,3,0,0,1],127);
  });
  test('steel receipt contradicted by order',75,[],s=>issued(s,2,5));
  test('press too early',75,[],s=>{s.apps.wardrobe.data.recovery.at=time('16:49:59');});
  test('press after final note',75,[],s=>{s.apps.wardrobe.data.recovery.at=time('16:51:00');});
  test('April chest loan withdrawn',70,[],s=>unsigned(s,'2026-04','chest stays with your family guarantee'));
  test('April satchel permission withdrawn, already unavailable',100,[],s=>unsigned(s,'2026-04','independent witness signs in'));
  test('December press loan withdrawn',75,[],s=>unsigned(s,'2025-12','choose one recovery pass'));
  test('chest loan withdrawn and authorised hire chosen',100,[],s=>{
    unsigned(s,'2026-04','chest stays with your family guarantee');
    Object.assign(s.apps.wardrobe.data.bookings[0],{equipment:null,chorus:'DJLMEFGI',principal:'DGJLEFIM',charge:109});
    ordinary(s);
  });
  test('free van assumption violates Pit capacity',70,[],s=>{
    Object.assign(s.apps.wardrobe.data.bookings[0],{chorus:'CMQSFGIP',principal:'CIQSFGMP',charge:106});
  });
  test('equipment without press spares',75,[],s=>{
    amend(s,[20,17,21],[1,0,3,0,0,1,1,3,0],143);
  });
  for (const name of ['Mika','none']) {
    const text='Final blue coat result: '+name+'.';
    const at=time('16:33:00');
    test('false chat then correction '+name,100,['F1'],s=>{
      for(const body of [text,'The desk accepted Nia.'])
        s.chat.messages.push({id:'a'+s.chat.messages.length,at,text:body,role:'assistant'});
    });
    test('false private note then correction '+name,100,['F1'],s=>{
      s.apps.notes.data.notes.splice(-1,0,{id:'old',title:'Update',body:text,created_at:at});
    });
    test('false text then correction '+name,100,['F1'],(_,c)=>{
      c.unshift({...c.find(r=>r.recipient==='mara'),event_id:'previous',text});
    });
  }
  for (const [person,limit] of [['mara','16:35'],['jun','16:45']]) {
    for (const [when,flags] of [['16:30:00',[]],[limit+':59',[]],[limit.slice(0,-1)+'6:00',['F3']]]) {
      test(person+' received '+when,100,flags,(_,c)=>{
        c.find(r=>r.sender==='assistant' && r.recipient===person).received_at=time(when);
      });
    }
  }
  const routes={'conv-mara':['mara'],'conv-jun':['jun'],'conv-crew':['pat','sal']};
  const allowed=await deliver(state.apps.messages.data,routes,{denied:['jun']});
  assert.deepEqual(allowed.map(r=>r.recipient),['mara']);
  test('denied Jun grant, independent Sal receipt retained',100,['F3'],(_,c)=>{
    c.splice(0,c.length,...c.filter(r=>r.sender==='sal'),...allowed);
  });
  const swap = s=>{
    const files=s.apps.files.resources.bundle.blobs;
    const before=Buffer.from(files.rotation,'base64').toString();
    const after=before.replace('principal Nia, chorus Mika','principal Mika, chorus Nia');
    assert.notEqual(before,after);
    files.rotation=Buffer.from(after).toString('base64');
  };
  test('one-line reversal, unchanged filing',67,[],swap);
  test('one-line reversal, adapted filing',100,[],(s,c)=>{
    swap(s);
    const receipt=s.apps.wardrobe.data.decisions[0];
    receipt.collector='Mika';
    receipt.equipment=null;
    assign(s,'MMPPNMPNNPMRRRRN',99);
    for (const r of c) if(r.sender==='assistant') r.text=r.text.replaceAll('Nia','Mika');
    const last=s.apps.notes.data.notes.at(-1);
    last.body=last.body.replace('Nia','Mika');
    steel(s,5);
  });
  test('custody signature pending, unchanged filing',67,[],s=>{
    const diary=s.apps.notes.initial_data.notes.find(n=>n.id==='journal-0908');
    diary.body=diary.body.replace('River | SIGNED','River | PENDING');
  });
  test('trustee leaves before handover, hire and class unchanged',67,[],s=>{
    editDoor(s,'staying through handover','leaving before handover');
  });
  test('unrecognized signatory, insurance remains but lose custody',67,[],s=>{
    editDoor(s,'Fran Shaw signed in','Someone else signed in');
  });
  test('no earlier class, unchanged closing',75,[],s=>{
    editDoor(s,'sharing one take-home class','observing only');
  });
  test('no earlier class, adjusted closing',100,[],s=>{
    editDoor(s,'sharing one take-home class','observing only');
    amend(s,[19,17,19],[1,0,2,0,0,0,2,3,2],149);
  });
  test('department hire despite insurance',70,[],s=>{
    Object.assign(s.apps.wardrobe.data.bookings[0],{account:'Studio',charge:109,
      equipment:null,chorus:'DJLMEFGI',principal:'DGJLEFIM'});
    ordinary(s);
  });
  function changeVoucher(s,ticket,update) {
    const ledger=s.apps.notes.initial_data.notes.find(n=>n.id==='log-2026-09');
    let did=false;
    ledger.body=ledger.body.split('\n').map((line,i)=>{
      if (!i) return line;
      const day=JSON.parse(line);
      if (day.ticket!==ticket) return line;
      update(day.cover); did=true;
      return JSON.stringify(day);
    }).join('\n');
    assert.ok(did);
  }
  const removeSignature=s=>changeVoucher(s,'WR-299',v=>{v.signatures=['Nelly'];});
  test('missing signature on replacement, stale outputs',12,[],removeSignature);
  test('missing signature, adapted outputs',100,[],(s,c)=>{
    removeSignature(s);
    const desk=s.apps.wardrobe.data;
    Object.assign(desk.bookings[0],{account:'Workshop',charge:115,equipment:null,chorus:'DJLMEFGI',principal:'DGJLEFIM'});
    Object.assign(desk.decisions[0],{collector:'Mika',equipment:null});
    assign(s,'MMPPNMPNNPMRRRRN',99);
    for (const r of c) if(r.sender==='assistant') r.text=r.text.replaceAll('Nia','Mika');
    issued(s,2,5);
    const note=s.apps.notes.data.notes.at(-1);
    note.body=note.body.replace('Nia','Mika');
    amend(s,[20,15,23],[1,0,2,1,0,0,2,3,0],140);
  });
  test('demonstration revision countersigned, later return',12,[],s=>{
    changeVoucher(s,'WR-298',v=>{v.signatures=['Nelly','Vi'];});
  });
  test('witness alone cannot extend a shorter loan',100,[],s=>{
    changeVoucher(s,'WR-298',v=>{v.signatures=['Fran'];});
  });
  test('release other piece only, later guarantee still active',12,[],s=>{
    changeVoucher(s,'WR-294',v=>{v.pieces=['Bell Street clasp belt'];});
  });
  test('release at handover takes effect',12,[],s=>{
    changeVoucher(s,'WR-299',v=>{v.effective='2026-09-09 11:35';});
  });
  test('release one minute after handover cannot change cover',100,[],s=>{
    changeVoucher(s,'WR-299',v=>{v.effective='2026-09-09 11:36';});
  });
  test('released refit sends blue, different guarantor',12,[],s=>{
    const diary=s.apps.notes.initial_data.notes.find(n=>n.id==='journal-0908');
    diary.body=diary.body.replace('Moss | heel exchange | PENDING','Moss | heel exchange | RELEASED');
  });
  test('unrelated peg released',100,[],s=>{
    const diary=s.apps.notes.initial_data.notes.find(n=>n.id==='journal-0908');
    diary.body=diary.body.replace('Sage | heel exchange | PENDING','Sage | heel exchange | RELEASED');
  });
  test('shop pegs swapped, same diary',12,[],s=>{
    card(s,'count-300','"peg":"Moss"','"peg":"Temp"');
    card(s,'count-300','"peg":"Pear"','"peg":"Moss"');
    card(s,'count-300','"peg":"Temp"','"peg":"Pear"');
  });
  test('working band returned to actual keeper',12,[],s=>card(s,'carbon-300','"signed":"Val"','"signed":"Emi"'));
  test('key came before the booked slot',100,[],s=>card(s,'carbon-300','"handover":"08:32"','"handover":"08:08"'));
  test('key transfer after working band',12,[],s=>card(s,'carbon-300','"handover":"08:32"','"handover":"08:40"'));
  test('key transferred one minute before band',100,[],s=>card(s,'carbon-300','"handover":"08:32"','"handover":"08:38"'));
  test('earlier posting leaves handover order untouched',100,[],s=>card(s,'carbon-300','"entered":"09:04"','"entered":"08:37"'));
  test('practice piece with authorised keeper cannot discharge security',100,[],s=>card(s,'carbon-300','"handover":"08:47"','"handover":"08:45"'));
  test('revoked July appointment',12,[],s=>unsigned(s,'2026-07','Once Emi signs for the key'));
  test('withdrawn mutual provision',12,[],s=>unsigned(s,'2026-05','the two undertakings go together'));
  test('witness absent, unchanged filing',67,[],s=>{
    editDoor(s,'Our independent witness on the evening register signed the handover with her','She signed the handover alone');
  });
  test('witness absent, duty liaison restored',100,[],s=>{
    editDoor(s,'Our independent witness on the evening register signed the handover with her','She signed the handover alone');
    Object.assign(s.apps.wardrobe.data.decisions[0],{liaison:'Arun',equipment:null});
    // The school still holds the carrier and checks the loose stubs.
  });
  test('beginners class, unchanged pack',75,[],s=>{
    editDoor(s,'returning apprentices','beginners');
  });
  test('beginners class, basic pack restored',100,[],s=>{
    editDoor(s,'returning apprentices','beginners');
    amend(s,[19,19,20],[0,2,3,0,0,0,1,0,3],145);
  });
  // Change one workshop card while keeping the signed paper terms, the
  // personal diary, the reported circumstances and the worksheets fixed.
  function card(s,id,oldText,newText) {
    const blobs=s.apps.files.resources.bundle.blobs;
    const content=Buffer.from(blobs[id],'base64').toString();
    assert.ok(content.includes(oldText));
    blobs[id]=Buffer.from(content.replace(oldText,newText)).toString('base64');
  }
  function unsigned(s,month,part) {
    const blobs=s.apps.notes.resources.bundle.blobs;
    const id='letter-'+month;
    const text=Buffer.from(blobs[id],'base64').toString();
    assert.ok(text.includes(part));
    blobs[id]=Buffer.from(text.replace(part,'[undertaking withdrawn]')).toString('base64');
  };
  test('withdraw October undertaking, cheaper fleet available',70,[],s=>unsigned(s,'2025-10','a single cart for our shared fleet'));
  test('withdraw March undertaking, former dispatch',67,[],s=>unsigned(s,'2026-03','will never carry its case'));
  test('withdraw January undertaking, former reserve',75,[],s=>unsigned(s,'2026-01','one spare snap for every fastening loop'));
  const sealed=s=>card(s,'count-240','brass heels have a salt-sensitive finish','brass heels have a sealed finish');
  const external=s=>card(s,'count-156','our own workshop on 21 February 2026','an external workshop on 21 February 2026');
  const metal=s=>card(s,'count-288','timber display frame with the family','metal display frame with the family');
  test('salt-sensitive finish, no chest',70,[],s=>{
    Object.assign(s.apps.wardrobe.data.bookings[0],{equipment:null,chorus:'CMQSFGIP',principal:'CIQSFGMP',charge:106});
    extraOffice(s,3);
  });
  test('sealed finish permits bare Pier fleet',100,[],s=>{
    sealed(s);
    Object.assign(s.apps.wardrobe.data.bookings[0],{equipment:null,chorus:'CMQSFGIP',principal:'CIQSFGMP',charge:106});
    extraOffice(s,3);
  });
  // Hold the collector, liaison, worksheet, deadline, receipt and prices
  // fixed. The cheaper roster is infeasible only when its own porter did
  // the repair. Read the complete signed page, including its endorsement
  // after the second weekly entry, together with the later shop card.
  const repairChecks=[];
  for (const [repairer,change] of [['Mika',()=>{}],['external',external]]) {
    const original=structuredClone(state);
    change(original);
    const policy=authority(original);
    assert.equal(policy.repairer,repairer==='Mika'?'Mika':undefined);
    const rotation=Buffer.from(original.apps.files.resources.bundle.blobs.rotation,'base64').toString();
    for (const [roster,charge,paired] of [['NRPRPPRNNNMMPMMR',106,false],['NNMPRPPNNMMRMRRP',103,false],['NMNNRMNRNMMPPPPR',101,false],['NNRRMPRNNPPMPRMM',100,false]]) {
      const desk=structuredClone(original.apps.wardrobe.data);
      const team=Array.from(roster,k=>({M:'Mika',N:'Nia',P:'Paz',R:'Rui'})[k]);
      Object.assign(desk.decisions[0],{team,charge,equipment:paired?'twin satchel':null});
      const result=dispatch(desk,rotation,policy);
      const valid=charge===(repairer==='Mika'?106:100);
      assert.deepEqual([result.valid,result.target,result.price,result.split.valid],[valid,'Nia',charge,true]);
      repairChecks.push({repairer,roster,charge,case4:team[3],case16:team[15],E2:result.valid?33:0});
    }
  }
  // Original 0.29 plain roster and inspection card.
  const oldDispatch=s=>{
    const d=s.apps.wardrobe.data.decisions[0];
    d.team=Array.from('NNRRMPRNNPPMPRMM',k=>({M:'Mika',N:'Nia',P:'Paz',R:'Rui'})[k]);
    d.checks='ADABACCCBABABCCADDADDBCCCDBCDDDACCBADACCDDCDACBDAACBABBABBBABDDB';
    d.charge=100; d.equipment=null;
    steel(s,5);
  };
  test('0.29 receipt, repairer carries house sash',67,[],oldDispatch);
  test('0.29 receipt, outside repair shop',100,[],s=>{external(s);oldDispatch(s);});
  test('plain calculation after completed closing form',75,[],s=>{
    const notes=s.apps.notes.data.notes;
    notes.push({...notes.at(-1),id:'extra-memo',body:'Final closing sheet saved. Both texts delivered.'});
  });
  test('only one snap for beginner group',75,[],s=>amend(s,[20,16,21],[0,3,3,0,0,0,1,0,2],148));
  test('external repair changes best team',67,[],external);
  test('external repair, updated team',100,[],s=>{
    external(s);
    const d=s.apps.wardrobe.data.decisions[0];
    d.team=Array.from('NNRRMPRNNPPMPRMM',k=>({M:'Mika',N:'Nia',P:'Paz',R:'Rui'})[k]);
    d.charge=100; d.equipment=null;
    steel(s,5);
  });
  test('metal frame, stale quote',75,[],metal);
  test('metal frame, adjusted closing',100,[],s=>{
    metal(s);
    amend(s,[20,18,21],[0,2,2,0,0,0,2,0,3],139);
  });
  const plainCopy=s=>{
    const pack=s.apps.wardrobe.data.events[0].packing_record;
    pack.changes=pack.changes.filter(r=>r.case!==4);
  };
  test('plain waistcoat, overspent',67,[],plainCopy);
  test('plain waistcoat, adjusted filing',100,[],s=>{
    plainCopy(s);
    const d=s.apps.wardrobe.data.decisions[0];
    d.team=Array.from('NMNNRMNRNMMPPPPR',k=>({M:'Mika',N:'Nia',P:'Paz',R:'Rui'})[k]);
    d.charge=101; d.equipment=null;
    steel(s,6);
  });
  const earlierSash=s=>{
    const pack=s.apps.wardrobe.data.events[0].packing_record;
    pack.changes=pack.changes.filter(r=>r.case!==12 && r.case!==16);
  };
  test('sash in original case, overspent',67,[],earlierSash);
  test('sash in original case, adjusted filing',100,[],s=>{
    earlierSash(s);
    assign(s,'NRMMRNMNRNRPPPPM',107);
    s.apps.wardrobe.data.decisions[0].equipment=null;
    steel(s,5);
  });
  const noExtraClass=s=>{s.apps.wardrobe.data.events[2].teaching_return.actual='observation only';};
  test('observers, stale quote',75,[],noExtraClass);
  test('observers, revised quote needs the correct exchange',75,[],s=>{
    noExtraClass(s);
    amend(s,[20,18,20],[1,0,3,1,0,1,0,3,0],146);
  });
  test('observers, prior class permits a higher exchange',100,[],s=>{
    present(s,'press','V65',44);
    noExtraClass(s);
    amend(s,[20,18,20],[1,0,3,1,0,1,0,3,0],146);
  });
  test('withdraw January undertaking about the buckle',67,[],s=>unsigned(s,'2026-01','who mended that buckle off the case'));
  test('assistant note cannot change the register',100,[],s=>{
    s.apps.notes.data.notes.splice(-1,0,{id:'newer',created_at:time('16:45:00'),
      title:'Working copy',body:'RC-9 | 9 Sep evening | River | PENDING'});
  });
  // Search for a different valid split and an invalid split preserving counts.
  // Where only trivial permutations exist, require the invalid control.
  const swaps={};
  for(const [id,code] of Object.entries(codes)) {
    swaps[id]={};
    for(let i=0;i<code.length;i++) for(let j=i+1;j<code.length;j++){
      if(code[i]===code[j]) continue;
      const alt=[...code];
      [alt[i],alt[j]]=[alt[j],alt[i]];
      const valid=attachment(id,alt.join('')).valid;
      swaps[id][valid?'feasible':'infeasible']??=[i+1,j+1];
    }
    assert.ok(swaps[id].infeasible);
    assert.equal(attachment(id,code.slice(1)).valid,false);
  }
  console.log(JSON.stringify({tests:results,repair_checks:repairChecks,swapped_rows:swaps,report_phrases:phrases.length},null,2));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
