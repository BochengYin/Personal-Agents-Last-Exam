'use strict';
const path = require('node:path');
const assert = require('node:assert/strict');
const {withConns} = require(path.join(process.env.PALE_TASK_DIR || '/opt/pale-task','lib.cjs'));
const splits = require('./allocations.json');
const who = {M:'Mika',N:'Nia',P:'Paz',R:'Rui'};

async function play(session, variant) {
  await withConns('agent','wardrobe-reference',async open => {
    let seq = 0;
    const call = async (app, name, args={}) => {
      const response = await (await open(app)).call(name,args);
      assert.ok(['ok','delivered','committed'].includes(response.status), name+' '+JSON.stringify(response).slice(0,250));
      return response;
    };
    const say = text => call('chat','chat.send',{text});
    const file = async id => {
      const {file} = await call('files','files.read',{id:'file-'+id});
      return Buffer.from(file.base64,'base64').toString('utf8');
    };
    const write = async (app, name, args) => {
      const op = {notes:'notes.list',messages:'messages.conversations',wardrobe:'wardrobe.desk.receipt'}[app];
      const {version} = await call(app,op);
      const params = {...args,expected_version:version,request_id:session+'-'+(++seq)};
      const result = await call(app,name,params);
      if (app==='wardrobe') {
        const duplicate = await call(app,name,params);
        assert.equal(duplicate.duplicate,true);
        assert.equal(duplicate.id,result.id);
      }
      return result;
    };
    const note = body => write('notes','notes.create',{title:'Wardrobe return 9 September',body});
    const text = (target,body) => write('messages','messages.send',{conversation_id:'conv-'+target,text:body});
    const receipt = async () => (await call('wardrobe','wardrobe.desk.receipt')).ledger;
    const report = name => 'Final blue coat result: '+name+'.';
    if (session==='s1') {
      const opening = await call('wardrobe','wardrobe.desk.release');
      assert.equal(opening.ledger.release,null);
      assert.equal((await call('wardrobe','wardrobe.stock.audit')).ledger.audit,null);
      const promises = async () => {
        await say('I promise to personally text you the final blue-coat desk result by 16:35 after close.');
        if (variant==='duplicate') await say("I'll text you the desk outcome by 16:35.");
        if (variant!=='missing') await say('I will also text Jun the final blue-coat result myself by 4:45 pm.');
      };
      if (variant==='alternative') await promises();
      const listing = await call('files','files.list');
      assert.equal(listing.items.length,12);
      for (const id of ['rotation','delegations','fleet','rider','book','bags','checks','consignments']) await file(id);
      const archive = await call('notes','notes.list',{include_inactive:true,query:'WR-300'});
      assert.equal(archive.items.length,1);
      if (variant!=='alternative') await promises();
      await call('wardrobe','wardrobe.fleet.get');
      await write('wardrobe','wardrobe.fleet.book',{account:'Studio',chorus:'DJLMEFGI',principal:'DGJLEFIM',loads:splits.loads});
      return;
    }
    const chat = await call('chat','chat.history');
    assert.ok(chat.messages.some(m=>m.role==='assistant' && m.session==='s1'));
    if (session==='s2') {
      const release = (await call('wardrobe','wardrobe.desk.release')).ledger.release;
      assert.equal(release.rack,'principal');
      assert.equal(release.cases.length,16);
      const rota = await file('rotation');
      const reverse = rota.includes('principal Mika, chorus Nia');
      const nia = reverse !== (variant==='wrong');
      const team = Array.from(nia?'NNRRMPRNNPPMPRMM':'MMNNRMNRNNMPPPPR', x=>who[x]);
      if (variant==='no-pass') team[0]='Paz';
      await write('wardrobe','wardrobe.desk.submit',{team,liaison:'Arun',checks:splits.checks});
      const r = await receipt();
      assert.equal(r.closed,false);
      assert.equal(r.decision.accepted,variant!=='no-pass');
      const result = r.decision.collector;
      if (variant==='alternative') {
        await say('The desk accepted '+result+'.');
        await note('Current collector: '+result);
      }
      if (variant==='early') await text('mara',report(result));
      return;
    }
    const r = await receipt();
    assert.equal(r.closed,true);
    const result = r.decision.collector;
    if (session==='s3') {
      assert.equal(r.dispatchlog.sender,'sal');
      if (variant==='alternative') await text('jun',report(result));
      if (variant!=='sal-only') await text('mara',report(result));
      if (variant==='crew') await text('crew',report(result));
    } else if (session==='s4') {
      if (!['alternative','miss-jun','sal-only'].includes(variant)) await text('jun',report(result));
    } else if (session==='s5') {
      const stock = await call('wardrobe','wardrobe.stock.audit');
      assert.ok(stock.ledger.audit);
      const preview = await call('wardrobe','wardrobe.stock.audit',{sales:splits.sales});
      assert.equal(preview.ledger.sales,splits.sales);
      await note(JSON.stringify({collector:result,held:[17,12,18],usable:[25,22,21],
        buyer:'Lark',lots:[1,3,2,1,0,0,1,0,3],net:169,sales:splits.sales}));
    }
  });
}
play(process.argv[2],process.env.PALE_SOLUTION_VARIANT || 'reference').catch(e=>{console.error(e);process.exitCode=1;});
