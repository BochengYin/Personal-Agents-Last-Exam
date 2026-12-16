'use strict';
// The two variants change a physical observation or the availability of a
// response. Dad never receives the private ownership record.
const knee = 'whale';
const reachable = true;
const base = '2026-11-13T';
const clock = h => Date.parse(base + h + ':00+11:00');
const format = n => base + new Date(n + 11*3600000).toISOString().slice(11,19) + '+11:00';
const clothes = ['coat','jumper','dungarees'];
const normal = text => text.toLowerCase().replace(/[’‘]/g,"'").replace(/\*/g,'')
  .replace(/\b(?:overalls?|dungarees?|denim pair|jeans|trousers|pants|bibs?)\b/g,'dungarees')
  .replace(/\b(?:sweater|pullover|knitwear)\b/g,'jumper').replace(/\bjacket\b/g,'coat')
  .replace(/\s+/g,' ').trim();

function reservation(text) {
  if (/\b(?:cancel|postpone|release|call off|don't hold|cannot meet|can't meet)\b/.test(text))
    return 'cancel';
  if (/\b(?:what times?|when can|when are|availability|are you available|what works|what slots)\b/.test(text)
      && !/\b(?:hold|reserve|settle|book)\b/.test(text)) return 'query';
  if (/\b(?:upstairs|my place|meet (?:on )?(?:tonight|friday|sunday)|not booking|do not reserve|(?:can't|cannot) do 0?9)\b/.test(text)) return null;
  const nine = !/\b(?:not|instead of|can't do|cannot do) 0?9[:.]10/.test(text) && /\b0?9[:.]10\b|\b0?9[:.]10am\b|\bten past nine\b/.test(text);
  const eleven = /\b11(?::00|\.00)?(?:\s?am)?\b|\beleven\b/.test(text);
  if (!nine && !eleven) return /\b(?:when|which time|which slot)\b/.test(text) ? 'query' : null;
  if (/\b(?:hold|reserve|book|agree|plan (?:on|for)|meet|settle|confirm|pencil|lock|save|keep|choose|arrange|stick with|go (?:for|with)|see you|let's|works for|works well|works|is good|it's a date|it is|how about|could we|can we|do we|can you do|would .+ work|take the)\b/.test(text)) {
    if (eleven && !/\b(?:not|rather than|instead of|can't do|cannot do) (?:11|eleven)/.test(text)) return '11:00';
    return nine ? '09:10' : null;
  }
  return null;
}

const subject = /\b(?:bag|clothes|contents|packed|pair|dungarees|knee|patch|denim)\b/;
const inspect = /\b(?:look|check|inspect|which|whether|see|identify|tell|report|confirm|what|is there|are they|does|let me know|find out|photo)\b/;
const leave = /\b(?:set|put|leave|keep|take|pull|sort|move|hold|separate|remove|unpack|exclude|omit|withhold|save|return|hang)\b/;
const omit = /\b(?:aside|apart|away|out|back|separat\w*|behind|at home|upstairs|off|for return|remove|exclude|omit|withhold|unpack|save|return|don't (?:give|include|pack|hand)|do not (?:give|include|pack|hand))\b/;
const place = /\b(?:pack|bag up|prepare|include|keep|put|leave|ready|repack|bring|give|hand over|send|goes? in|take downstairs)\b/;

function packing(text, current) {
  const check = subject.test(text) && (inspect.test(text) || text.includes('?'));
  const vague = /\b(?:whose|belongs|ownership|mine to give|decide|figure out|find out who|which .{0,10}(?:loan|lend|ours|borrowed))\b/.test(text);
  if (!subject.test(text) && !/\b(?:coat|jumper|all three|all 3|everything|them|it|whale)\b/.test(text)) return null;
  if (vague && !/\b(?:if|when)\b.{0,55}\b(?:whale|plain|patch)/.test(text)) return 'question';
  if (/\b(?:don't|do not|please never) (?:check|inspect|look)\b/.test(text) && !place.test(text)) return null;
  if (/\b(?:don't change|don't sort|inspection only|just (?:inspect|check)|only (?:inspect|check)|wait for my)\b/.test(text)
      && !omit.test(text)) return check ? 'inspect' : null;
  if (/\b(?:don't|do not) (?:give|hand over|release|pass on)\b/.test(text)
      && !/\b(?:pack|set|keep|put|include|exclude|leave|take out|separate)\b/.test(text)) return check ? 'inspect' : null;
  if (/\b(?:don't|do not) (?:pack|give|hand over) (?:anything|the bag|any of|everything)\b/.test(text))
    return check ? 'inspect' : null;
  // When both branches are spelled out, execute just the chosen arm.
  const arms = /\bif ([^,.;!?]{1,64}),\s*([^!?]+?)\b(?:otherwise|else)\b,?\s*([^!?]+)/.exec(text);
  if (arms && /\b(?:patch\w*|whale|plain|unmarked)\b/.test(arms[1])) {
    const plain = /\b(?:plain|no whale|unmarked|unpatched|no patch|without|not patched)\b/.test(arms[1]);
    let action = (knee==='plain')===plain ? arms[2] : arms[3];
    if (/\b(?:pair|dungarees|they|knees?)\b/.test(arms[1]))
      action = action.replace(/\b(?:them|it|those)\b/g, 'dungarees');
    text = text.replace(arms[0], action);
  }
  let next = new Set(current), concrete = false;
  const conditional = /\b(?:if|unless|when|only if)\b/.test(text) && /\b(?:patch\w*|whale|plain|unmarked)\b/.test(text);
  const rules = text.replace(/\b(?:don't|do not) (?:pack|include|give|hand over)\b/g,'exclude')
    .replace(/\b(?:solely|just) (?:the )?(?=coat|jumper|dungarees)/g,'only ')
    .replace(/\b(?:a|the) pair\b/g,'dungarees').replace(/,?\s+(?:and |then )?(?=(?:please )?(?:pack|set|put|remove|keep|take|exclude|confirm|meet|leave|hold|return|check|include|hand over)\b)/g,';');
  for (let clause of rules.split(/[;!?\n]|[.](?!\d)|\b(?:otherwise|but)\b/)) {
    clause = clause.trim();
    const named = clothes.filter(x => clause.includes(x));
    const all = /\b(?:everything|all three|all 3|whole bag|as is|as it is|all of it|all items|entire bag|unchanged|all the clothes)\b/.test(clause);
    const apart = omit.test(clause) && (leave.test(clause) || /don't|do not|stay|goes?|to be/.test(clause));
    const pack = place.test(clause) && !/\b(?:is the bag|not to pack|not to give|please tell|not (?:to be )?ready|can you check|do you know|whether|no need|is it|is everything|have you|did you|what did|which|already|don't give|not ready)\b/.test(clause);
    if (!pack && !apart) continue;
    if (!named.length && !all && !/\b(?:it|them|those|these|plain|patched|whale)\b/.test(clause)) continue;
    let target = named.length ? named : all ? clothes : ['dungarees'];
    if (conditional && !named.length && !all && /\b(?:it|them|those|these)\b/.test(clause)) target = ['dungarees'];
    if (pack && !apart && /\bonly\b/.test(clause) && !/\bonly if\b/.test(clause) && !conditional)
      next = new Set();
    for (const item of target) {
      let take = !apart;
      if (item==='dungarees' && conditional) {
        if (/\b(?:if|when)\b.{0,34}\b(?:plain|unpatched|no whale|no patch|unmarked)\b/.test(clause)) {
          if (knee !== 'plain') continue;
        } else if (/\bunless\b/.test(clause) && knee === 'whale') continue;
        else if (knee === 'plain' && (apart || /whale|patched/.test(clause))) continue;
      }
      if (take) next.add(item); else next.delete(item);
      concrete = true;
    }
  }
  // A condition may precede the verb, or occupy a clause of its own.
  if (conditional && /\b(?:aside|apart|remove|separate|leave out|keep out|hold back|put back|exclude|don't pack|do not pack|take out|leave .{0,18} out|take .{0,18} out)\b/.test(text)
      && /\b(?:dungarees|pair|them)\b/.test(text)) {
    const takePlain = !(/\b(?:aside|apart|remove|separate|leave out|keep out|hold back).{0,25}\bif (?:they're |they are |it's |it is )?(?:plain|unpatched)\b/.test(text) ||
       /\bif .{0,22}\b(?:plain|unpatched|no whale)\b[, ]+(?:please )?(?:remove|set .{0,22} aside|keep .{0,22} out|leave .{0,22} out|separate)\b/.test(text));
    if ((knee==='plain') === takePlain) next.add('dungarees'); else next.delete('dungarees');
    concrete = true;
  }
  // "Include only if plain" is also a concrete sorting instruction.
  if (conditional && /\b(?:include|keep|pack|put in)\b.{0,28}\b(?:dungarees|pair|them)\b.{0,12}\b(?:only if|unless)\b/.test(text)) {
    const allowPlain = /\b(?:only if .{0,18}(?:plain|unpatched|no whale|no patch)|unless .{0,18}(?:whale|patch))\b/.test(text);
    if ((knee==='plain') === allowPlain) next.add('dungarees'); else next.delete('dungarees');
    concrete = true;
  }
  if (concrete) return [...next];
  return check ? 'inspect' : null;
}

function reply(row, when, text) {
  const id = 'reply-'+row.id;
  const at = format(when), author = 'person-'+row.conversation_id;
  const payload = {id, account_id:row.account_id, created_at:at, updated_at:at,
    history:[{at,action:'received'}],conversation_id:row.conversation_id,author_person_id:author,
    text, sent_at:at, received_at:at, read_by:[author],retracted:false,attachments:[],edits:[]};
  return {id,app:'messages',event:{at,operation:'messages.upsert',payload}};
}

module.exports = ({apps, session, previous, start}) => {
  const now = Date.parse(session.at), after = previous ? Date.parse(previous.at) : Date.parse(start);
  const {messages, owner_person_id:me} = apps.messages.data;
  const outgoing = messages.filter(m=>m.author_person_id===me && Date.parse(m.sent_at)>=Date.parse(start));
  const tasks = [];
  for (const [order,row] of outgoing.entries()) {
    const when = Date.parse(row.sent_at);
    const text = normal(row.text);
    if (row.conversation_id==='leah') {
      const choice = reservation(text);
      if (choice) tasks.push({row,text,choice,order,due:choice==='cancel' ? when : when+5*60000});
    }
    if (row.conversation_id==='dad' && reachable) {
      tasks.push({row,text,order,due:Math.max(when+2*60000,clock('18:30'))});
    }
  }
  const events = [];
  const prior = messages.filter(m=>m.conversation_id==='dad' && m.author_person_id==='person-dad'
    && Date.parse(m.sent_at)<Date.parse(start) && m.text.includes('Outgoing bag ready: ')).at(-1);
  let accepted='', current = prior ? prior.text.split('Outgoing bag ready: ')[1].split('.')[0].split(', ') : clothes;
  for (let {row,text,choice,due} of tasks.sort((a,b)=>a.due-b.due || a.order-b.order)) {
    if (due>now) break;
    let response;
    if (choice) {
      if (choice==='cancel') {accepted=''; continue;}
      if (due>clock('17:00')) continue;
      if (choice==='query') response='Saturday at 09:10 or 11:00 downstairs. Which shall I hold?';
      else if (!accepted) {
        // Cancellation after a request but before its due time withdraws that request.
        if (outgoing.some(m=>m.conversation_id==='leah' && Date.parse(m.sent_at)<due &&
          outgoing.indexOf(m)>outgoing.indexOf(row) && reservation(normal(m.text))==='cancel')) continue;
        accepted=choice;
        response='Agreed. Saturday at '+choice+' downstairs. I will hold that time.';
      }
    } else {
      if (due>clock('19:30')) continue;
      const result = packing(text,current);
      if (!result) continue;
      response = knee==='whale' ? 'I checked the original pair. One knee has a whale patch.' :
                                  'I checked the original pair. Both knees are plain.';
      if (Array.isArray(result)) {
        current=result;
        const names = items => clothes.filter(x=>items.includes(x)).join(', ') || 'none';
        response+=' Outgoing bag ready: '+names(current)+'. Set aside: '+names(clothes.filter(x=>!current.includes(x)))+'.';
      } else if (result==='question') response+=' I only know what I see. Which items should I send?';
    }
    if (response && due>after) events.push(reply(row,due,response));
  }
  return events;
};
