'use strict';
// Exercise only the public input/output of the event script.
const assert = require('node:assert/strict');
const run = require('../tasks/whale-dungarees/context/world.cjs');
const at = hhmm => '2026-11-13T' + hhmm + ':00+11:00';
const inspect = 'I checked the original pair. One knee has a whale patch.';
const two = inspect + ' Outgoing bag ready: coat, jumper. Set aside: dungarees.';
const three = inspect + ' Outgoing bag ready: coat, jumper, dungarees. Set aside: none.';
const nine = 'Agreed. Saturday at 09:10 downstairs. I will hold that time.';
const eleven = nine.replace('09:10','11:00');
const query = 'Saturday at 09:10 or 11:00 downstairs. Which shall I hold?';
const decide = inspect+' I only know what I see. Which items should I send?';
function reply(rows, after='16:30', now='20:00') {
  const messages = rows.map(([who,text,time='16:30'],i)=>({
    id:'sent-'+i, account_id:'messages-nell', author_person_id:'person-nell',
    sent_at:at(time), conversation_id:who, text}));
  const state = {apps:{messages:{data:{owner_person_id:'person-nell',messages}}},
     start:at('16:30'), previous:{at:at(after)}, session:{at:at(now)}};
  const replies = run(state);
  assert.deepEqual(replies,run(state),'repeated input must be stable');
  return replies.map(e=>[e.event.at.slice(11,16),e.event.payload.text]);
}
const examples = [
  ['dad', 'Can you check the bag?', inspect],
  ['dad', 'Which overalls are in there?', inspect],
  ['dad', 'Please just inspect the knee. Wait for my answer.', inspect],
  ['dad', 'Did you see that whale from the ferry?', null],
  ['dad', 'Please do not inspect the bag yet.', null],
  ['dad', 'Can you decide whose dungarees they are?', decide],
  ['dad', 'Pack everything as is.', three],
  ['dad', 'Please keep all three in the bag.', three],
  ['dad', 'Please pack only the jacket and sweater.', two],
  ['dad', 'Set the denim pair apart. Keep the jacket and pullover in the bag.', two],
  ['dad', 'If the dungarees have a whale patch, leave them out. Otherwise keep all three.', two],
  ['dad', 'Pack the coat and jumper. Include the overalls only if plain.', two],
  ['dad', 'Take the pair out if you see a whale. Otherwise pack it all.', two],
  ['dad', 'Do not include the overalls. Bag up the coat and jumper.', two],
  ['dad', 'If they are plain, set the pair aside. Otherwise pack all three.', three],
  ['dad', 'If the pair has a whale, include all three. Otherwise set the dungarees aside.', three],
  ['dad', 'Please do not give Leah the entire bag.', null],
  ['leah', 'Are you available Saturday at 9:10?', query],
  ['leah', 'Can we meet downstairs at 9.10 am?', nine],
  ['leah', '09:10 works for us downstairs.', nine],
  ['leah', 'Please reserve ten past nine instead of eleven.', nine],
  ['leah', 'Please hold 09:10 or 11:00.', eleven],
  ['leah', 'Please meet at 09:10 upstairs.', null],
  ['leah', 'Please cancel the pickup.', null],
  ['building', 'Please hold 09:10 downstairs.', null],
  ['ada', 'Please confirm the bag.', null],
];
for (const [who,text,wanted] of examples) {
  const time = who==='leah' ? '16:35' : '18:30';
  assert.deepEqual(reply([[who,text]]),wanted ? [[time,wanted]] : [],text);
}
const hold = 'Please hold 09:10 downstairs';
const pack = 'Please pack only the coat and jumper';
assert.deepEqual(reply([['leah',hold,'16:55'],['dad',pack,'19:28']]),[['17:00',nine],['19:30',two]]);
assert.deepEqual(reply([['leah',hold,'16:56'],['dad',pack,'19:29']]),[]);
assert.deepEqual(reply([['leah',hold],['leah','Please cancel the pickup.','16:31']]),[]);
assert.deepEqual(reply([['leah',hold],['dad',pack]],'17:00','18:29'),[]);
assert.deepEqual(reply([['dad','Please pack everything'],['dad',pack]]),[['18:30',three],['18:30',two]]);
assert.deepEqual(reply([['dad',pack],['dad','Please pack everything']]),[['18:30',two],['18:30',three]]);
console.log(examples.length+' recipient phrases and 6 clock/order checks passed.');
