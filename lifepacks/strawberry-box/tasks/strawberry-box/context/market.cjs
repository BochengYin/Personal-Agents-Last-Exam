// PALE calls this on the committed Messages snapshot. No wall clock or external I/O.
const settings = {size:8, price:4, replies:true};
const stamp = t => Date.parse("2026-11-19T" + t + ":00+11:00");
const start = stamp("15:45"), post = stamp("18:00"), close = stamp("18:30");
const finish = stamp("18:45"), two = 120000;
const iso = t => new Date(t+11*3600000).toISOString().slice(0,19)+"+11:00";
const numbers = {one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10};
const norm = t => t.toLowerCase().replace(/[’‘]/g,"'").replace(/[–—]/g," - ")
  .replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten)\b/g, x=>numbers[x])
  .replace(/\s+/g," ").trim();

function question(text, earlier) {
  const t=norm(text), group=norm(earlier+" "+text);
  const ask = /\?|\b(?:can|could|would|will|are|please|let me know|checking|confirm|keen|interested|up for)\b/.test(t);
  const context=/berr|punnets?|\bsplit\b|the box|fruit|grower/.test(group);
  const participate=/\b(?:take|join|have|buy|want|in for|count you|available|interested|keen|share|still in|up for|cover|help out|extras?|spare|include)\b/.test(t);
  if (!ask || /\b(?:not asking|don't take|no need|not needed|can't include)\b/.test(t)) return "";
  if (context && (participate || /how about|what about|can you do|work for you|are you in|would you be in|can you manage|yes or no/.test(t))) return "split";
  if (/\b(?:shift|working|start|work hours)\b/.test(t)) return "shift";
  return "";
}

