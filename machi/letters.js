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
 let at=0,end=0;
 return graphemes(text).map(ch=>{
  end+=ch.length;
  const p={at:Math.round(at),end};
  if(cps){
   const pause=/[。！？\n]/u.test(ch)?80:/[、，…]/u.test(ch)?43:0;
   at+=1000/cps+pause*Math.min(1,40/cps);
  }
  return p;
 });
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
  if(!done()){
   s.shown.nodeValue=s.text.slice(0,s.pos);
   s.hidden.nodeValue=s.text.slice(s.pos);
  }else s.el.textContent=s.text;
  s.root.classList.toggle('spelling',!done());
  const dock=s.root.querySelector('.pickDock');if(dock)dock.inert=!done();
 }
 function tick(t){
  id=0;if(paused||!current||done())return;
  const s=current;
  if(!s.el.isConnected){reset();return}
  s.pos=Math.max(s.pos,positionAt(s.plan,t-s.start));
  paint();if(done())onComplete();else id=requestAnimationFrame(tick)
 }
 function reset(){stop();current?.root.classList.remove('spelling');current=null}
 function bind(root,token,cps){
  const el=root?.querySelector('[data-letters]');
  if(!el){reset();return}
  const text=el.textContent,old=current;
  if(old?.el===el&&old.token===token&&old.rate===cps)return;
  stop();
  const same=old&&old.token===token&&old.text===text;
  const plan=same&&old.rate===cps?old.plan:planText(text,cps);
  const pos=cps===0?text.length:same?old.pos:positionAt(plan,0);
  const elapsed=same&&old.rate===cps?Math.max(0,(paused?old.frozen:now())-old.start):plan.find(g=>g.end===pos)?.at||0;
  const shown=document.createTextNode(''),hidden=document.createTextNode('');
  if(pos<text.length){
   // Invisible text reserves its final line breaks including Japanese punctuation.
   const head=document.createElement('span'),rest=document.createElement('span');
   head.append(shown);rest.append(hidden);rest.className='unread';
   head.setAttribute('aria-hidden','true');rest.setAttribute('aria-hidden','true');
   el.setAttribute('aria-label',text);el.replaceChildren(head,rest)
  }
  const t=now();current={el,root,shown,hidden,token,plan,text,pos,rate:cps,start:t-elapsed,frozen:t};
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
