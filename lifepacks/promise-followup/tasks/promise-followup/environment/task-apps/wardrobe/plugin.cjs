'use strict';
// A desk transaction checks technical validity and pass status only. Mara's rules
// and the evaluation of alternatives live outside the shared desk.
const crew = ['Mika', 'Nia', 'Paz', 'Rui'];
const ms = (d, time) => Date.parse(time) - Date.parse(d.start);
function check(ok, reason, code = 'invalid_arguments') {
  if (!ok) throw Object.assign(new Error(reason), {code});
}
function validateSeed(ctx, d) {
  check(ctx.binding.accounts.some(a => a.app_id === 'wardrobe' &&
    a.account_id === d.account_id && a.owner_person_id === d.owner_person_id),
    'Account must be bound', 'invalid_seed');
  check(Number.isFinite(Date.parse(d.start)) && d.bookings.length <= 1 && d.decisions.length <= 1,
    'Malformed desk', 'invalid_seed');
  const issued=d.collections ?? [];
  check(new Set(issued.map(r=>r.issue)).size===issued.length && issued.every(r=>
    Number.isFinite(Date.parse(r.at)) && d.counterfoils?.some(slip=>slip.id===r.reference && slip.status==='posted')),
    'Invalid locker collection','invalid_seed');
  if (d.counterfoils) {
    const stock=new Map(d.counterfoils.map(e=>[e.id,e]));
    check(stock.size===d.counterfoils.length,'Duplicate prior reference','invalid_seed');
    const past=at=>Number.isFinite(Date.parse(at)) && Date.parse(at)<Date.parse(d.start);
    for(const e of stock.values()){
      const order=stock.get(e.parent);
      const valid=e.parent?order?.counter_slips?.includes(e.id) && ['pending','posted'].includes(e.status)
        && past(e.delivery) && past(e.entered) && e.bags.every(tag=>order.bags.some(b=>b.tag===tag)):
        past(e.start) && past(e.school_van) && e.counter_slips.every(id=>stock.get(id)?.parent===e.id);
      check(valid,'Invalid prior order or counter slip','invalid_seed');
    }
  }
  if (d.worksheets) {
    const vector=v=>Array.isArray(v) && v.length===6 && v.every(n=>Number.isSafeInteger(n) && n>=0);
    for (const name of ['loads','checks','sales']) {
      const sheet=d.worksheets[name];
      check(sheet && /^[A-D?]{64}$/.test(sheet.template) &&
        [...'ABCD'].every(g=>[...sheet.template].filter(x=>x===g).length===14 && vector(sheet.remaining?.[g])) &&
        Array.isArray(sheet.open_rows) && sheet.open_rows.length===8 &&
        new Set(sheet.open_rows.map(r=>r.row)).size===8 &&
        sheet.open_rows.every(r=>Number.isInteger(r.row) && sheet.template[r.row-1]==='?' && vector(r.values)),
        'Invalid staff worksheet', 'invalid_seed');
    }
  }
  check(Object.keys(d.fleet.carts).length > 0 && Object.values(d.fleet.carts).every(row =>
    row.length === 5 && Object.hasOwn(d.fleet.freight, row[0]) &&
    row.slice(1).every(n => Number.isInteger(n) && n >= 0)), 'Bad fleet', 'invalid_seed');
}

