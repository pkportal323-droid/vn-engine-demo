// One cursor per page. Rendering a toolbar, finishing a stream or closing a
// sheet may replace the text node; none of those actions should replay a line.
const segmenter=typeof Intl!=='undefined'&&Intl.Segmenter?new Intl.Segmenter('ja',{granularity:'grapheme'}):null;
export function graphemes(text){
 if(segmenter)return Array.from(segmenter.segment(text),x=>x.segment);
 const groups=[];
 for(const ch of text){
  if(groups.length&&(/[\p{Mark}\u200d\ufe0f\u{1f3fb}-\u{1f3ff}]/u.test(ch)||groups.at(-1).endsWith('\u200d')))groups[groups.length-1]+=ch;
  else groups.push(ch);
 }
 return groups;
}
export function paceFrom(value,reduced=false){
 if(reduced||value===0)return 0;
 return Number.isInteger(value)&&value>=10&&value<=100?value:40;
}
export function planText(text,cps){
 const chars=graphemes(text);
 let at=0,end=0,hold=0;
 return chars.map((ch,i)=>{
  end+=ch.length;
  const p={at:Math.round(at),end};
  if(cps){
   hold=Math.max(hold,/[。！？!?\n]/u.test(ch)?80:/[、，…‥]/u.test(ch)?43:0);
   at+=1000/cps;
   if(hold&&!/^[。！？!?、，…‥」』）】”]/u.test(chars[i+1]||'')){
    at+=hold*Math.min(1,40/cps);hold=0
   }
  }
  return p
 })
}
// Only the two scripted profile drafts use this timing function. A phone
// gesture is slower than the prose describing it, particularly when the
// field empties. Retain every original grapheme and punctuation interval.
function planGestures(part,text,gesture){
 let last='',lastAt=0,delay=0,prose=0,moving=false;
 for(const glyph of part){
  const prefix=text.slice(0,glyph.end),next=gesture(prefix);
  if(next!==last){
   const gap=!last?510:next.length>last.length?215:182;
   delay+=Math.max(0,lastAt+gap-glyph.at-delay);
   lastAt=glyph.at+delay;last=next;glyph.gesture=true;moving=true;
   glyph.prose=prose
  }else{
   // Only the phone moves as a word appears or disappears. The narration
   // catches up in a single phrase, not a second, competing keyboard.
   if(moving)delay+=Math.max(0,lastAt+(last?420:285)-glyph.at-delay);
   moving=false;
   if(prefix.endsWith('「'))glyph.prose=prose;else prose=glyph.end
  }
  glyph.at+=delay
 }
 const end=part.at(-1);
 if(end)end.at=Math.max(end.at,lastAt+530)
}
// Each surface gets its own punctuation and a legible beat. Keep the
// same pausable clock and one tap to reveal all surfaces on this page.
function planPage(nodes,cps,gesture){
 let start=0,offset=0;
 return nodes.flatMap(node=>{
  const part=planText(node.textContent,Math.min(cps,Number(node.dataset.maxCps)||cps));
  if(cps&&gesture)planGestures(part,node.textContent,gesture);
  for(const glyph of part){glyph.at+=start;glyph.end+=offset}
  if(part.length){
   const rest=cps?Number(node.dataset.rest)||0:0;
   if(rest)part.at(-1).rest=true;
   start=part.at(-1).at+rest;
   offset=part.at(-1).end
  }
  return part
 })
}
export function positionAt(plan,t){
 let l=0,r=plan.length;
 while(l<r){const m=(l+r)>>>1;if(plan[m].at<=t)l=m+1;else r=m}
 return l===0?0:plan[l-1].end;
}
export function createWriter(onComplete){
 let id=0,current=null,paused=false;
 const now=()=>performance.now();
 function stop(){cancelAnimationFrame(id);id=0}
 function done(){return !current||current.pos>=current.text.length}
 function paint(full=false){
  if(!current)return;
  const s=current;
  if(s.last===s.pos&&!full)return;
  s.last=s.pos;
  // One tap completes every surface on this page (e.g. profile, then dialogue).
  // The untouched tail still reserves the same line breaks and window height.
  const visible=s.prose?.get(s.pos)??s.pos;
  for(const part of s.parts){
   const n=Math.max(0,Math.min(part.value.length,visible-part.offset));
   if(n===part.last)continue;
   part.last=n;
   if(n===part.value.length){
    part.node.textContent=part.value;part.node.classList.remove('inking')
   }else{
    part.shown.nodeValue=part.value.slice(0,n);
    part.hidden.nodeValue=part.value.slice(n);
    part.node.classList.toggle('inking',n>0)
   }
  }
  if(s.grouped)s.el.classList.toggle('inking',s.pos>0&&!done());
  s.sync?.(s.text.slice(0,s.pos));
  s.root.classList.toggle('spelling',!done());
  const dock=s.root.querySelector('.pickDock');
  if(dock){
   dock.inert=!done();
   // A focusable surface also receives real taps on mobile WebKit. At the
   // decision point it becomes plain text, leaving focus to the choices.
   if(done()){
    const surface=s.el.closest('.storyText');surface?.removeAttribute('role');surface?.removeAttribute('tabindex')
   }
  }
 }
 // A short window may hold only the first few lines. Once the next
 // glyph would be typing out of sight, finish the unseen tail and show
 // the normal reading cue. The reader still scrolls or taps to see it;
 // don't pull the paragraph away or advance to a new one.
 function outsidePaper(s){
  const paper=s.paper,head=s.parts[0].shown;
  if(!paper||!head?.length||!paper.clientHeight||paper.scrollHeight<=paper.clientHeight+5)return false;
  const range=s.lastLine??=document.createRange();
  range.selectNodeContents(head);
  const lines=range.getClientRects(),last=lines[lines.length-1],box=paper.getBoundingClientRect();
  return last?.height>0&&(last.top>=box.bottom||last.bottom<=box.top)
 }
 function tick(t){
  id=0;if(paused||!current||done())return;
  const s=current;
  if(!s.el.isConnected){reset();return}
  // The callback that writes a final glyph may stall before the browser
  // can paint it. Start a two-surface pause on the next available frame,
  // not in the callback that only scheduled the first surface to paint.
  if(s.landed!=null){s.start=now()-s.landed;s.landed=null}
  // A busy paint on a phone isn't an instruction to skip the line.
  // Let ordinary frames follow the selected rate exactly. If one was
  // missing for a while, advance by a short beat, not the whole gap.
  const gap=t-s.start-s.presented;
  if(!s.steady&&gap>140)s.start+=gap-Math.max(75,1000/s.rate);
  s.presented=t-s.start;
  let pos=positionAt(s.plan,s.presented);
  if(pos>s.pos&&outsidePaper(s)){reveal();return}
  // A dropped frame can span the end of the phone and the start of the
  // reply. Count the pause from the actual paint of that last character.
  const stopAt=s.rests.find(g=>g.end>s.pos&&g.end<=pos);
  if(stopAt){pos=stopAt.end;s.landed=stopAt.at}
  if(s.steady&&pos>s.pos){
   // The on-screen phone is an action to watch, not just prose to catch up.
   // Defer later keystrokes after a dropped frame instead of jumping over them.
   const glyph=s.plan.find(g=>g.end>s.pos);
   if(glyph&&(pos>glyph.end||glyph.gesture)){pos=glyph.end;s.start=now()-glyph.at}
  }
  s.pos=Math.max(s.pos,pos);
  paint();if(done())onComplete();else id=requestAnimationFrame(tick)
 }
 function reset(){stop();current?.root.classList.remove('spelling');current=null}
 function bind(root,token,cps,sync,gesture=null){
  const nodes=Array.from(root?.querySelectorAll('[data-letters]')||[]),el=nodes[0];
  if(!el){reset();return}
  const text=nodes.map(node=>node.textContent).join(''),old=current;
  if(old?.el===el&&old.token===token&&old.rate===cps)return;
  stop();
  const same=old&&old.token===token&&old.text===text;
  const plan=same&&old.rate===cps?old.plan:planPage(nodes,cps,gesture);
  const pos=cps===0?text.length:same?old.pos:positionAt(plan,0);
  const elapsed=same&&old.rate===cps?Math.max(0,(paused?old.frozen:now())-old.start):plan.find(g=>g.end===pos)?.at||0;
  let offset=0;
  // Authored opening phrases share one unmodified clock and advance
  // together. Split the ink, not the plan: even a split before a pause
  // must keep the punctuation delay and the original cursor positions.
  const grouped=nodes.length===1&&el.dataset.beats!==undefined;
  // The two-surface introduction has a plain profile first, then an
  // exchange. Flatten only its painted runs; both surfaces keep their rest.
  const parts=nodes.flatMap(node=>node.dataset.beats!==undefined?Array.from(node.children):[node]).map(node=>{
   const value=node.textContent;
   const part={node,value,offset};offset+=value.length;
   if(pos<offset){
    const head=document.createElement('span'),rest=document.createElement('span');
    part.shown=document.createTextNode('');part.hidden=document.createTextNode('');
    head.append(part.shown);rest.append(part.hidden);rest.className='unread';
    head.setAttribute('aria-hidden','true');rest.setAttribute('aria-hidden','true');
    node.setAttribute('aria-label',value);node.replaceChildren(head,rest)
   }
   return part
  });
  const rests=nodes.length>1?plan.filter(g=>g.rest):[];
  const prose=gesture?new Map(plan.filter(g=>g.prose!==undefined).map(g=>[g.end,g.prose])):null;
  const landed=same&&old.rate===cps?old.landed:null;
  const paper=nodes.length===1?el.closest('.storyText'):null;
  // A streamed turn may finish between two paints. A rebuilt copy of the
  // same sentence still owes the reader the frames they did not see.
  const presented=old?.plan===plan?old.presented:elapsed,t=now();
  current={el,root,parts,paper,grouped,sync,steady:!!gesture,token,plan,rests,landed,prose,text,pos,rate:cps,start:t-elapsed,presented,frozen:t};
  paint(true);if(!paused&&!done())id=requestAnimationFrame(tick)
 }
 function pause(value){
  if(paused===value)return;
  paused=value;if(!current||done())return;
  if(paused){current.frozen=now();stop()}
  else{current.start+=now()-current.frozen;id=requestAnimationFrame(tick)}
 }
 function reveal(){
  if(done()||paused)return false;
  stop();current.pos=current.text.length;paint();onComplete();return true
 }
 return {bind,pause,reveal,reset,done};
}
