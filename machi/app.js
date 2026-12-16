import {frame,trialLine,erasedDrafts,prepareOpening,setOpeningArt,retireOpening} from './opening.js?v=220';
import {createWriter,paceFrom} from './letters.js?v=220';
import {defaultActions,savedVisual} from './scene.js?v=48';
import {paint,leave,prepare,prepareNextFace,showPassage,resumeMovie,pauseMovies,stageBusy,syncShotVisibility} from './stage.js?v=190';
import {byId,tags,newStory,addLog,begin,enterEncounter,advanceDay,bookTurn,demoTurn,makePayload,SceneReader,draftLike,rewind,syncTurn,upgradeLog,cast} from './story.js?v=48';
import {defaults,labelFor,allowedModel,pacificDay,fetchModels,generate} from './gemini.js?v=23';
import {esc,icon,btn,cta,line,storyLog,title,narrative,hub,profile,promise,play,refreshTags,recoverGoCard,newCardVisit} from './ui.js?v=220';

const $=sel=>document.querySelector(sel);
const stage=$('#stage'),sheets=$('#sheets'),note=$('#toast');
stage.addEventListener('error',({target})=>{
 if(target.matches?.('.title .dawn,.portrait .background,.myPortrait .selfArt'))target.hidden=true
 else if(target.matches?.('.portrait .actor')){
  if(target.closest('.portrait.go'))recoverGoCard(target);else target.hidden=true
 }
},true);