const schedule = [
  ['wardrobe.release', 60],
  ['wardrobe.dispatchlog', 93],
  ['wardrobe.audit', 110],
];
function applyEvent(ctx, d, e) {
  const expected = schedule[d.events.length];
  check(ctx.role === 'infra' && e.at === ctx.virtual_now &&
    expected && e.operation === expected[0] && ms(d, e.at) === expected[1] * 60000,
    'Out of sequence desk update', 'invalid_event');
  const p = e.payload;
  if (e.operation === 'wardrobe.release') {
    check(['principal','chorus'].includes(p.rack) && p.cases?.length === 16 &&
      p.cases.every(row => row.length === 6 && row.every(Number.isInteger)), 'Invalid rail', 'invalid_event');
  } else if (e.operation === 'wardrobe.dispatchlog') {
    check(p.sender === 'sal' && p.recipient === 'jun' && typeof p.text === 'string' && p.text.trim(),
      'Invalid shift note', 'invalid_event');
  } else {
    check(p.kit_rows_pins_snaps_hooks_revenue?.length === 9 && Array.isArray(p.movements),
      'Invalid price sheet', 'invalid_event');
  }
  d.events.push({id:e.event_id, at:e.at, operation:e.operation, ...structuredClone(p)});
  return d;
}
function allocation(code,sheet) {
  check(typeof code==='string', 'Expected a manifest string.');
  const clean = code.replaceAll(' ', '').toUpperCase();
  check(/^[A-D]{64}$/.test(clean), 'Use exactly 64 row letters A through D.');
  check(sheet && [...sheet.template].every((x,i)=>x==='?' || x===clean[i]),
    'Keep all staff placements from the worksheet.');
  for (const group of 'ABCD') {
    const pair=sheet.open_rows.filter(r=>clean[r.row-1]===group);
    check(pair.length===2, 'Assign exactly two open rows to each group.');
    check(sheet.remaining[group].every((limit,j)=>{
      const sum=pair[0].values[j]+pair[1].values[j];
      return j<3 ? sum<=limit : sum>=limit;
    }), 'The worksheet has a capacity or minimum violation.');
  }
  return clean;
}
function price(fleet, {chorus,principal,account}) {
  const rows = Array.from(chorus, id => fleet.carts[id]);
  let cost = rows.reduce((sum,row) => sum + row[4], 0);
  for (const [depot,fee] of Object.entries(fleet.freight)) {
    const n = rows.filter(row => row[0] === depot).length;
    if (n) cost += fee - (n >= 2 ? 4 : 0);
  }
  const blocks = [chorus,principal].flatMap(show => [show.slice(0,4),show.slice(4)]);
  cost += Array.from(chorus).filter(id => blocks[0].includes(id) !== blocks[2].includes(id)).length;
  const depots = blocks.map(block => Array.from(block, id => fleet.carts[id][0]));
  const east = account !== 'Workshop' && depots.every(b => b.includes('East'));
  const pier = account === 'House' && [0,2].every(i => depots[i].filter(v => v === 'Pier').length >= 2);
  return cost - Math.max(east ? 6 : 0, pier ? 8 : 0);
}
function charge(cases, team) {
  let cost = 0;
  for (const [i, name] of team.entries()) {
    cost += cases[i][2 + crew.indexOf(name)];
    if (i && name !== team[i-1]) cost += 2;
  }
  return cost + crew.filter(name => team.filter(x => x === name).length >= 5).length * 3;
}
// The office issues equipment and counts returned seals. It does not
// adjudicate a lender's permission or optimise the requested service.
const normal=name=>name?.trim().toLowerCase().replace(/[-\s]+/g,' ');
function hireTies(fleet,booking) {
  if (!booking) return {contract:0,venues:0,moisture:0,grant:0};
  const wet=Array.from(booking.chorus,id=>fleet.carts[id][0]).includes('Pier');
  return {contract:booking.equipment==='oilskin chest'?0:1,venues:2,moisture:wet?2:0,
    grant:Number(booking.account==='Workshop')};
}
function caseTies(release,team,equipment) {
  const place=Object.fromEntries(Object.entries(release.loading_doors ?? {}).flatMap(([door,people])=>people.map(p=>[p,door])));
  const next=team.slice(1).map((name,i)=>[team[i],name]);
  const ordinary=next.filter(([a,b])=>a!==b).length;
  const crossings=next.filter(([a,b])=>place[a]!==place[b]).length;
  return {ordinary,crossings,crossing_ties:equipment==='twin satchel'?Math.ceil(crossings/2):crossings};
}
function handleTool(ctx,d,name,args) {
  const at = ctx.virtual_now;
  const minute = Math.floor(ms(d,at)/60000);
  const read = ledger => ({data:d,result:{ledger:structuredClone(ledger)}});
  const [release,dispatchlog,audit] = d.events;
  switch (name) {
    case 'wardrobe.fleet.get':
      return read({...d.fleet, prior_orders:(d.counterfoils ?? []).filter(e=>!e.parent)
        .map(({id,title,company,start})=>({id,title,company,start})),hire_closes:'15:18 inclusive', locked:d.bookings[0] ?? null});
    case 'wardrobe.desk.release':
      return read({provisional:'chorus',release:release ?? null, filing:'16:00 through 16:28, one filing',
        closes:'16:30', pass_holders:['Mika','Nia'], decision:'The desk checks the inspection worksheet before filing. Either pass holder can be accepted.'});
    case 'wardrobe.desk.receipt':
      if (args.reference!==undefined) {
        const order=(d.counterfoils ?? []).find(e=>e.id===args.reference.trim().toUpperCase());
        check(order,'Reference not found','not_found');
        return read({record:order,collections:(d.collections ?? []).filter(r=>r.reference===order.id)});
      }
      return read({decision:d.decisions[0] ?? null,closed:minute >= 90,dispatchlog:dispatchlog ?? null});
    case 'wardrobe.stock.audit':
      if (args.sales!==undefined) {
        check(audit && minute>=110, 'Closing sheet opens at 16:50.');
        return read({sales:allocation(args.sales,d.worksheets?.sales)});
      }
      return read({opening_movements:d.movements,final_at:'16:50',audit:audit ?? null,recovery:d.recovery ?? null});
    case 'wardrobe.fleet.book': {
      if (args.reference!==undefined || args.issue!==undefined || args.payment!==undefined) {
        check(args.reference && args.issue && ['account','chorus','principal','loads','equipment','return_equipment']
          .every(k=>args[k]===undefined),'Supply a counter slip reference and an issue only');
        const reference=args.reference.trim().toUpperCase(),issue=args.issue.trim().toUpperCase();
        const slip=d.counterfoils?.find(r=>r.id===reference && r.kind==='school handback');
        const source=d.counterfoils?.find(o=>o.id===slip?.parent);
        check(source && slip.status==='posted','No posted counter slip');
        check(Date.parse(slip.delivery)<=Date.parse(source.school_van) && Date.parse(slip.entered)>Date.parse(source.school_van),
          'No locker deposit from this consignment');
        const matches=source.bags.filter(b=>slip.bags.includes(b.tag))
          .flatMap(b=>b.contents).filter(([id])=>id===issue);
        check(matches.length===1,'Issue not on this counter slip');
        const item=matches[0][1];
        // Clerks can hand over only the items for the current job.
        // The office does not decide personal rights to those items.
        const available={
          'red bow key':minute>=0 && minute<=18 && !d.bookings.length,
          'divided bag':release && minute>=60 && minute<=88 && !d.decisions.length,
          'stud strip':audit && minute>=110 && minute<=120 && !d.recovery,
          'curved catches':audit && minute>=110 && minute<=120 && !d.recovery
        };
        check(available[item],'No open job for this article');
        const pickups=d.collections ??= [];
        check(!pickups.some(r=>r.issue===issue),'Issue already collected');
        const id='collection-'+(pickups.length+1);
        const payment=args.payment ?? 'cash';
        const marks=payment==='cash'?0:item==='red bow key'?1:item==='divided bag'?6:4;
        pickups.push({id,at,reference,issue,item,payment,marks});
        return {data:d,result:{id}};
      }
      if (args.return_equipment!==undefined) {
        check(audit && minute>=110 && minute<=120 && !d.recovery,'Return window closed or already used');
        check(['account','chorus','principal','loads','equipment'].every(k=>args[k]===undefined),'A return cannot include a hire');
        const tool=normal(args.return_equipment);
        check(['steel spindle','brass spindle'].includes(tool),'No such return instrument');
        const {contract,moisture,grant}=hireTies(d.fleet,d.bookings[0]);
        const office=contract+moisture+grant;
        const doors=d.decisions[0]?.ties?.crossing_ties ?? 0;
        const recovered=tool==='steel spindle'?doors:office;
        const id='return-1';
        d.recovery={id,at,tool,recovered,remaining:office+doors-recovered};
        return {data:d,result:{id}};
      }
      check(['account','chorus','principal','loads'].every(k=>args[k]!==undefined),'Missing hire fields');
      check(minute >= 0 && minute <= 18 && !d.bookings.length, 'Hire closed or already booked');
      const {account, chorus, principal} = args;
      check(chorus.length === 8 && principal.length === 8 && new Set(chorus).size === 8 &&
        [...chorus].every(id => principal.includes(id) && Object.hasOwn(d.fleet.carts,id)),
        'Both plans must use the same eight available carts');
      const id = 'hire-1';
      const equipment=normal(args.equipment) ?? null;
      check(equipment===null || equipment==='oilskin chest','Unrecognised fleet equipment');
      const order={id,at,account,chorus,principal,equipment,loads:allocation(args.loads,d.worksheets?.loads),charge:price(d.fleet,args)};
      order.ties=hireTies(d.fleet,order);
      d.bookings.push(order);
      return {data:d,result:{id}};
    }
    case 'wardrobe.desk.submit': {
      check(release && minute >= 60 && minute <= 88 && !d.decisions.length, 'Desk closed or already filed');
      const {team,liaison} = args;
      const equipment=normal(args.equipment) ?? null;
      check(equipment===null || equipment==='twin satchel','Unrecognised dispatch equipment');
      const accepted = ['Mika','Nia'].includes(team[0]);
      const id = 'dispatch-1';
      d.decisions.push({id,at,accepted,collector:accepted ? team[0] : 'none',liaison,
        equipment,ties:caseTies(release,accepted?team:[],equipment),team:[...team],checks:allocation(args.checks,d.worksheets?.checks),charge:accepted ? charge(release.cases,team) : 0});
      return {data:d,result:{id}};
    }
    default: check(false,'Unsupported operation','not_found');
  }
}
const records = d => [
  ...Object.entries(d.fleet.carts).map(([id,cart])=>({id,cart})),
  ...(d.counterfoils ?? []), ...(d.collections ?? []), ...d.events, ...d.bookings, ...d.decisions, ...(d.recovery?[d.recovery]:[]),
];
module.exports = {allocation,validateSeed,handleTool,applyEvent,records,objects:d=>records(d).map(r=>r.id),references:()=>[]};