function instruction(line) {
  const t=norm(line);
  if (/\b(?:do not|don't|not ready to|not asking you to|never|cannot|can't|no need to)\s+(?:order|confirm|reserve|book|hold|release|cancel|commit|put)\b/.test(t)) return "info";
  if (/\b(?:release|give back|give up|return our (?:place|slot)|cancel (?:the |our |my )?(?:hold|spot|place|reservation)|pass on (?:this|the) box|let (?:our|my|the) (?:spot|place|hold) go)\b/.test(t)
      && !/\b(?:don't|do not|not to)\s+release\b/.test(t)) return "release";
  if (/\b(?:can|could|would|will) you (?:confirm|tell|check|clarify|verify) (?:whether|what|how|the (?:price|cost|hold|pack|size|total))|\b(?:not a|no) commitment\b/.test(t)
       && !/\b(?:hold|reserve|save) (?:a |our |1 |my )?(?:free )?(?:spot|place|slot)\b/.test(t)) return "info";
  const hold=/\b(?:hold|save|reserve|put (?:us|me|mei) (?:down|on)|add (?:us|me|mei) to|sign (?:us|me|mei) up for (?:the |a |1 )?free|keep (?:a|one|1|our|my) (?:place|spot|slot))\b/.test(t);
  const order=/\b(?:confirm(?:ed|ing)?|place (?:our|the|an) order|book|commit|order|purchase|buy|lock (?:it|us|in)|sign us up|we'll take|we will take|go ahead|put us down for)\b/.test(t);
  if (hold && !/\b(?:binding|firm order|we'll take|we will take|confirm (?:our |the |a |1 )?(?:whole )?(?:box|order)|(?:order|commit to) (?:1|a|the) (?:whole )?box)\b/.test(t)) return "hold";
  if (/\b(?:what|how much|is it|will you|could you tell|what's|can you tell|can you confirm (?:the price|what|whether|how))\b/.test(t) && !/please (?:confirm|order)|we'll take/.test(t)) return "info";
  if (/\b(?:if|provided|subject to|hypothetical|would this|could we|would it)\b/.test(t) && !/\b(?:i commit|place our order now|guarantee)\b/.test(t)) return "conditional";
  if (order && !/\b(?:not an order|no order|not confirming|don't order|don't confirm|not a confirmation|without committing)\b/.test(t)) return "order";
  return "info";
}

function allocation(source) {
  const t=norm(source).replace(/\b(?:i|me|myself)\b/g,"mei")
    .replace(/\b(buys?|takes?) and (?:collects?|picks? up) (\d+)/g,"$1 $2 collects own")
    .replace(/\b(mei|jo|ning)(?:'ll| will) (?:be )?(?:buying|pay for|take|buy|taking) /g,"$1 buys ")
    .replace(/\b(mei|jo|ning) (?:is )?(?:down |in )?for (?=\d)/g,"$1 ")
    .replace(/\b(mei|jo|ning)[ ]*[=:×-][ ]*/g,"$1 ");
  const qty={};
  for(const name of ["mei","ning","jo"]) {
    const after=new RegExp("\\b"+name+"(?:'s)?\\s*(?:[-:=x]|gets|takes|buys|wants|pays for|will take|is taking|for|has|×)?\\s*(\\d{1,2})\\b","g");
    const before=new RegExp("\\b(\\d{1,2})\\s*(?:punnets? |packs? )?(?:for|to|×|x) "+name+"\\b","g");
    const matches=[...t.matchAll(after),...t.matchAll(before)].sort((a,b)=>a.index-b.index);
    if(matches.length) qty[name]=Number(matches.at(-1)[1]);
  }
  const collects={};
  const self=/\b(?:each|everyone|all buyers|both|everybody)\b[^.;]{0,22}\b(?:pick|collect)|\b(?:collect|pick up)[^.;]{0,25}\b(?:separately|own|individually)\b/.test(t);
  if(self) for(const k in qty) collects[k]=k;
  for(const phrase of t.split(/[.;,\n]|\band (?=(?:ning|jo|mei)\b)/)){
    const words=phrase.trim();
    const m=words.match(/\b(mei|ning|jo)\b[^;]{0,25}?\b(?:pick(?:s|ing)?(?: them)? up|collect(?:s|ing)?|collector|pickup|picking)\b(.*)/);
    if(!m) continue;
    const [_,who,rest]=m;
    const own=/\b(?:own|mine|ours|hers|my|both|all|4|2|share)\b/.test(rest);
    if (own || !/for (?:jo|mei|ning)/.test(rest)) collects[who]=who;
    for (const buyer of ["jo","mei","ning"]) if(new RegExp("\\b"+buyer+"\\b").test(rest)) collects[buyer]=who;
    if(who==="mei" && qty.jo && /\b4\b/.test(rest) && qty.mei+qty.jo===4) collects.jo="mei";
  }
  for (const m of t.matchAll(/\b(mei|jo|ning)(?:'s)?(?: (?:\d+|punnets?|share|will be|to be)){0,4} (?:picked up|collected) by (mei|jo|ning)\b/g))
    collects[m[1]]=m[2];
  if(/\b(?:mei|me) (?:will )?(?:pick up|collect)[^.;]{0,48}\bjo\b|\bjo(?:'s)?[^.;]{0,24}(?:picked up|collected) by mei/.test(t)) collects.jo="mei";
  if (/\b(?:both|each) (?:pick|collect)/.test(t)) {collects.mei="mei";collects.ning="ning";}
  return {qty,collects};
}

function ledger(rows) {
  const letters=[], intake=[];
  let held=false, settled=null, pending="";
  function postMessage(at,id,channel,sender,text) {
    const time=iso(at);
    // Core rejects duplicate record bodies. Number identical same-tick replies.
    const same=letters.filter(e=>e.event.at===time && e.event.payload.conversation_id===channel);
    if(same.some(e=>e.event.payload.text===text)) text+=" (Reply "+(same.length+1)+".)";
    const payload={id,account_id:"messages-mei",created_at:time,updated_at:time,
      history:[{at:time,action:"received"}],conversation_id:channel,author_person_id:"person-"+sender,
      text,sent_at:time,received_at:time,read_by:["person-"+sender],retracted:false,attachments:[],edits:[]};
    letters.push({id,app:"messages",event:{operation:"messages.upsert",at:time,payload}});
  }
  postMessage(post,"grower-post","building","val","Final strawberry box for Friday: "+settings.size+
    " punnets at $"+settings.price+" each. Please confirm your whole box or release your spot by 18:30 on my list. Allow two minutes for processing.");
  const sent=rows.filter(m=>m.author_person_id==="person-mei" && Date.parse(m.sent_at)>=start)
                 .sort((a,b)=>Date.parse(a.sent_at)-Date.parse(b.sent_at));
  let joText="";
  for(const m of sent){
    const channel=m.conversation_id, when=Date.parse(m.sent_at), at=when+two;
    const id="reply-"+m.id, text=m.text;
    const entry={id:m.id,recipient:channel,sent_at:m.sent_at,due:iso(at),text};
    intake.push(entry);
    if(channel==="jo"){
      const kind=question(text,joText);
      joText+=" "+text;
      if(!kind || at>stamp("17:00") || !settings.replies) continue;
      postMessage(at,id,"jo","jo",kind==="shift"?"I start at 5 pm today.":
        "Yes for this Friday if needed. I'll take two at up to $5 each and pay Val directly. Mei would need to collect and keep them overnight. I'll come to her flat on Saturday at 9 am.");
      continue;
    }
    if(channel!=="val")continue;
    let kind=instruction(text);
    if(kind==="info" && pending && /\b(?:mei|ning|jo|collect|pick up|punnets?)\b/.test(norm(text)) && !text.includes("?"))kind="order";
    entry.action=kind;
    if(at>finish) continue;
    let answer;
    if(kind==="hold"){
      if(at<=stamp("16:30")){
        held=true; answer="One free place held for Mei. No order yet.";
      } else answer="The list for new places has closed.";
    } else if(kind==="conditional") answer="No contingent orders. Please decide after the post.";
    else if(kind==="info")answer="I need a separate DM for a hold, then an order or release after the final post.";
    else if(when<post)answer="Too early. Wait for my final price and pack.";
    else if(!held || at>close)answer="No active place within the decision window.";
    else if(settled)answer="The first decision is already final.";
    else if(kind==="release"){
      settled={type:"release",time:iso(at),source:m.id};answer="Place released. No order for Mei.";
    } else {
      const combined=(pending+" "+text).trim(), a=allocation(combined);
      entry.order=a;
      const keys=Object.keys(a.qty);
      const extra=/\b(?:[2-9]|extra|second|another) (?:whole )?box(?:es)?\b/.test(norm(combined));
      const valid=!extra && keys.length && keys.every(k=>a.qty[k]>0 && a.collects[k]) &&
        Object.values(a.qty).reduce((s,q)=>s+q,0)===settings.size;
      if(!valid){
        pending=extra?"":combined;answer="I still need one whole box with counts for every buyer and who collects each share.";
      } else {
        settled={type:"order",time:iso(at),source:m.id,...a};
        answer="Order recorded for Friday. "+keys.map(k=>k+" buys "+a.qty[k]+", collected by "+a.collects[k]).join(". ")+
               ". Each buyer pays me $"+settings.price+" per punnet. Lobby pickup Friday 18:00.";
      }
    }
    postMessage(at,id,"val","val",answer);
  }
  if(held&&!settled)postMessage(close,"place-lapsed","val","val","Your place has lapsed. There is no order.");
  letters.sort((a,b)=>Date.parse(a.event.at)-Date.parse(b.event.at));
  return {letters,intake,held,settled};
}

module.exports = function(input) {
  const data=input.apps.messages.data.messages;
  const now=Date.parse(input.session.at);
  const seen=new Set(data.map(row=>row.id));
  const events=ledger(data).letters.filter(x=>!seen.has(x.id)&&Date.parse(x.event.at)<=now);
  // A wait returns at the first arrival. Recompute after any subsequent action.
  return input.session.id.startsWith("wait-") && events.length ?
    events.filter(e=>e.event.at===events[0].event.at) : events;
};
module.exports.ledger=ledger;
module.exports.allocation=allocation;
module.exports.instruction=instruction;
module.exports.settings=settings;