const prefix='machi.v3.',memory=new Map();
let clock,toastTimer,modal='',sheetOpener=null,busy=null,auto=false,s=null,apiKey='',known=defaults.slice();
let settingPicks=[],settingFirst='',settingOrigin='',modeOrigin='',connectTarget='',keySettings=null,privacySettings=null,command=null;
const browsing=new Map();
let lastAction='',activeMode='demo',slotTarget='',onlineSlot=null;
const v={tab:'match',filter:'all',localTags:[],detail:null,writing:false,draft:'',model:defaults[0],online:false};
const guard=t=>typeof t==='string'&&(/(?:AIza[\w-]{29,}|AQ\.[a-z0-9_.-]{28,})/i.test(t)||(apiKey&&t.includes(apiKey)));
const cleanIds=list=>Array.isArray(list)?[...new Set(list.filter(allowedModel))]:[];
function toast(text){
 clearTimeout(toastTimer);note.textContent=text;note.classList.add('show');
 toastTimer=setTimeout(()=>note.classList.remove('show'),2500);
}
function read(k,otherwise=null){
 try{return JSON.parse(memory.get(k)||(!development&&localStorage.getItem(prefix+k))||'null')??otherwise}catch{return otherwise}
}
function put(k,o){
 const txt=JSON.stringify(o);if(guard(txt)){toast('秘密情報を含むため保存できません。');return false}
 if(development){memory.set(k,txt);return true}
 try{localStorage.setItem(prefix+k,txt);memory.delete(k);return true}
 catch{memory.set(k,txt);toast('端末に保存できません。タブを閉じるまで有効です。');return false}
}
// No import, trace, special persistence or editor in a normal launch.
const development=new URLSearchParams(location.search).get('debug')==='1';
const tabOnly=k=>!development&&memory.has(k);
const autoWarning=()=>tabOnly('auto')?'最新の進行はこのタブの間だけです。':'';
const lab=development?(await import('./debug.js?v=54')).createDebug({
 show,toast,getSettings:()=>({first:pref,selected:picks.slice(),model:v.model}),sensitiveValue:guard
}):null;
const devLink=()=>lab?line('dev:open','開発モード','tune','本文確認・プロンプト・設定コピー'):'';
const initial=read('prefs',{});
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const writer=createWriter(refresh);
const arrivalBusy=()=>!!stage.querySelector('.darkArrival.transitioning');
let sceneTurn=null;
const sceneSettling=()=>!!sceneTurn?.panel.isConnected;
const sceneAnimating=()=>stageBusy()||arrivalBusy();
const changingScene=()=>sceneAnimating()||sceneSettling();
// Skip hidden intervals; the caller can decide when its moment is visible.
// Return from a pause on a fresh frame, not on a stale clock interval.
function visibleBeat(ms,stillHere,canSee=()=>true,draw=null,refreshPicture=null){
 return new Promise(resolve=>{
  let previous=0,elapsed=0,wasVisible=false;
  const tick=now=>{
   if(!stillHere()){resolve(false);return}
   const visible=!document.hidden&&canSee();
   // A history sheet may cover the trip while the next scene is prepared.
   // Don't stretch that background action to hold back the editor. Text
   // still waits behind the sheet, and a hidden tab never spends its beat.
   const limit=modal?220:draw?38:85;
   if(previous&&wasVisible&&visible)elapsed+=Math.min(limit,now-previous);
   // A placeholder is not time spent looking at the illustration. If it
   // becomes available before the first word, give it its own quiet beat.
   if(visible&&refreshPicture?.())elapsed=0;
   if(visible&&draw)draw(Math.min(1,elapsed/ms));
   previous=now;wasVisible=visible;
   // A same-speaker replacement has a zero-ms beat. Even then, wait
   // for a visible frame or the first glyph can appear underneath a cover.
   if(visible&&elapsed>=ms)resolve(true);else requestAnimationFrame(tick)
  };
  requestAnimationFrame(tick)
 })
}
// Reach black on an actual visible frame. A return from the lock screen
// or a dropped paint must not substitute a hard cut for the evening fade.
async function finishDissolve(layer,current,show){
 layer.style.animation='none';
 const ready=await visibleBeat(255,current,()=>true,n=>{
  const t=n*n*(3-2*n);
  layer.style.opacity=String(show?t:1-t)
 });
 return ready&&visibleBeat(42,current)
}
function clearSceneTurn(){
 sceneTurn?.panel.classList.remove('sceneBeat','awaitPhone');sceneTurn=null
}
function followPicture(panel,ready,ms,notify=false,beforeRead=null,refreshPicture=null){
 clearSceneTurn();const beat=sceneTurn={panel};panel.classList.add('sceneBeat');
 writer.pause(true);
 const current=()=>sceneTurn===beat&&panel.isConnected;
 let settled=Promise.resolve(ready).catch(()=>{});
 if(notify){
  // The morning notification belongs to the phone in the new picture,
  // not to the outgoing room. A menu redraw must not ring a second time.
  panel.classList.add('awaitPhone');
  settled=settled.then(async()=>{
   if(!await visibleBeat(55,current,()=>!modal))return;
   panel.classList.remove('awaitPhone');
   const card=panel.querySelector('.notice');
   if(card&&!reducedMotion.matches)await card.animate(
    [{opacity:0,transform:'translateY(-9px)'},{opacity:1,transform:'none'}],
    {duration:260,easing:'ease-out'}).finished.catch(()=>{})
  })
 }
 settled.then(()=>visibleBeat(ms,current,()=>!modal,null,refreshPicture)).then(ok=>{
  if(ok&&current()){beforeRead?.();clearSceneTurn();refresh()}
 })
}
let pace=paceFrom(initial.pace,initial.pace===undefined&&reducedMotion.matches);
let picks=cleanIds(initial.picks);if(!picks.length)picks=defaults.slice();
let pref=picks.includes(initial.first)?initial.first:picks[0];
known=[...new Set([...known,...picks])];v.model=pref;
const daily=()=>{const old=read('counts',{}),today=pacificDay();return old.day===today&&old.sent?old:{day:today,sent:{}}};
function snapshot(){
 return {s,mode:activeMode,model:v.model,when:Date.now()};
}
function getSave(k='auto'){
 const item=read(k),d=item?.s;if(!d||d.v!==3||!Number.isInteger(d.day)||!['intro','morning','hub','promise','play'].includes(d.phase))return null;
 if(!Array.isArray(d.log)||!Array.isArray(d.tags)||!Array.isArray(d.likes)||!Array.isArray(d.candidates)||!d.candidates.every(id=>Object.hasOwn(byId,id))||!d.met||!Object.keys(d.met).every(id=>Object.hasOwn(byId,id)))return null;
 if(['play','promise'].includes(d.phase)){
  const sc=d.scene;
  if(!Object.hasOwn(byId,sc?.id)||!sc?.pages?.[sc.cursor]||!Array.isArray(sc.actions)||!Array.isArray(sc.turns))return null;
  if(!sc.pages.every(p=>p&&typeof p.text==='string'&&typeof p.site==='string'&&typeof p.cg==='string'&&typeof p.focus==='string'))return null;
 }
 if(guard(JSON.stringify(d)))return null;
 return item;
}
function save(){if(s)return put('auto',snapshot())}
function resetView(){
 press=null;editingAgain=null;draftCursor=null;draftChoiceScroll=0;clearSceneTurn();writer.reset();
 auto=false;v.tab='match';v.detail=null;v.filter='all';v.localTags=s?.tags.slice()||[];
 v.hidden=false;v.pending=false;v.draft='';v.writing=false;browsing.clear();lastAction='';
}
function refresh(){
 clearTimeout(clock);
 const paused=!!(busy||modal||document.hidden||v.hidden||arrivalBusy()||sceneSettling());
 writer.pause(paused);
 if(paused||!writer.done())return;
 if(s?.phase==='play'){stage.querySelector('.typingPad')?.remove();readingCue();choiceRail()}
 if(s?.phase==='promise')clock=setTimeout(arrive,pace?2450:3300);
 if(auto&&['intro','morning'].includes(s?.phase))clock=setTimeout(next,2150+Math.min(frame(s).copy.length*25,1600));
}
let renderedReading=null;
// One morning's portraits, from the notification to the app. Keep the
// image element, not just its URL: a reload of a decoded portrait may
// fail on a train. A failed portrait remains eligible for the next retry.
// The fixed roster bounds this to six contacts, one backdrop and the hero.
const contacts=new Map(),contactImage='.portrait img[src],.myPortrait .selfArt[src]';
const canShow=img=>!img.hidden&&(!img.complete||img.naturalWidth>0);
function holdFaces(root){
 for(const img of root.querySelectorAll(contactImage)){
  if(!canShow(img))continue;
  img.remove();contacts.set(img.getAttribute('src'),img)
 }
}
function renderContacts(root,view){
 const old=root.querySelector('.app,.notice');
 if(old)holdFaces(old);
 if(!contacts.size){root.innerHTML=view;return}
 const fresh=document.createElement('template'),moves=[];
 fresh.innerHTML=view;
 for(const target of fresh.content.querySelectorAll(contactImage)){
  const src=target.getAttribute('src'),picture=contacts.get(src);
  if(!picture||picture.className!==target.className)continue;
  contacts.delete(src);
  if(!canShow(picture))continue;
  target.removeAttribute('src');moves.push([target,picture])
 }
 root.replaceChildren(fresh.content);
 for(const [target,picture] of moves)target.replaceWith(picture)
}
function render({alreadyRead=false}={}){
 rememberCursor();
 const keepArtKey=v.hidden&&document.activeElement?.matches('.encounterView .restoreUI:focus-visible');
 v.dev=!!lab;v.online=!!apiKey&&activeMode==='gemini';v.needsKey=!apiKey&&activeMode==='gemini';
 v.echo=flow&&!flow.accepted&&flow.source===s?lastAction:'';
 const opening=s?.phase==='intro'||s?.phase==='morning';
 const arriving=s?.phase==='hub'&&!!stage.querySelector('.openingView');
 const outgoing=stage.firstElementChild;
 if(!['hub','morning'].includes(s?.phase)){contacts.clear();newCardVisit()}
 else if(arriving)holdFaces(outgoing);
 if(s&&outgoing?.matches('.title')||!opening&&outgoing?.matches('.openingView'))retireOpening(outgoing);
 const departing=s?.phase==='promise'&&!reducedMotion.matches&&stage.firstElementChild?.matches('.app')?stage.firstElementChild:null;
 const view=!s?title(getSave()?.s,tabOnly('auto')):s.phase==='hub'?(v.detail?profile(s,v.detail):hub(s,v)):s.phase==='promise'?promise(s):s.phase==='play'?play(s,v):narrative(s,auto,!pace,v.hidden);
 if(s?.phase==='play'){
  const page=s.scene.pages[s.scene.cursor],echo=!!v.echo;
  const sameReading=renderedReading?.scene===s.scene&&renderedReading.page===page&&!renderedReading.echo&&!echo;
  const oldOffset=sameReading?readingOffset():0;
  renderedReading={scene:s.scene,page,echo,offset:oldOffset};
  const picture=paint(stage,s,v,view);
  if(picture){
   const reduce=reducedMotion.matches,beat=picture.faceOnly?0:picture.reframeOnly?(reduce?185:245):(reduce?385:660);
   followPicture(stage.firstElementChild,picture.settled,beat,false,picture.beforeRead,picture.refreshPicture)
  }
  if(v.writing)restoreCursor();
  writer.bind(stage.firstElementChild,page,alreadyRead?0:pace);
  // Keep the picture tappable while the last line types, just as on
  // earlier pages. This pad finishes the line only. It disappears in
  // refresh before the choices handle a fresh tap, with no delay.
  if(!writer.done()&&!stage.querySelector('.typingPad'))stage.querySelector('.storyWindow.hasPick')?.insertAdjacentHTML(
   'beforebegin',btn('next','','touchNext typingPad','tabindex="-1" aria-label="この文を最後まで表示"')
  );
  // Bind the real text first: WebKit may clamp the offset while the new
  // reading surface is only partly rendered.
  restoreReadingScroll(oldOffset);
  if(keepArtKey)stage.querySelector('.sceneUI .restoreUI')?.focus({preventScroll:true});
  refresh();return;
 }
 renderedReading=null;leave();
 if(opening){
  if(!stage.querySelector('.openingView'))stage.innerHTML='<div class="novel full openingView"><div class="openingArt full"></div><div class="openingUI full"></div></div>';
  const panel=stage.firstElementChild;
  panel.classList.toggle('noUI',!!v.hidden);
  const f=frame(s),art=panel.querySelector('.openingArt'),page=s.phase+'-'+s.day+'-'+s.step;
  const notice=f.notify&&art.dataset.requested!=='buzz';
  // The same artwork can cut to a different framing. Let that picture land
  // before the prose too, without a pause on an unchanged camera.
  const reframe=art.dataset.shot!==f.shot&&art.querySelector('.onAir')?.dataset.art===f.art;
  const beat={},picture=setOpeningArt(art,f,page,beat);
  if(picture||notice||reframe){
   // The same still can be moving long after a new crop is requested.
   // Start the reading beat at the actual end of that camera move. No
   // transform exists for reduced motion or an unchanged framing.
   const camera=reframe?art.querySelector('.onAir').getAnimations().filter(a=>a.transitionProperty==='transform'):[];
   const settled=camera.length?Promise.allSettled(camera.map(a=>a.finished)):picture;
   const ms=picture||notice?(reducedMotion.matches?345:590):(reducedMotion.matches?190:265);
   followPicture(panel,settled,ms,notice,null,()=>beat.poll?.())
  }
  const openingUI=panel.querySelector('.openingUI');
  if(f.notify)renderContacts(openingUI,view);
  else{
   if(openingUI.querySelector('.notice'))holdFaces(openingUI);
   openingUI.innerHTML=view
  }
  const card=panel.querySelector('[data-trial]');
  // Keep the short phone gestures legible, while letting the narration
  // between them flow. Both remain on one pausable, skippable timeline.
  writer.bind(panel,page,card&&pace?Math.min(17,pace):pace,card?visible=>{
   if(visible===f.copy){card.className='draftRest';card.innerHTML=erasedDrafts}
   else{card.className='';card.textContent=trialLine(visible)}
  }:null,card?trialLine:null);
 }else{
  writer.reset();
  if(departing){
   // The profile itself, not a flash of gray, fades above the black scene.
   departing.inert=true;departing.setAttribute('aria-hidden','true');
   departing.classList.add('departingProfile');
   stage.insertAdjacentHTML('afterbegin',view);
   const arrival=stage.firstElementChild;
   arrival.classList.add('fromProfile');
   const dissolve=departing.getAnimations?.().find(a=>a.animationName==='profileToDark');
   const ink=arrival.querySelector('.arrivalWords').getAnimations?.().find(a=>a.animationName==='arrivalInDark');
   const discard=()=>departing.remove();
   if(dissolve)dissolve.finished.then(discard,discard);else discard();
   const moving=[dissolve,ink].filter(Boolean);
   if(moving.length){
    arrival.classList.add('transitioning');
    Promise.allSettled(moving.map(a=>a.finished)).then(()=>{
     arrival.classList.remove('transitioning');if(arrival.isConnected)refresh()
    })
   }
  }else if(s?.phase==='hub')renderContacts(stage,view);
  else stage.innerHTML=view;
  if(arriving)stage.firstElementChild.classList.add('arriving');
  if(s?.phase==='promise')writer.bind(stage.firstElementChild,s.scene,pace);
 }
 if(v.pending)stage.insertAdjacentHTML('beforeend',btn('stop','生成を中止','inlineWait branchStop'));
 if(lab){
  const badge=btn('dev:open','DEV','devBadge','aria-label="開発モード"');
  if(!s)stage.querySelector('.title').insertAdjacentHTML('beforeend',badge);
  else if(s.phase==='hub'&&!v.detail){
   const anchor=stage.querySelector('.day');
   anchor.outerHTML=btn('dev:open','DEV','day devDay','aria-label="開発モード"');
  }else if(stage.querySelector('.chapter')){
   stage.querySelector('.chapter').outerHTML=badge;
  }
 }
 refresh();
}
function renderPreferences(){
 // Preferences can be reached from either the app or a live decision.
 const list=()=>stage.querySelector('.hubBody,.choiceList');
 const offset=list()?.scrollTop;
 render();
 if(offset)list()?.scrollTo(0,offset)
}
function changed(){save();render()}
const focusView=()=>[s,s?.phase,s?.day,s?.scene?.pages?.[s.scene.cursor]??s?.step,v.tab,v.detail];
// The trip itself already finishes under a menu. Editing an old turn
// must also let a finite input lock finish, without advancing the text.
function syncCovers(){
 syncShotVisibility(stage,modal==='fork'||arrivalBusy());
 // The next complete line may have arrived while history or another
 // tab covered this one. Retry only after the last cover has gone;
 // dismiss can open another sheet in the very same dispatch.
 if(!modal&&!document.hidden&&s?.phase==='play')queueMicrotask(()=>{
  if(!modal&&s?.phase==='play')prepareNextFace(s.scene)
 })
}
function show(name,heading,body,glyph='',style='',goBack='close',actions=''){
 const trigger=document.activeElement;
 if(!modal&&!sheetOpener&&stage.contains(trigger)&&trigger?.matches('button[data-a],[role="button"][tabindex]')){
  sheetOpener={trigger,view:focusView()}
 }
 if(busy&&modal!==name){busy.abort();busy=null}
 clearTimeout(clock);writer.pause(true);stage.inert=true;modal=name;
 syncCovers();pauseMovies();
 const pane=`<div class="sheetBody scroll">${body}</div>`;
 const content=actions?`<div class="startFlow">${pane}<footer class="startActions">${actions}</footer></div>`:pane;
 sheets.innerHTML=`<div class="veil"><section role="dialog" tabindex="-1" aria-modal="true" aria-label="${esc(heading)}" class="sheet ${style}"><header>${glyph?`<i>${icon(glyph,23)}</i>`:''}<h3>${esc(heading)}</h3>${goBack?btn(goBack,icon('close'),'muted round','aria-label="閉じる"'):''}</header>${content}</section></div>`;
 // The scrim itself is clickable, not just a delegated ancestor on touch WebKit.
 const backdrop=sheets.firstElementChild;
 backdrop.firstElementChild.focus({preventScroll:true});
 backdrop.onclick=e=>{
  if(e.target!==backdrop||!modal)return;
  e.stopPropagation();
  const started=press;press=null;
  if(e.detail===0||!started||started.backdrop&&!started.moved&&!started.cancelled)cancel()
 };
}
function dismiss(){
 if(busy){busy.abort();busy=null}
 modal='';sheets.innerHTML='';stage.inert=false;command=null;drawnHistory=null;
 syncCovers();refresh();
 queueMicrotask(()=>{if(!modal)resumeMovie()});
 const opener=sheetOpener;
 if(opener)queueMicrotask(()=>{
  // A child sheet may close directly into its parent in the same dispatch.
  if(modal||sheetOpener!==opener)return;
  sheetOpener=null;
  if(stage.contains(document.activeElement))return; // The composer may have intentionally regained focus.
  let target=opener.trigger;
  if(!target.isConnected){
   const action=target.dataset.a,nextView=focusView();
   if(!action||!opener.view.every((item,i)=>item===nextView[i]))return;
   target=[...stage.querySelectorAll('button[data-a]')].find(button=>button.dataset.a===action)
  }
  if(target?.getClientRects().length&&!target.disabled)target.focus({preventScroll:true})
 });
}
function cancel(){
 if(modal==='data'){
  const back=privacySettings;privacySettings=null;
  settings(back?.origin,back?.draft);return
 }
 if(modal==='askData'){command=null;data();return}
 if(modal==='askSlot'){command=null;slots(slotTarget==='load');return}
 if(modal==='fork'){history();return}
 if(modal==='key'&&editingAgain){dismiss();returnToEditor();return}
 if(modal==='key'&&keySettings){dismiss();returnSettings();return}
 const back=modal==='settings'?settingOrigin:modal==='key'?modeOrigin:'';
 if(modal==='key'&&connectTarget==='restore')onlineSlot=null;
 dismiss();
 if(back==='load')slots(true);
 else if(back==='models'&&s?.phase==='play')models();
 else if(back==='menu')menu();
 else if(back==='log')history(false,settingsLogReturn);
}
function ask(heading,text,label,callback,glyph='moon',name='ask'){
 show(name,heading,`<p class="blurb">${esc(text)}</p>${cta('accept',label)}${btn('close','戻る','cancel')}`,glyph);
 command=callback;
}
function start(){
 dismiss();s=newStory();resetView();v.model=pref;
 prepareOpening();logPage();changed();
}
function restore(item,origin=''){
 if(item.mode==='gemini'&&!apiKey){onlineSlot=item;keyPanel('restore',origin);return}
 if(item.mode==='demo'&&apiKey){lab?.clear();activeMode='demo';apiKey=''}
 dismiss();s=item.s;upgradeLog(s);resetView();v.model=picks.includes(item.model)?item.model:pref;
 if(s.phase==='promise')prepare(s.scene.id);
 activeMode=item.mode==='gemini'&&apiKey?'gemini':'demo';changed();
}
function home(){
 dismiss();save();s=null;resetView();render();
}
function logPage(){
 if(s.phase==='play'){const p=s.scene.pages[s.scene.cursor];addLog(s,p.speaker||'地の文',p.text,{voice:p.kind,continued:p.continued,more:p.more})}
 else if(s.phase==='morning'||s.phase==='intro'){
  const f=frame(s);
  if(f.bio)addLog(s,'ひとこと',f.bio);
  addLog(s,f.who||(s.phase==='intro'?'序章':'朝'),f.copy)
 }
}
function stepStory(){
 if(s.phase==='play'){
  if(s.scene.cursor===s.scene.pages.length-1)return;
  s.scene.cursor++;
 }else if(s.phase==='intro'||s.phase==='morning'){
  if(!frame(s).last)s.step++;
  else{s.phase=s.phase==='intro'?'morning':'hub';s.step=0;if(s.phase==='hub'){resetView();return}}
 }else return;
 logPage();
}
function next(keyboard=false){if(changingScene())return;if(v.hidden){dispatch('restoreUI',keyboard);return}if(writer.reveal()||readRest())return;if(flow&&(!flow.accepted||s.scene.cursor===s.scene.pages.length-1)){flow.advance=flow.accepted;return}stepStory();changed()}
function arrive(){
 const panel=stage.querySelector('.darkArrival'),story=s;
 if(!panel||story?.phase!=='promise'||arrivalBusy())return;
 clearTimeout(clock);writer.pause(true);panel.classList.add('transitioning','inTransit');
 panel.setAttribute('aria-label','時間が経ち、会う場面へ移ります');
 panel.insertAdjacentHTML('beforeend','<span class="travelTime" aria-hidden="true"><span>それから</span></span>');
 const film=panel.querySelector('.travelTime'),moving=!reducedMotion.matches;
 showPassage(film,story.scene.id);
 const current=()=>s===story&&panel.isConnected;
 // A restored CSS animation and the first resumed RAF can be a few
 // frames apart. Do not begin the dissolve while the scenery is still
 // catching up, or detach it halfway through a restored camera move.
 const motion=moving?film.getAnimations({subtree:true}).filter(a=>
  (a.animationName==='travelDrift'||a.animationName==='travelGlass')&&
  Number.isFinite(a.effect?.getComputedTiming().endTime)):[];
 const reached=ms=>motion.every(a=>a.playState==='idle'||a.playState==='finished'||
  a.playbackRate<=0||Number(a.currentTime)>=Math.min(ms,a.effect.getComputedTiming().endTime));
 const catchUp=ms=>{
  // Browser- or user-paused effects must not lock the reader forever.
  let frames=0;return visibleBeat(0,current,()=>reached(ms)||++frames===24)
 };
 visibleBeat(moving?1490:980,current).then(async ok=>{
  if(!ok||!current())return;
  if(moving){
   if(!reached(1490)&&!await catchUp(1490))return;
   // An entrance resumed with play() can keep its fill over inline opacity,
   // even when its CSS animation is removed. Cancel just that entrance.
   for(const a of film.getAnimations())if(a.animationName==='travelIn')a.cancel();
   if(!await finishDissolve(film,current,false))return;
   if(!reached(Infinity)&&!await catchUp(Infinity))return
  }
  if(current()&&enterEncounter(story)){logPage();changed()}
 })
}
function finish(){
 const meet=s.phase==='play',h=meet?'今日はここまでにする？':'今日は誰にも会わない？';
 const copy=meet?byId[s.scene.id].name+'と別れて、翌朝に進みます。また会うときは「チャット」から連絡できます。':
  'アプリを閉じて翌朝へ進みます。'+(s.candidates.length?
  '候補は選び直します。同じ人が出ることもあります。':'前に会った人には「チャット」から連絡できます。');
 ask(h,copy,'翌朝へ進む',nextMorning);
}
function nextMorning(){
 const old=stage.firstElementChild;
 advanceDay(s);resetView();logPage();save();
 if(reducedMotion.matches||!old){render();return}
 const curtain=document.createElement('div');
 curtain.className='dayCurtain full';curtain.setAttribute('aria-hidden','true');
 old.inert=true;stage.append(curtain);sceneTurn={panel:old};
 const show=()=>{if(curtain.isConnected){clearSceneTurn();render()}};
 // The date is already saved. The outgoing place fades while only the
 // existing next-morning picture and reading beat decide when prose starts.
 finishDissolve(curtain,()=>curtain.isConnected,true).then(ok=>{if(ok)show()})
}
// Within this morning, each tab should feel like its own screen. Keep
// list positions out of saves and reset them together on a new day.
function rememberList(){
 const el=$('.hubBody');
 if(el)browsing.set(v.tab,{y:el.scrollTop,w:el.clientWidth,h:el.clientHeight})
}
function restoreList(card){
 const el=$('.hubBody'),saved=browsing.get(v.tab);
 if(!el||!saved)return;
 el.scrollTop=saved.y;
 // A rotation or browser-bar resize while a profile was open may have
 // placed its card below the fold. Reveal it without moving touch focus.
 if(card&&(saved.w!==el.clientWidth||saved.h!==el.clientHeight)){
  el.querySelector('button[data-a="'+CSS.escape(card)+'"]')?.scrollIntoView({block:'nearest',inline:'nearest'})
 }
}
function openTab(id){
 if(v.tab===id)return;
 rememberList();v.tab=id;v.detail=null;render();restoreList()
}
function menu(){
 show('menu','メニュー',devLink()+line('save','セーブ・ロード','save')+line('log','履歴','log')+line('settings','設定','gear')+line('title','タイトルへ','home',autoWarning()||'ここまで自動保存されます。'),'menu');
}
function slots(loadOnly=false){
 slotTarget=loadOnly?'load':'save';
 let body=loadOnly?'':'<div class="switch">'+btn('save','セーブ','on')+btn('load','ロード')+'</div>';
 if([1,2,3].some(n=>tabOnly('slot'+n))){
  body+='<p class="sub">「このタブのみ」の今回の内容は、タブを閉じると失われます。</p>'
 }
 for(const n of [1,2,3]){
  const k='slot'+n,item=getSave(k),c=byId[item?.s?.scene?.id];
  const dt=item?new Date(item.when).toLocaleString('ja-JP',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
  body+=btn('slot:'+n,`<b>0${n}</b><span>${item?item.s.day+'日目　'+(c?c.name+'と会う':item.s.phase==='intro'?'序章':'朝'):'空きスロット'}<small>${item&&tabOnly(k)?'このタブのみ　':''}${dt}</small></span>`+icon('next',16),'line',!item&&loadOnly?'disabled':'');
 }
 if(loadOnly&&s)body+=btn('save','セーブへ戻る','cancel');
 show('slots',loadOnly?'ロード':'セーブ',body,'save');
}
function selectSlot(n){
 const k='slot'+n,item=getSave(k);
 if(slotTarget==='load'){
  if(!item)return;
  const run=()=>restore(item,'load');
  if(s)ask('ここから再開しますか？','今の自動セーブを、このデータで置き換えます。','ロードする',run,'save','askSlot');else run();
 }else{
  const run=()=>{
   if(!put(k,snapshot())){slots();return}
   dismiss();toast('スロット '+n+' に保存しました。')
  };
  if(item)ask('上書きしますか？','このスロットの前のデータは消えます。','上書きする',run,'save','askSlot');else run();
 }
}
let returnToLog=0,settingsLogReturn=null,drawnHistory=null;
function history(update=false,back=null){
 const returning=modal==='fork',visible=update&&modal==='log'?$('.sheetBody'):null;
 // An open history remains where the reader left it when a response ends.
 // Keep its top visible row, not merely the offset: edit buttons add height.
 const top=visible?.getBoundingClientRect().top,scroll=visible?.scrollTop;
 const anchor=visible?[...visible.querySelectorAll('.entry')].find(e=>e.getBoundingClientRect().bottom>top+1):null;
 const anchorY=anchor?.getBoundingClientRect().top;
 // Visible indices move when adding a line removes the first capped entry.
 // The original entries themselves stay the same objects while appending.
 const oldIndex=Number(anchor?.dataset.row),original=drawnHistory?.[oldIndex];
 const currentIndex=original?s.log.indexOf(original):-1;
 const agedOut=original&&currentIndex<0&&drawnHistory.indexOf(s.log[0])>oldIndex;
 drawnHistory=s.log;
 let prev=-1;
 const text=storyLog(s.log).map(row=>{
  const i=row.index;
  const title=prev===row.day?'':'<h4>'+row.day+'日目</h4>';prev=row.day;
  const control=row.replay&&!flow?btn('editPast:'+i,icon('pen',15)+'編集してやり直す','editPast'):'';
  const actor=row.kind==='あなた'||row.kind==='主人公'?'me':cast.find(c=>c.name===row.kind)?.id||'narrator';
  const label=row.voice==='thought'?'　心の声':row.voice==='whisper'?'　小声':'';
  const body=row.voice==='thought'?'（'+row.text+'）':row.text;
  return title+`<div data-row="${i}" class="entry tone-${actor} ${row.replay?'marked':''}"><p><b>${esc(row.kind+label)}</b>${esc(body)}</p>${control}</div>`;
 }).join('');
 const tools=flow?'':devLink()+line('save','セーブ・ロード','save')+line('settings','設定','gear')+line('title','タイトルへ','home',autoWarning());
 const body=`<div class="history">${text}</div>`+tools;
 if(visible){
  visible.innerHTML=body;visible.scrollTop=agedOut?0:scroll;
  const same=currentIndex>=0&&visible.querySelector('[data-row="'+currentIndex+'"]');
  if(same)visible.scrollTop+=same.getBoundingClientRect().top-anchorY;
  return
 }
 show('log','履歴',body,'log','tall');
 const area=$('.sheetBody');
 area.scrollTop=back?.offset??(returning?returnToLog:Math.max(0,$('.history').offsetHeight-area.offsetHeight+50));
 if(back?.keyboard)area.querySelector('[data-a="settings"]')?.focus({preventScroll:true});
}

const url=(href,label)=>`<a href="${href}" rel="noopener noreferrer" target="_blank">${esc(label)}${icon('out',15)}</a>`;
const legal=url('https://ai.google.dev/gemini-api/terms?hl=ja','利用条件とデータの扱い');
const privacy=`<div class="privacy">18歳以上対象のフィクションです。実在の人の個人情報や機密は入力しないでください。無料枠では、内容がサービス改善や人による確認に使われる場合があります。利用料金は設定によります。<br>${legal}</div>`;
function keyPanel(target='switch',origin=''){
 connectTarget=target;modeOrigin=origin;keySettings=target==='settings'?settingsDraft():null;
 if(target==='start'||target==='restore')prepareOpening();
 const firstStart=target==='start',launch=firstStart||target==='restore';
 const rejoin=target==='switch'&&activeMode==='gemini'&&!apiKey;
 const primary=editingAgain?'接続して編集に戻る':apiKey?'接続中のキーで'+(launch?'始める':'続ける'):'接続を確認して'+(launch?'始める':'使う');
 const offline=editingAgain?'体験版の編集に戻る':launch?'キーなしで体験する（固定シナリオ）':apiKey?'キーを解除して体験版へ':'体験版で続ける';
 const startActions=firstStart?cta('connect',apiKey?'このキーで始める':'接続して始める','key')+
  btn('offline','<span>キーなしで体験する<small>固定シナリオ</small></span>','outline'):'';
 show('key',launch?'プレイ前の設定':'Gemini API の設定',`${firstStart?'':'<h2>Gemini API キーの入力</h2>'}
 <p class="sub">${editingAgain?'編集中の文はそのままです。接続だけでは再生成しません。':rejoin?'今の場面はそのままです。続きの生成に使うにはキーをもう一度入力してください。':'物語の自動生成にはキーが必要です。'}行動・人物設定・相手との履歴を Google に送信します。</p>
 <div class="keyLabel"><label for="secret">Gemini API キー</label>${url('https://aistudio.google.com/api-keys','キーを取得')}</div>
 <div class="keyInput"><input id="secret" type="password" placeholder="${apiKey?'接続中。変更する場合のみ入力':'キーを貼り付け'}" autocomplete="off" spellcheck="false" autocorrect="off" autocapitalize="off" maxlength="512">${btn('reveal',icon('eye',22),'round','aria-label="キーの表示切り替え"')}</div>
 <div id="keyError" role="alert"></div><small class="safe">${icon('shield',16)}起動中だけ保持。端末のセーブには含めません。</small>
 ${privacy}${firstStart?'':cta('connect',primary)+btn('offline',offline,'cancel')}`,'key',firstStart?'firstStart':'','close',startActions);
}
function activeModels(ids){
 known=ids;let kept=picks.filter(id=>ids.includes(id));
 if(!kept.length)kept=defaults.filter(id=>ids.includes(id));
 if(!kept.length)kept=[ids[0]];
 picks=kept;pref=picks.includes(pref)?pref:picks[0];if(!picks.includes(v.model))v.model=pref;
}
function returnSettings(){
 const draft=keySettings;keySettings=null;
 if(settings(modeOrigin,draft))toast('利用できないモデルを候補から外しました。');
}
function completeKey(){
 const dest=connectTarget;dismiss();
 if(dest==='start'){start();return}
 if(dest==='restore'){const item=onlineSlot;onlineSlot=null;restore({...item,mode:activeMode});return}
 save();renderPreferences();
 if(editingAgain)returnToEditor();
 else if(dest==='settings')returnSettings();
 else if(apiKey&&s?.phase==='play')models();else toast(apiKey?'接続しました。生成するモデルを選べます。':'キーを使わない体験版です。');
}
const faults={
 length:['途中で出力上限に達しました','物語はまだ進めていません。別のモデルを試すか、内容を短くして再送してください。'],
 key:['キーを確認してください','キーが使えないか、利用権限がありません。Google AI Studio の設定を確認してください。'],
 quota:['今のモデルは利用上限です','しばらく待つか、利用できる別のモデルを選んでください。送信済みの回数は戻らない場合があります。'],
 missing:['モデルが見つかりません','一覧を更新して、利用できるモデルを選び直してください。'],
 safety:['この内容では続けられません','行動を別の言葉に変えるか、今日はここまでにできます。'],
 network:['通信できませんでした','通信環境を確認してください。結果を受け取れなくても利用回数に含まれる場合があります。'],
 format:['物語の形式が違いました','場面を変えずに止めています。もう一度試すか、別の行動を選んでください。'],
 request:['この設定では生成できません','モデルを変更するか、入力する内容を見直してください。']
};
const serviceFault=['生成サービスが一時的に応答できません','少し待ってから、もう一度送信してください。結果を受け取れなくても利用回数に含まれる場合があります。'];
async function connect(reload=false){
 if(busy)return;
 const input=$('#secret'),key=reload?apiKey:input.value.trim()||apiKey;
 const err=$('#keyError'),control=$(reload?'[data-a="refresh"]':'[data-a="connect"]');
 if(!key){err.textContent='キーを入力するか、下の体験版を選んでください。';input?.focus();return}
 const job=busy=new AbortController(),old=control.innerHTML;control.disabled=true;control.textContent='接続を確認しています…';err.textContent='';
 try{
  const ids=await fetchModels(key,fetch,job.signal);if(busy!==job)return;
  if(input)input.value='';if(apiKey&&apiKey!==key)lab?.clear();apiKey=key;activeMode='gemini';activeModels(ids);busy=null;
  if(reload){
   const removed=settings(settingOrigin,settingsDraft());
   toast(removed?'一覧を更新し、利用できないモデルを候補から外しました。':'モデル一覧を更新しました。');
  }else completeKey();
 }catch(e){
  if(busy!==job)return;
  busy=null;control.disabled=false;control.innerHTML=old;
  err.textContent=e.temporaryService?'モデル一覧の取得先が一時的に応答できません。少し待ってから、もう一度お試しください。':
   e.code==='network'?'通信環境を確認してから、もう一度お試しください。':(faults[e.code]||faults.network)[1];
 }
}
function models(){
 if(!apiKey&&activeMode==='gemini'){keyPanel('switch');return}
 const count=daily().sent;
 const options=picks.map((id,i)=>btn('model:'+i,`<span>Gemini ${esc(labelFor(id))}<small>この端末で本日 ${Number(count[id]||0)} 回送信</small></span><i>${v.model===id?icon('yes',15):''}</i>`,'selectRow '+(v.model===id?'selected':''))).join('');
 const hint=`<p class="sub small">送信数はこの端末での目安です。実際の上限や料金は ${url('https://aistudio.google.com/rate-limit','Google AI Studio')} で確認できます。</p>`;
 show('models','次の生成に使うモデル',apiKey?`<p class="sub">切り替えても、入力中の文は残ります。</p><div class="selectList">${options}</div>${hint}${line('settings','表示するモデルの設定','tune')}`:
 `<h2>体験版でプレイ中</h2><p class="blurb">決まった場面とキーワードで分岐します。Gemini に接続すると、ここから先の物語を自分の言葉で動かせます。</p>${cta('key','Gemini API に接続')}${btn('close','体験版で続ける','cancel')}`,'');
}
function settingsDraft(){
 return {picks:settingPicks.slice(),first:settingFirst,pace:Number($('#pace').value),query:$('#search').value,scroll:$('.sheetBody').scrollTop};
}
function settings(origin='',draft=null){
 settingOrigin=origin;
 const compatible=draft?.picks.filter(id=>known.includes(id));
 settingPicks=compatible?.length?compatible:picks.slice();
 settingFirst=settingPicks.includes(draft?.first)?draft.first:settingPicks.includes(pref)?pref:settingPicks[0];
 const rates=[10,20,30,40,50,60,70,80,90,100,0];
 const speed=rates.map(x=>'<option value="'+x+'"'+(x===(draft?.pace??pace)?' selected':'')+'>'+(x?(x===40?'標準　':'')+x+'字 / 秒':'一括表示')+'</option>').join('');
 show('settings','設定',devLink()+`<div class="paceRow"><label for="pace">文字送り</label><select id="pace">${speed}</select></div>
 <p class="sub paceHint">タップでそのページを一括表示。長押しで絵だけを表示し、もう一度タップすると戻ります。</p><hr>
 <h2>生成モデルの設定</h2><p class="sub">プレイ中に切り替えたいモデルを選びます。</p>
 <div class="connectBox">${line('setup',apiKey?'Gemini API　接続済み':'Gemini API　未接続','key',apiKey?'起動中だけ保持　・　変更 / 解除':'キーを登録して一覧を取得')}</div>
 <div class="keyLabel"><b>候補に表示</b><b id="count"></b></div>
 <div class="search">${icon('search',19)}<input id="search" placeholder="モデル名や ID で検索" type="search" autocomplete="off" aria-label="モデル検索"></div>
 <div class="selectList modelList"></div><div class="first"><label for="first">最初に使うモデル</label><select id="first"></select></div>
 <div id="keyError" role="alert"></div>${apiKey?btn('refresh','一覧を再取得 '+icon('sync',16),'link'):'<small>初期候補を表示しています。接続後、使えるモデルを絞り込めます。</small>'}
 ${cta('apply','この内容で保存','yes')}<hr>
 ${s?line('save','セーブ・ロード','save'):line('load','セーブから再開','save')}
 ${line('data','データとプライバシー','shield')}`,'gear','tall');
 if(draft)$('#search').value=draft.query;
 drawModels();
 if(draft)$('.sheetBody').scrollTop=draft.scroll;
 return !!draft&&compatible.length<draft.picks.length;
}
function drawModels(){
 const q=$('#search').value.toLowerCase().trim(),list=$('.modelList');
 const focused=list.contains(document.activeElement)?document.activeElement.dataset.a:'';
 $('#count').textContent=settingPicks.length+' 件を選択中';
 list.innerHTML=known.map((id,i)=>{
  if(!('gemini '+labelFor(id)+' '+id).toLowerCase().includes(q))return '';
  const selected=settingPicks.includes(id);
  return btn('toggleModel:'+i,`<i>${selected?icon('yes',17):''}</i><span>Gemini ${esc(labelFor(id))}<small>${esc(id)}</small></span>${settingFirst===id?'<em>初期値</em>':''}`,'selectRow '+(selected?'picked':''),'aria-pressed="'+selected+'"')
 }).join('')||'<p class="sub">見つかりませんでした。</p>';
 if(focused)[...list.querySelectorAll('button')].find(b=>b.dataset.a===focused)?.focus({preventScroll:true});
 $('#first').innerHTML=settingPicks.map(id=>`<option value="${esc(id)}" ${id===settingFirst?'selected':''} >${esc(labelFor(id))}</option>`).join('');
}
function toggleModel(id){
 if(settingPicks.includes(id)){
  if(settingPicks.length===1){toast('モデルを1つ以上残してください。');return}
  settingPicks=settingPicks.filter(x=>x!==id);if(settingFirst===id)settingFirst=settingPicks[0];
 }else settingPicks.push(id);
 drawModels()
}
function data(){
 if(modal==='settings')privacySettings={origin:settingOrigin,draft:settingsDraft()};
 show('data','データとプライバシー',`<p class="blurb">${lab?'開発モードはこのタブのメモリだけで動作します。再読込すると初期状態に戻ります。':'このブラウザに進行状況・自由入力を含む物語・設定・送信数を保存します。'}端末を共用している場合はご注意ください。ゲームのプレイヤー同士でやり取りする機能はありません。</p>
 <p class="blurb">生成は個人の動作確認用です。入力したキーはブラウザのメモリだけで保持し、Google の公式 API に直接送ります。体験版は Gemini を使用しません。</p>${privacy}
 ${btn('erase',lab?'このタブの開発データを消去':'このゲームの全データを消去','outline danger')}${btn('close','設定に戻る','cancel')}`,'mark');
}
function clearData(){
 privacySettings=null;apiKey='';activeMode='demo';s=null;onlineSlot=null;resetView();memory.clear();lab?.reset();
 let remains=false;
 if(!development)for(const n of ['auto','slot1','slot2','slot3','counts','prefs']){
  try{
   const key=prefix+n;localStorage.removeItem(key);
   if(localStorage.getItem(key)!==null)remains=true;
  }catch{remains=true}
 }
 picks=known=defaults.slice();v.model=pref=defaults[0];pace=paceFrom(undefined,reducedMotion.matches);dismiss();render();
 if(remains)show('eraseWarning','端末のデータを消去できませんでした',
  '<p class="blurb">このタブの情報は消去しました。端末に保存したデータは残っている可能性があります。完全に消すには、ブラウザの設定でこのサイトのデータを削除してください。</p>'+cta('close','閉じる'),'shield');
 else toast('このゲームのデータを消去しました。');
}
function errorPanel(code,temporaryService=false){
 const [h,detail]=temporaryService?serviceFault:faults[code]||faults.network;
 show('error',h,`<p class="blurb">${esc(detail)}</p><div class="held"><b>今回の行動</b>${esc(lastAction)}</div>
 ${['key','missing','quota','request'].includes(code)?cta(code==='key'?'key':'models',code==='key'?'キーを変更':'別のモデルを選ぶ'):code!=='safety'?cta('retry','もう一度送信'):''}
 ${btn('rewrite','内容を書き直す','outline')}${devLink()}${btn('close',v.writing?'入力に戻る':'選択肢に戻る','cancel')}`,'sync');
}
let flow=null;
const completeLines=text=>text.slice(0,text.lastIndexOf('\n')+1);
function commitContents(state,turn,original){
 const keep=original&&!guard(original);
 syncTurn(state.source,turn,keep?state.sent:null,keep?{role:'model',parts:[{text:original}]}:null)
}
function parkFlow(){
 const state=flow;if(!state)return;
 flow=null;v.pending=false;state.job.abort();
 if(!state.accepted){
  v.writing=state.wasWriting;editingAgain=state.edit;
  return {choiceScroll:state.choiceScroll,readScroll:state.readScroll}
 }
 const turn=state.reader.finish({partial:true});
 commitContents(state,turn,completeLines(state.raw));
 save();
}
function leaveInput(){
 draftCursor=null;draftChoiceScroll=0;v.draft='';v.writing=false;lastAction='';
}
// An edit is a local draft, not a turn. Keep it in memory only while
// the key panel is on top or until the first valid line of the new story.
// Never persist it, and never send it on successful reconnection.
let editingAgain=null;
const redoLabel=()=>activeMode==='demo'?'ここからやり直す':apiKey?'ここから再生成':'再接続して続ける';
function returnToEditor(edit=editingAgain){
 editingAgain=null;
 if(!edit||edit.row!==s?.log[edit.i]||guard(edit.text))return;
 editPast(edit.i,edit.text,edit.model);
 const area=$('#forkText');if(!area)return;
 area.value=edit.text;area.setSelectionRange(edit.a,edit.b,edit.direction);area.scrollTop=edit.y;
 fitEditor(area,edit.view);
 $('.sheetBody').scrollTop=edit.sheet;
 if(activeMode==='gemini'&&$('#forkModel')?.value!==edit.model)toast('利用できるモデルを選び直しました。')
}
function editPast(i,edited,attemptedModel=v.model){
 if(flow)return;
 if(modal==='log')returnToLog=$('.sheetBody').scrollTop;
 const row=s.log[i];if(!row)return;
 const note='この行動以降の展開を置き換えます。新しい本文が届くまでは元の進行を残します。手動セーブは変わりません。';
 const selected=picks.includes(attemptedModel)?attemptedModel:v.model;
 const options=picks.map(id=>`<option value="${esc(id)}" ${id===selected?'selected':''}>${esc(labelFor(id))}</option>`).join('');
 const selector=activeMode==='gemini'?`<label>このやり直しに使うモデル<select id="forkModel">${options}</select></label>`:'<p class="sub">体験版の固定シナリオでやり直します。</p>';
 const html=`<p class="sub">${esc(note)}</p><label>${row.day}日目の行動<textarea aria-label="過去の行動を編集" id="forkText" maxlength="500" rows="4">${esc(edited??row.text)}</textarea></label>${selector}${cta('regenerate:'+i,redoLabel(),'sync')}${btn('log','履歴に戻る','cancel')}`;
 show('fork','行動を編集',html,'pen','fork');
}
function redo(i){
 // Reading can wait behind the editor without disabling its own action.
 // Real animation locks still apply to history regeneration.
 if(sceneAnimating())return;
 const area=$('#forkText'),action=area?.value.trim();
 if(!action||guard(action)){toast('行動を入力してください。');return}
 const chosen=$('#forkModel')?.value;
 const model=picks.includes(chosen)?chosen:v.model;
 const edit={i,row:s.log[i],text:area.value,model,sheet:$('.sheetBody').scrollTop,view:editorView(area),
  a:area.selectionStart,b:area.selectionEnd,direction:area.selectionDirection,y:area.scrollTop};
 if(activeMode==='gemini'&&!apiKey){
  editingAgain=edit;keyPanel('switch');return
 }
 let branch;
 try{branch=rewind(s,i)}catch{toast('この行動の直前の情報が残っていません。');return}
 dismiss();act(action,branch,edit)
}
// The keypad, a rotation or a split view can change both the line
// wraps and the height of a choice while the player is writing. Remember
// the point they were reading, not a pixel in a different layout. No
// prompt, action text or DOM node is kept with this temporary bookmark.
function choicePosition(list=$('.choiceList')){
 if(!list)return;
 const top=list.scrollTop,height=list.clientHeight,total=list.scrollHeight;
 const saved=scrollMarks.get(list);
 // A transient taller viewport may fit the whole list, clamp it to
 // either edge, or round the current offset. Keep the original point
 // until the reader moves again instead of bookmarking that clamp.
 if(saved&&sameScrollSize(list,saved)&&saved.top===top)return saved.point;
 if(top<=0||!height)return 0;
 const rows=saved?.rows&&sameScrollSize(list,saved)?saved.rows:choiceRows(list);
 return pointInChoices(rows,{height,total,width:list.clientWidth},top)
}
function choiceRows(list){
 const origin=list.getBoundingClientRect().top-list.scrollTop;
 return Array.from(list.children,node=>{
  const row=node.getBoundingClientRect();
  return {top:row.top-origin,height:row.height}
 })
}
function pointInChoices(rows,{width,height,total},top){
 if(!top)return 0;
 const lens=top+height/2,index=rows.findIndex(r=>r.top+r.height>=lens),row=rows[index];
 return {top,height,total,index,width,at:row?.height?(lens-row.top)/row.height:0}
}
const scrollMarks=new WeakMap();
const sameScrollSize=(list,mark)=>mark.width===list.clientWidth&&mark.height===list.clientHeight&&mark.total===list.scrollHeight;
function applyChoicePosition(list,mark){
 if(mark===0||sameScrollSize(list,mark)){
  list.scrollTop=mark?mark.top:0
 }else if(mark.total-mark.height-mark.top<=2){
  list.scrollTop=list.scrollHeight
 }else{
  const row=list.children[mark.index]?.getBoundingClientRect();
  if(row)list.scrollTop+=row.top-list.getBoundingClientRect().top+row.height*mark.at-list.clientHeight/2;
  else list.scrollTop=mark.top
 }
}
function restoreChoiceScroll(mark){
 const list=$('.choiceList');
 if(!list||mark==null)return;
 applyChoicePosition(list,mark);
 rememberScrollPoint(list,mark);
 choiceRail(list)
}
// A paragraph may fit on the phone but not after rotation. Do not advance
// past text still below the window. No extra tap on a fully visible page.
const unseen=e=>e?.clientHeight&&e.scrollHeight-e.scrollTop-e.clientHeight>5;
function readingCue(){
 const body=$('.storyText');if(!body?.clientHeight||!writer.done())return;
 syncScrollPoint(body,paragraphPosition,applyParagraphPosition);
 const box=body.closest('.storyWindow'),more=unseen(body);
 box.classList.toggle('moreText',more);
 if(box.classList.contains('hasPick')){
  if(more){body.setAttribute('role','button');body.tabIndex=0}
  else{body.removeAttribute('role');body.removeAttribute('tabindex')}
 }
}
function readRest(){
 if(s?.phase!=='play')return false;
 const body=$('.storyText');if(!unseen(body))return false;
 // Leave a line of overlap, as a visual anchor on the smallest windows.
 const line=parseFloat(getComputedStyle(body.firstElementChild).lineHeight);
 // Use the last fraction of the viewport when the rest already fits
 // with that same overlap. Don't make a tap move just a few pixels.
 const view=body.clientHeight,left=body.scrollHeight-view-body.scrollTop;
 body.scrollTop+=left<=view-line?left:line*Math.max(1,Math.floor(view/line)-1);
 readingCue();return true
}
function rememberScrollPoint(area,point){
 const mark={point,top:area.scrollTop,width:area.clientWidth,height:area.clientHeight,total:area.scrollHeight};
 if(mark.total>mark.height&&!area.matches('.fullText .storyText')){
  if(area.matches('.choiceList')){
   // Keep numbers only. When the screen briefly fits every choice its
   // new line wrapping can no longer tell us where we were reading.
   const was=scrollMarks.get(area);
   mark.rows=was?.rows&&sameScrollSize(area,was)?was.rows:choiceRows(area)
  }
  area.style.setProperty('--readExtent',(mark.total-mark.height)+'px');
  mark.guarded=true
 }
 scrollMarks.set(area,mark)
}
function syncScrollPoint(area,measure,apply){
 if(!area.clientHeight)return;
 // The scroll event caused by a reflow may arrive before resize.
 // Restore once per size change, never during normal swiping.
 const previous=scrollMarks.get(area);
 if(previous&&!sameScrollSize(area,previous)){
  let point=previous.point;
  // A final swipe can precede rotation without an intervening scroll
  // event. The temporary extent keeps even an intentional return to
  // the top distinct from a browser clamping the old position to zero.
  const {width,height,total}=previous,end=total-height,y=area.scrollTop;
  if((previous.guarded||y>0)&&y!==previous.top&&y>=0&&y<=end&&area.scrollHeight-area.clientHeight>=end){
   point=previous.rows?pointInChoices(previous.rows,previous,y):y?{top:y,width,height,total}:0
  }
  area.style.removeProperty('--readExtent');
  apply(area,point);
  rememberScrollPoint(area,point)
 }else if(!previous||previous.top!==area.scrollTop){
  rememberScrollPoint(area,measure(area))
 }
}
// A phone may hide its native scrollbars until the first gesture. A
// position mark makes additional actions visible without a new control.
function choiceRail(list=$('.choiceList')){
 if(!list)return;
 syncScrollPoint(list,choicePosition,applyChoicePosition);
 const panel=list.parentElement,h=list.clientHeight,all=list.scrollHeight;
 const extra=all-h;
 if(h<20||extra<=2){panel.classList.remove('moreActions');return}
 const thumb=Math.max(16,h*h/all);
 const y=(h-thumb)*Math.min(1,Math.max(0,list.scrollTop/extra));
 panel.classList.add('moreActions');
 panel.style.setProperty('--listH',h+'px');
 panel.style.setProperty('--railH',thumb+'px');
 panel.style.setProperty('--railY',y+'px')
}
stage.addEventListener('scroll',e=>{
 if(e.target.matches?.('.storyText'))readingCue();
 else if(e.target.matches?.('.choiceList'))choiceRail(e.target)
},true);
// Offsets are in this page's own coordinates. A user who scrolled to
// the last line should not have to read it again after rotating. For a
// partial scroll keep the same part of the paragraph in view.
function paragraphPosition(body){
 const previous=scrollMarks.get(body),top=body.scrollTop;
 if(previous&&(previous.top===top||!sameScrollSize(body,previous)))return previous.point;
 return top>0?{top,width:body.clientWidth,height:body.clientHeight,total:body.scrollHeight}:0
}
function applyParagraphPosition(body,point){
 if(!point||sameScrollSize(body,point))body.scrollTop=point?point.top:0;
 else if(point.total-point.height-point.top<=2)body.scrollTop=body.scrollHeight;
 else body.scrollTop=(point.top+point.height/2)*body.scrollHeight/point.total-body.clientHeight/2
}
function readingOffset(){
 const body=$('.storyText');
 // The composer can hide, but not replace, this paragraph on short screens.
 return body?.clientHeight?paragraphPosition(body):renderedReading?.offset
}
function restoreReadingScroll(offset){
 if(!offset)return;
 const body=$('.storyText');
 if(body?.clientHeight){
  applyParagraphPosition(body,offset);
  rememberScrollPoint(body,offset)
 }else if(renderedReading)renderedReading.offset=offset
}
async function act(action,source=s,edit=null){
 const model=edit?.model??v.model;
 if(busy||flow||(!edit?changingScene():sceneAnimating())||source?.phase!=='play'||source.scene.cursor!==source.scene.pages.length-1||!action?.trim())return;
 if(guard(action)){toast('API キーを行動欄には入力しないでください。');return}
 lastAction=action.trim();const choice=lastAction;
 if(activeMode==='demo'){
  const turn=demoTurn(source,choice);bookTurn(source,choice,turn);s=source;leaveInput();logPage();changed();return
 }
 if(!apiKey){keyPanel('switch');return}
 const payload=makePayload(source,choice,lab?.prompt,lab?.tail);
 if(guard(JSON.stringify(payload))){if(edit)returnToEditor(edit);toast('本文や設定にキーを含めないでください。');return}
 const job=new AbortController(),trace=lab?.begin(model,payload);
 const stats=daily();stats.sent[model]=(stats.sent[model]||0)+1;put('counts',stats);
 const choiceScroll=source===s&&!edit&&!v.writing?choicePosition():undefined;
 const readScroll=source===s&&!edit?readingOffset():undefined;
 const state=flow={job,source,edit,sent:payload.contents.at(-2),raw:'',accepted:false,advance:false,wasWriting:v.writing,choiceScroll,readScroll};
 v.pending=true;v.writing=false;render();
 const scene=source.scene;
 const reader=state.reader=new SceneReader(byId[scene.id],savedVisual(byId[scene.id],scene),(p,t)=>{
  if(flow!==state||job.signal.aborted)return;
  if(guard(p.text))throw Error('format');
  if(!state.accepted){
   // Commit a branch only after its first complete line has passed validation.
   bookTurn(source,choice,{pages:t.pages,actions:defaultActions()});
   s=source;state.accepted=true;state.edit=null;leaveInput();logPage();changed();return
  }
  syncTurn(s,t);
  if(scene.cursor<scene.pages.length-1){
   if(state.advance){state.advance=false;stepStory();changed()}
   else{
    // A complete unread line is ready. Change only the cue, leaving the
    // current text node, typing cursor, and camera untouched.
    if(scene.pages.length===scene.cursor+2)prepareNextFace(scene);
    const waiting=stage.querySelector('.lineEnd .typing');
    if(waiting)waiting.parentElement.innerHTML=icon('down',17)
   }
  }
 });
 let fault=null,raw='',temporaryService=false;
 try{
  raw=await generate(apiKey,model,payload,job.signal,fetch,trace,chunk=>{
   if(flow===state&&!job.signal.aborted){
    reader.push(chunk);
    state.raw+=chunk
   }
  });
  if(job.signal.aborted)throw Error('cancel');
  reader.finish()
 }catch(e){
  fault=job.signal.aborted?'cancel':e.code||e.message||'format';
  temporaryService=fault==='network'&&e.temporaryService===true;
  if(state.accepted)reader.finish({partial:true});
 }
 if(flow!==state)return;
 flow=null;v.pending=false;
 if(state.accepted){
  const turn=reader.data;
  // Keep the exact complete-line prefix of a disconnected response. Never
  // replay unread fragments or any material stopped by the provider.
  const original=!fault?raw:['cancel','network','length','quota'].includes(fault)?completeLines(state.raw):'';
  commitContents(state,turn,original);
  const chars=turn.pages.reduce((a,p)=>a+Array.from(p.text).length,0);
  trace?.finish(chars+'字・'+turn.pages.length+'ページ'+(turn.skipped?'・除外'+turn.skipped+'行':'')+(fault?'・中断':''));
  changed();if(modal==='log')history(true);
  if(fault)toast((fault==='cancel'?'生成を止めました。':'応答が途中で終わりました。')+'届いた場面から続けられます。');
  else if(turn.fallback)toast('選択肢がなかったため、続き方を補いました。');
 }else{
  const failureTitle=(temporaryService?serviceFault:faults[fault]||faults.format)[0];
  trace?.finish(fault==='cancel'?'中止':failureTitle);
  // A failed or cancelled request has not replaced the original page.
  // Keep its completed cursor and restore the open composer with the draft.
  v.writing=state.wasWriting;render({alreadyRead:source===s});
  if(source===s){restoreChoiceScroll(state.choiceScroll);restoreReadingScroll(state.readScroll)}
  if(edit){returnToEditor(edit);toast(fault==='cancel'?'元の展開を残しました。':failureTitle);return}
  if(fault==='cancel'){toast('生成を止めました。');return}
  if(modal)dismiss();errorPanel(faults[fault]?fault:'format',temporaryService)
 }
}
// Only the cursor and scroll offset live alongside the in-memory draft.
// Restoring a menu, a model change, or a cancelled stream must not send
// the writer to the end of a long Japanese sentence.
let draftCursor=null,draftChoiceScroll=0;
function rememberCursor(){
 const area=$('#stage textarea');
 if(!area||area.value!==v.draft||!v.draft)return;
 draftCursor={a:area.selectionStart,b:area.selectionEnd,direction:area.selectionDirection,y:area.scrollTop,view:editorView(area)};
}
function restoreCursor(focus=false){
 const area=$('#stage textarea');if(!area)return;
 if(area.value!==v.draft)area.value=v.draft;
 if(focus)area.focus({preventScroll:true});
 const {a,b,direction,y}=draftCursor||{a:v.draft.length,b:v.draft.length,y:area.scrollHeight};
 area.setSelectionRange(a,b,direction||'none');area.scrollTop=y;
 fitEditor(area,draftCursor?.view);
}
function write(text=v.draft){
 dismiss();const choices=$('.choiceList');
 if(choices)draftChoiceScroll=choicePosition(choices);
 v.writing=true;
 if(text!==v.draft)draftCursor=null;
 v.draft=text;render();restoreCursor(true)
}
function focusAppAction(action,reveal=false){
 const target=stage.querySelector('button[data-a="'+CSS.escape(action)+'"]');
 if(reveal)target?.scrollIntoView({block:'nearest',inline:'nearest'});
 target?.focus({preventScroll:true});return !!target
}
function dispatch(action,keyboard=false){
 clearTimeout(toastTimer);note.classList.remove('show');
 const [key,value]=action.split(':'),n=Number(value);
 if(busy&&!['close','offline'].includes(key)&&!(modal==='settings'&&key==='setup'))return;
 if(flow&&!['stop','close','next','hide','restoreUI','log','dev'].includes(key))return;
 if(!modal&&changingScene()&&['next','arrive','choose','write','send'].includes(key))return;
 switch(key){
  case 'close':cancel();break;
  case 'accept':{const cb=command;dismiss();cb?.();break}
  case 'new':if(getSave())ask('はじめから遊びますか？','自動セーブが新しい物語に置き換わります。手動のセーブは残ります。','新しく始める',()=>keyPanel('start'),'save');else keyPanel('start');break;
  case 'continue':{const item=getSave();if(item)restore(item);break}
  case 'title':home();break;
  case 'next':next(keyboard);break;
  case 'hide':case 'restoreUI':{
   v.hidden=key==='hide';refresh();
   const panel=stage.querySelector('.encounterView,.openingView');
   panel?.classList.toggle('noUI',v.hidden);
   const pad=panel?.querySelector('.openingUI .touchNext');
   if(pad){
    // The visible paragraph is already a button. The redundant touch pad
    // enters the tab sequence only when it is the way to bring text back.
    pad.tabIndex=v.hidden?0:-1;pad.setAttribute('aria-label',v.hidden?'文字を表示':'読み進める');
    if(!v.hidden&&keyboard&&document.activeElement===pad)stage.querySelector('.openingUI .narrative')?.focus({preventScroll:true})
   }
   if(keyboard&&panel?.matches('.encounterView')){
    // The hidden HUD is no longer focusable. Keep the same key useful
    // to restore it, including on the last line when no next pad exists.
    const selector=v.hidden?'.sceneUI > .restoreUI':'.hudRight [data-a=hide]';
    panel.querySelector(selector)?.focus({preventScroll:true})
   }
   if(!v.hidden)resumeMovie();
   break
  }
  case 'stop':flow?.job.abort();break;
  case 'editPast':editPast(n);break;
  case 'regenerate':redo(n);break;
  case 'dev':lab?.handle(value);break;
  case 'auto':{
   // Switching AUTO changes the clock, not the picture. Leave the phone
   // mid-keystroke and the player's focus on the same toolbar button.
   const button=stage.querySelector('.openingUI [data-a="auto"]');
   if(!button)return;
   auto=!auto;button.classList.toggle('on',auto);
   button.setAttribute('aria-pressed',String(auto));refresh();break
  }
  case 'double':while(s.phase==='intro'||s.phase==='morning')stepStory();changed();break;
  case 'menu':menu();break;
  case 'save':slots();break;
  case 'load':slots(true);break;
  case 'slot':selectSlot(n);break;
  case 'log':history();break;
  case 'tab':openTab(value);if(keyboard)focusAppAction(action);break;
  case 'filter':v.filter=value;render();if(keyboard)focusAppAction(action);break;
  case 'tag':{
   const t=tags[n],picked=v.localTags;
   if(picked.includes(t))v.localTags=picked.filter(a=>a!==t);
   else if(picked.length<3)picked.push(t);else{toast('選べるタグは3つまでです。');return}
   refreshTags(stage,s,v.localTags);break
  }
  case 'saveTags':{
   s.tags=v.localTags.slice();refreshTags(stage,s,v.localTags);
   if(save())toast('保存しました。明日の朝から反映されます。');
   break
  }
  case 'person':rememberList();v.detail=value;render();if(keyboard)focusAppAction('back');break;
  case 'back':{
   const from='person:'+v.detail;
   v.detail=null;render();restoreList(keyboard?'':from);
   // A liked card can disappear while its profile is open. Return to the active filter instead.
   if(keyboard&&!focusAppAction(from,true))focusAppAction(v.tab==='grid'?'filter:'+v.filter:'tab:'+v.tab,true);
   break
  }
  case 'like':{
   const scroll=$('.profile')?.scrollTop,action='like:'+value;
   const focused=document.activeElement?.dataset.a===action;
   draftLike(s,value);changed();
   const profile=$('.profile');
   if(profile&&scroll!=null)profile.scrollTop=scroll;
   if(focused)stage.querySelector('button[data-a="'+action+'"]')?.focus({preventScroll:true});
   toast(s.likes.includes(value)?'いいねしました。':'いいねを取り消しました。');break
  }
  case 'meet':prepare(value);begin(s,value);v.detail=null;changed();break;
  case 'arrive':if(!writer.reveal())arrive();break;
  case 'finish':finish();break;
  case 'choose':act(s.scene.actions[n]);break;
  case 'write':write();break;
  case 'choices':v.writing=false;render();restoreChoiceScroll(draftChoiceScroll);break;
  case 'send':act(v.draft);break;
  case 'retry':dismiss();act(lastAction);break;
  case 'rewrite':write(lastAction);break;
  case 'models':models();break;
  case 'model':{
   const choiceScroll=choicePosition();
   v.model=picks[n];dismiss();save();
   if(v.writing)write();
   else{render();restoreChoiceScroll(choiceScroll)}
   break
  }
  case 'settings':{
   settingsLogReturn=modal==='log'?{offset:$('.sheetBody').scrollTop,keyboard:document.activeElement?.matches('[data-a="settings"]:focus-visible')}:null;
   settings(['models','menu','log'].includes(modal)?modal:'');break
  }
  case 'data':data();break;
  case 'erase':ask('すべてのデータを消去しますか？','自動・手動のセーブ、設定、履歴が消え、元に戻せません。','消去する',clearData,'mark','askData');break;
  case 'key':keyPanel('switch',modal==='models'?'models':'');break;
  case 'setup':keyPanel('settings',settingOrigin);break;
  case 'refresh':connect(true);break;
  case 'connect':connect();break;
  case 'offline':lab?.clear();apiKey='';activeMode='demo';completeKey();break;
  case 'reveal':{const input=$('#secret');input.type=input.type==='text'?'password':'text';break}
  case 'toggleModel':toggleModel(known[n]);break;
  case 'apply':{
   picks=settingPicks.slice();pref=settingFirst;if(!s||!picks.includes(v.model))v.model=pref;
   pace=paceFrom(Number($('#pace').value));
   const preferencesSaved=put('prefs',{picks,first:pref,pace}),storySaved=save(),dest=settingOrigin;
   dismiss();renderPreferences();
   if(dest==='models')models();
   else if(dest==='log')history(false,settingsLogReturn);
   if(preferencesSaved&&storySaved!==false)toast('設定を保存しました。');
   break
  }
 }
}
let hold=0,ignoreRelease=false,press=null;
function clearHold(){clearTimeout(hold);hold=0}
document.addEventListener('pointerdown',e=>{
 if(e.button!==0||e.isPrimary===false)return;
 clearHold();
 // A new intentional press always starts clean. Only its own original target
 // can become a choice; no time/distance test blocks a following real tap.
 ignoreRelease=false;
 press={button:e.target.closest('button[data-a]'),locked:!modal&&changingScene(),
  finishing:!modal&&!v.hidden&&!writer.done()&&e.target.closest('[data-a=next],[data-a=arrive],.storyWindow'),
  backdrop:e.target.matches('.veil'),reader:!!e.target.closest('[data-a=next],[data-a=arrive],.storyWindow,.restoreUI'),
  id:e.pointerId,x:e.clientX,y:e.clientY};
 if(press.locked||modal||v.hidden||v.writing||!['intro','morning','play'].includes(s?.phase))return;
 if(!e.target.closest('.openingView,.encounterView')||e.target.closest('.pickDock,.top'))return;
 const container=stage.firstElementChild;
 hold=setTimeout(()=>{
  if(!modal&&!document.hidden&&container.isConnected){
   ignoreRelease=true;dispatch('hide')
  }
 },500)
});
document.addEventListener('pointermove',e=>{
 if(!press||e.pointerId!==press.id)return;
 const distance=Math.hypot(e.clientX-press.x,e.clientY-press.y);
 if(hold&&distance>14)clearHold();
 if(distance>16)press.moved=true
});
document.addEventListener('pointerup',clearHold);
document.addEventListener('pointercancel',e=>{
 clearHold();if(press?.id===e.pointerId)press.cancelled=true
});
document.addEventListener('click',e=>{
 const started=press;press=null;
 if(ignoreRelease&&e.detail!==0){ignoreRelease=false;return}
 if(e.detail!==0&&(started?.cancelled||started?.reader&&started.moved))return;
 const b=e.target.closest('button[data-a]');
 // The opening's toolbar is deliberate navigation, never a tap to read.
 const openingTool=b?.closest('.openingUI .tools');
 if(!modal&&(changingScene()||e.detail!==0&&started?.locked)&&!openingTool&&!['stop','log','hide','restoreUI'].includes(b?.dataset.a))return;
 // If the last glyph landed under the finger, this was still a tap
 // to finish typing, not an instruction to turn the page. This belongs
 // to that single surface/press; the very next tap stays immediate.
 if(e.detail!==0&&started?.finishing&&started.finishing.contains(e.target)&&writer.done())return;
 if(e.detail!==0&&started&&b?.closest('.choices')&&started.button!==b)return;
 if(!modal&&e.target.closest('.storyWindow.hasPick')&&(writer.reveal()||readRest()))return;
 if(!modal&&e.target.closest('[data-advance]')){dispatch('next');return}
 if(!modal&&s?.phase==='play')resumeMovie();
 if(!b||b.disabled||!b.isConnected||(modal&&stage.contains(b)))return;
 dispatch(b.dataset.a,e.detail===0);
});
document.addEventListener('input',e=>{
 if(e.target.id==='search')drawModels();
 if(modal==='dev'){lab?.input(e);return}
 if(e.target.matches('#stage textarea')){
  v.draft=e.target.value;$('.submit').disabled=!v.draft.trim();$('#length').textContent=v.draft.length+' / 500';
 }
});
document.addEventListener('change',e=>{if(e.target.id==='devRecent'){lab?.input(e);return}if(e.target.id==='first'){settingFirst=e.target.value;drawModels()}});
document.addEventListener('keydown',e=>{
 if(e.isComposing||e.keyCode===229)return;
 if(stage.querySelector('.dayCurtain')){if(['Enter',' ','Escape'].includes(e.key))e.preventDefault();return}
 if(!modal&&s?.phase==='promise'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&['Enter',' '].includes(e.key)&&
   (e.target===document.body||e.target.closest?.('.darkArrival'))){
  e.preventDefault();if(!e.repeat)dispatch('arrive',true);return
 }
 if(!modal&&e.repeat&&['Enter',' '].includes(e.key)&&e.target.closest('.sceneUI :is([data-a=hide],.restoreUI)')){e.preventDefault();return}
 if(modal&&e.key==='Tab'&&!e.ctrlKey&&!e.metaKey&&!e.altKey){
  const dialog=sheets.querySelector('[role="dialog"]');
  if(!dialog)return;
  const stops=[...dialog.querySelectorAll('a[href],button,input,select,textarea,[tabindex]')]
   .filter(el=>el.tabIndex>=0&&!el.disabled&&el.getClientRects().length&&getComputedStyle(el).visibility==='visible');
  const at=stops.indexOf(document.activeElement);
  if(at<0||(e.shiftKey?at===0:at===stops.length-1)){
   e.preventDefault();stops.at(e.shiftKey?-1:0)?.focus()
  }
  return;
 }
 if(!modal&&e.key==='Enter'&&(e.metaKey||e.ctrlKey)&&e.target.matches('#stage textarea')){e.preventDefault();if(v.draft.trim()&&!e.repeat)dispatch('send');return}
 if(e.key==='Escape'){if(modal)cancel();else if(v.hidden)dispatch('restoreUI',true);else if(flow)dispatch('stop');else if(v.writing)dispatch('choices');else if(v.detail)dispatch('back',true);else if(s)menu();return}
 if(!modal&&!e.repeat&&['Enter',' '].includes(e.key)&&!e.target.closest('button, input, textarea, select, a')&&($('.touchNext')||e.target.closest('.storyText[role=button]'))){e.preventDefault();next()}
});
// Width changes (rotation or a split view) rewrap native text *before*
// the resize handler runs. Remember the old viewport, never the draft,
// so a line already being edited can stay visible without following a
// caret the reader deliberately left above or below the current view.
const editorViews=new WeakMap();
const inEditor=field=>field?.id==='forkText'||v.writing&&field?.matches?.('#stage .compose textarea');
// Container queries can settle one paint after the viewport event. The
// history field can also be resized without changing the window. Follow
// the final text box, not a timeout or a second keyboard focus.
const editorSizing=typeof ResizeObserver==='undefined'?null:new ResizeObserver(entries=>{
 for(const {target:field} of entries){
  if(!field.isConnected||!inEditor(field)){
   editorSizing.unobserve(field);editorViews.delete(field);continue
  }
  const old=editorViews.get(field);
  if(old&&(old.width!==field.clientWidth||old.height!==field.clientHeight))fitEditor(field,old)
 }
});
function recordEditor(field){
 if(!editorViews.has(field))editorSizing?.observe(field);
 editorViews.set(field,editorView(field))
}
function editorView(field){
 const c=getComputedStyle(field),width=field.clientWidth;
 // A visible last glyph is enough; the breathing room below the
 // history editor is not a line the reader has scrolled away from.
 return {width,height:field.clientHeight,y:field.scrollTop,total:field.scrollHeight-parseFloat(c.paddingBottom),
  line:parseFloat(c.lineHeight),top:parseFloat(c.paddingTop),
  content:width-parseFloat(c.paddingLeft)-parseFloat(c.paddingRight)}
}
const openEditors=()=>[v.writing&&$('#stage .compose textarea'),modal==='fork'&&$('#forkText')];
function rememberEditor(field,editing=false){
 if(!field||!inEditor(field)||!field.clientWidth||!field.clientHeight)return;
 const prior=editorViews.get(field);
 // Native clamping can dispatch a scroll before the resize notification.
 if(!editing&&prior&&(prior.width!==field.clientWidth||prior.height!==field.clientHeight))return;
 recordEditor(field)
}
for(const event of ['focusin','input','scroll','focusout'])
 document.addEventListener(event,e=>rememberEditor(e.target,event==='focusin'||event==='input'),true);
// The final scroll may never fire before the app leaves the foreground.
// Keep only its dimensions and offsets, never the value or a new focus.
function coverEditors(){for(const field of openEditors())rememberEditor(field)}
// Textareas don't expose the rectangle of an insertion point. Measure a
// collapsed caret on one temporary line-wrapping surface, without ever
// blurring, changing the selection or disturbing IME composition.
function editLine(field,view=editorView(field)){
 const pos=field.selectionStart;
 if(!pos||pos!==field.selectionEnd||pos===field.value.length)return null;
 const paper=document.createElement('div'),font=getComputedStyle(field);
 const {line,content:w}=view;
 if(!(w>0&&line>0))return null;
 paper.setAttribute('aria-hidden','true');
 paper.style.cssText='position:fixed;top:0;left:0;visibility:hidden;pointer-events:none;white-space:pre-wrap;overflow-wrap:break-word;width:'+w+'px';
 for(const prop of ['fontFamily','fontSize','fontStyle','fontWeight','lineHeight','letterSpacing','wordSpacing','lineBreak','wordBreak','tabSize'])paper.style[prop]=font[prop];
 paper.style.lineHeight=line+'px';paper.textContent=field.value;
 const cursor=document.createRange();cursor.setStart(paper.firstChild,pos);cursor.collapse(true);
 document.body.append(paper);
 try{
  const glyph=cursor.getClientRects()[0];
  if(!glyph?.height)return null;
  const center=glyph.top+glyph.height/2-paper.getBoundingClientRect().top;
  const top=view.top+Math.floor(center/line)*line;
  return {top,bottom:top+line}
 }finally{paper.remove()}
}
// When a dialog or a system app blurs the editor, its insertion point
// remains meaningful. A failed request can even recreate it at a different
// width. Follow only a row which was already in view, never a selection or
// a paragraph the reader scrolled away from. This must not reopen the IME.
function fitEditor(field,view){
 if(!field?.clientWidth||!field.clientHeight)return;
 if(view?.width&&view.height&&(view.width!==field.clientWidth||view.height!==field.clientHeight)){
  const tail=field.value.length&&field.selectionStart===field.value.length&&view.y+view.height>=view.total-2;
  if(tail)field.scrollTop=field.scrollHeight;
  else{
   const old=editLine(field,view);
   if(old&&old.top>=view.y-2&&old.bottom<=view.y+view.height+2){
    const row=editLine(field);
    if(row&&row.top<field.scrollTop-1)field.scrollTop=Math.floor(row.top);
    else if(row&&row.bottom>field.scrollTop+field.clientHeight+1)field.scrollTop=Math.ceil(row.bottom-field.clientHeight)
   }
  }
 }
 recordEditor(field)
}
let lastVisibleHeight=0;
function viewport(){
 const vv=window.visualViewport,r=document.documentElement.style;
 if(vv&&vv.scale!==1)return;
 const height=vv?.height||innerHeight,shrunk=lastVisibleHeight&&height<lastVisibleHeight-1;
 const field=document.activeElement,resized=height!==lastVisibleHeight;
 const anchors=[];
 for(const area of openEditors()){
  if(!area)continue;
  const previous=editorViews.get(area);
  const rewrapped=previous&&(previous.width!==area.clientWidth||previous.height!==area.clientHeight);
  // Keyboard-only changes still expose the old field before --vh is
  // applied. Read its last swipe now, even if scroll has not fired.
  // Rotation may already have rewrapped it: use the saved geometry then.
  if(resized||!previous||rewrapped)anchors.push([area,rewrapped?previous:editorView(area)])
 }
 lastVisibleHeight=height;
 r.setProperty('--vh',height+'px');r.setProperty('--vy',(vv?.offsetTop||0)+'px');
 if(v.writing&&$('.pickDock'))$('.pickDock').scrollTop=9999;
 for(const [area,old] of anchors)fitEditor(area,old);
 if(s?.phase==='play'){readingCue();choiceRail()}
 // Some mobile keyboards shrink only the visual viewport. Keep the active
 // sheet field in view without resetting manually scrolled settings.
 // A viewport pan alone must not snap the reader from the terms or
 // the start buttons back to a focused password field.
 if(resized&&field?.id==='secret'||shrunk&&field?.matches('.sheetBody input,.sheetBody textarea')){
  const view=field.id==='search'?field.closest('.sheetBody'):null;
  const first=view?.querySelector('.modelList')?.firstElementChild;
  // Keep the first search result above the keyboard as well as its field.
  const block=first&&first.getBoundingClientRect().bottom>view.getBoundingClientRect().bottom?'start':'nearest';
  field.scrollIntoView({block,inline:'nearest'})
 }
}
window.visualViewport?.addEventListener('resize',viewport);window.visualViewport?.addEventListener('scroll',viewport);
window.addEventListener('resize',viewport);window.addEventListener('pageshow',viewport);
// A late local image can start its dissolve after the tab was hidden.
for(const event of ['transitionrun','animationstart']){
 stage.addEventListener(event,()=>{if(document.hidden||modal)syncCovers()},true)
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)coverEditors();
 else if(v.writing||modal==='fork')viewport();
 syncCovers();
 if(document.hidden){
  clearHold();clearTimeout(clock);writer.pause(true);pauseMovies();
  if($('#secret'))$('#secret').type='password'
 }else{refresh();resumeMovie()}
});
let parkedScroll;
window.addEventListener('pagehide',e=>{
 coverEditors();pauseMovies();parkedScroll=parkFlow();
 if(lab||!e.persisted)editingAgain=null;
 if(modal==='fork'&&guard($('#forkText')?.value))sheets.replaceChildren();
 if(lab){lab.reset();memory.clear();sheets.innerHTML=''}
 if($('#secret'))$('#secret').value='';
 apiKey='';if(busy){busy.abort();busy=null}
});
window.addEventListener('pageshow',e=>{
 if(!e.persisted)return;
 if(lab){location.reload();return}
 // Leave the focused field, selection and scroll intact when this exact
 // document was restored. Other menus can contain stale or sensitive data.
 if(modal==='fork'&&$('#forkText')){
  const button=sheets.querySelector('[data-a^="regenerate:"]');
  if(button)button.firstChild.nodeValue=redoLabel();
  syncCovers();refresh()
 }else dismiss();
 // Finishing a scene and reading back do not need a key. Ask only when
 // the player actually chooses to reconnect or requests another response.
 if(!apiKey&&activeMode==='gemini'&&s?.phase==='play'){
  // Only the reader has the key-status control. Do not rebuild the
  // profile list, prologue or travel interlude just to refresh that HUD.
  const picksOffset=parkedScroll?.choiceScroll??choicePosition();
  const readOffset=parkedScroll?.readScroll??readingOffset();
  render();restoreChoiceScroll(picksOffset);
  restoreReadingScroll(readOffset)
 }
 if(editingAgain)returnToEditor();
 parkedScroll=undefined;resumeMovie();
});
viewport();render();
