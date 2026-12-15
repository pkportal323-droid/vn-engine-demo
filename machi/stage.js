import {byId} from './story.js?v=48';
import {effects,movies,stills,leadFaces,portraitOf} from './scene.js?v=48';
const assets=new Map(),swaps=new WeakMap(),deferredCG=new WeakMap(),cgMotion=new WeakMap(),faces=new WeakMap();
let active=null,previous=null,previousEcho=false,animations=[],revision=0;
let leadLoad=null,cgResize=null;
const leadArt='./media/lead-stage.webp';
const boothArt='./media/booth.webp';
// One partner still and, only in Daisuke's demo, the dinner insert.
// Video posters also serve as scenery and must stay on their own path.
const stillArt=new Set([boothArt,...Object.values(stills).map(name=>'./media/'+name+'.webp')]);
const preparedStills=new Map();
const arrivalBudget=1050;
const restoredActorBudget=1370;
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;

// A suspended page must not classify a picture as late. Spend only the
// visible part of this page's normal decode budget; a genuine network stall
// still falls back, and an overdue image never pops into a line in progress.
// History and settings can cover a shot just like switching applications.
// Keep both reasons independent: closing only one cover must not resume it.
let sheetCoversShot=false;
const shotCovered=()=>sheetCoversShot||document.hidden;
const imageWindows=new Set();
export function waitForImage(load,remaining,video=null){
 return new Promise(resolve=>{
  let began,timer=null;
  const ticket={finish,sync};
  function finish(ready){
   if(!imageWindows.delete(ticket))return;
   clearTimeout(timer);
   resolve(ready)
  }
  function sync(){
   if(shotCovered()){
    if(timer===null)return;
    clearTimeout(timer);timer=null;
    remaining=Math.max(0,remaining-(performance.now()-began))
   }else if(timer===null){
    began=performance.now();
    timer=setTimeout(()=>finish(paintedMovie(video)),remaining)
   }
  }
  imageWindows.add(ticket);sync();
  // A video can still be usable without its poster. In that case,
  // preserve the normal chance to paint a frame before falling back.
  const loaded=ok=>{if(ok||!video)finish(ok)};
  load.then(loaded,()=>loaded(false))
 })
}

// A tab switch must not spend the shot while the reader is away. Hold only
// finite picture cues we actually paused; never start a manually paused
// animation, another page's media, a spinner or an idle breathing loop.
const offstage=new Set();
const shotTargets='.openingStill,.openingArt,.openingUI .notice,.departingProfile,.arrivalWords,.travelTime,.travelTime canvas,.sceneArt,.sceneBackground,.direction,.curtain,.cgMedia,.cgMedia img,.cgMedia video,.portraitSlot';
function park(a){
 // The short push toward the morning phone sits *behind* an open
 // history sheet. Let that preparatory move finish there, rather than
 // making the reader wait through it a second time. The notification
 // itself and the prose still need their full uncovered beat.
 if(!document.hidden&&(a.animationName==='chime'||
    a.transitionProperty==='transform'&&a.effect?.target?.matches?.('.openingStill[data-shot=buzz]')))return;
 if(!shotCovered()||a.playState!=='running'||!Number.isFinite(a.effect?.getComputedTiming().endTime))return;
 const t=a.currentTime;
 a.pause();
 if(t!=null)a.currentTime=t;
 offstage.add(a)
}
export function syncShotVisibility(stage,finishMotion=false){
 // A history editor needs the old transition to end before its deliberate
 // rewind can run. Its text stays held, as do all hidden-tab animations.
 sheetCoversShot=stage.inert&&!finishMotion;
 for(const ticket of imageWindows)ticket.sync();
 if(shotCovered()){
  for(const a of stage.getAnimations({subtree:true})){
   if(a.effect?.target?.matches?.(shotTargets)||a.animationName==='travelGlass'||a.animationName==='chime')park(a)
  }
 }else if(offstage.size){
  // On unlock, even the first RAF can carry a pre-suspension timestamp.
  // First paint the held frame, then re-anchor to the fresh timeline.
  requestAnimationFrame(()=>requestAnimationFrame(resumeShots))
 }
}
function resumeShots(){
  if(shotCovered())return;
  for(const a of offstage){
   if(a.playState!=='paused')continue;
   if(!a.effect?.target?.isConnected){a.cancel();continue}
   // WebKit can reattach a composited transform to its *old* start time
   // after play(). Pin the held frame to this document's current timeline.
   const held=a.currentTime,clock=a.timeline?.currentTime;
   a.play();
   if(Number.isFinite(held)&&Number.isFinite(clock)&&a.playbackRate)
    a.startTime=clock-held/a.playbackRate
  }
  offstage.clear()
}
// A fresh <img> can make a second network request even if its URL was
// just decoded. Retain at most two location images (bridge and bench);
// the bench also serves as a fallback frame for the riverside clip.
const scenery=new Map();
function rememberScenery(url,img){
 if(!destinations.has(url)&&url!=='./media/bench.webp')return;
 if(scenery.size>=2){
  const oldest=scenery.keys().next().value;
  scenery.delete(oldest);assets.delete(oldest)
 }
 scenery.set(url,img)
}
// The same bench photograph is used both as scenery and as the still
// beneath the movie. Move the decoded image between the two layers;
// copying its URL can fail even after the first download succeeded.
function movePicture(current,next){
 if(next===current)return next;
 swaps.delete(next);swaps.delete(current);
 if(next.isConnected){
  const empty=new Image();
  empty.className=next.className;empty.alt='';empty.hidden=next.hidden;
  next.replaceWith(empty)
 }
 next.className=current.className;next.alt=current.alt;next.hidden=current.hidden;
 next.style.objectPosition='';
 current.replaceWith(next);return next
}
function putScenery(current,url){
 if(!current.classList.contains('sceneBackground'))return;
 const next=scenery.get(url);
 if(!next||next.isConnected&&next!==current&&!next.classList.contains('cgStill'))return;
 return movePicture(current,next)
}
function preload(url){
 if(!assets.has(url)){
  const img=new Image();
  // An authored fade can outlast the download. Don't ask the network
  // for the same image again when the curtain opens.
  if(stillArt.has(url))preparedStills.set(url,img);
  rememberScenery(url,img);img.src=url;
  const decode=img.decode().then(()=>{
   if(destinations.has(url)){
    // A privacy setting or a low-memory device can deny a canvas. The
    // scenery itself decoded successfully; never reject that image too.
    try{cachePassage(url,img)}catch{/* fall back to the neutral interlude */}
   }
   return true
  },()=>{
   if(assets.get(url)===decode)assets.delete(url);
   if(scenery.get(url)===img)scenery.delete(url);
   if(preparedStills.get(url)===img)preparedStills.delete(url);
   return false
  });
  assets.set(url,decode)
 }
 return assets.get(url)
}
const compactFace=key=>'./media/go-'+(byId.go.faces.includes(key)?key:'neutral')+'.webp';
const partner=c=>c.id==='go'?compactFace('neutral'):'./media/'+c.id+'-sprite.webp';
const locationArt=c=>c.id==='go'?'./media/bridge.webp':'./media/'+c.id+'-place.webp';
// A tiny, deliberately unfocused impression of the destination. Use only
// decoded local scenery, never a portrait, CG or a new network request.
const destinations=new Set(Object.values(byId).map(locationArt)),passages=new Map();
function cachePassage(url,img){
 // Soften a tiny local copy once, rather than blur a moving, screen-size
 // texture every frame. No pixel readback, serialization or storage.
 const source=document.createElement('canvas');
 source.width=72;source.height=124;
 const draw=source.getContext('2d');
 if(!draw)return;
 draw.drawImage(img,0,0,source.width,source.height);
 const layer=source.cloneNode(false),ctx=layer.getContext('2d');
 if(!ctx)return;
 let sum=0;
 for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){
  const weight=(x?1:2)*(y?1:2);
  sum+=weight;ctx.globalAlpha=weight/sum;
  ctx.drawImage(source,1.25*x,1.25*y)
 }
 passages.set(url,layer)
}
export function showPassage(target,id){
 const frame=passages.get(locationArt(byId[id]));
 // An overdue preview must not change a running passage.
 if(frame)target.prepend(frame)
}
function loadLead(retry=false){
 if(leadLoad&&!retry)return leadLoad.promise;
 const img=new Image(),prior=leadLoad;
 img.className='leadSheet';img.alt='';img.draggable=false;
 prior?.img.replaceWith(img);
 const load=leadLoad={img,decoded:false,failed:false};
 img.src=leadArt;
 load.promise=img.decode().then(()=>{load.decoded=true;return true},()=>{load.failed=true;return false});
 return load.promise
}
// Keep only the incoming partner's detached first portrait (and Go's
// return smile). A second request can fail even after warm-up succeeded.
// Hand the actual node over once and never cache the surrounding reader.
const waitingPortraits=new Map();
function preparePortraits(c){
 const wanted=[partner(c)];
 if(c.id==='go')wanted.push(compactFace('smile'));
 for(const url of waitingPortraits.keys())if(!wanted.includes(url))waitingPortraits.delete(url);
 for(const url of wanted){
  if(waitingPortraits.has(url))continue;
  const img=new Image();waitingPortraits.set(url,img);img.src=url;
  img.decode().catch(()=>{if(waitingPortraits.get(url)===img)waitingPortraits.delete(url)})
 }
}
function takePortrait(url){
 const img=waitingPortraits.get(url);waitingPortraits.delete(url);
 if(img&&!img.parentNode&&(!img.complete||img.naturalWidth))return img
}
export function prepare(id){
 const c=byId[id];if(!c)return;
 loadLead(!!leadLoad?.failed);preload(locationArt(c));preparePortraits(c);
 if(id==='go')preload('./media/bench.webp')
}
function swap(img,url,fallback='',opaque=false){
 if(img.getAttribute('src')===url&&img.complete&&img.naturalWidth){
  // A→B→A while B is still decoding makes A the current request again.
  swaps.delete(img);return img
 }
 if(opaque){
  // Match the old keyed image replacement while already under a curtain.
  // Changing src on the old node can still paint its previous decoded bitmap.
  swaps.delete(img);
  const warm=putScenery(img,url);if(warm)return warm;
  // Cloning a loaded image can request its old src synchronously,
  // even if the very next line removes it. Copy only non-source state.
  const next=new Image();
  for(const {name,value}of img.attributes)if(name!=='src'&&name!=='srcset')next.setAttribute(name,value);
  img.replaceWith(next);next.src=url;return next
 }
 if(swaps.get(img)?.url===url)return img;
 const ticket={url};swaps.set(img,ticket);
 const current=()=>img.isConnected&&swaps.get(img)===ticket;
 const apply=src=>{
  if(!current()||img.getAttribute('src')===src)return;
  if(src===url&&putScenery(img,src))return;
  img.src=src
 };
 const attempt=async second=>{
  if(!current())return;
  if(await preload(url)){
   if(current()){apply(url);swaps.delete(img)}
  }else if(current()){
   if(!second){
    if(!img.naturalWidth&&fallback&&fallback!==url)preload(fallback).then(ok=>{if(ok&&!img.naturalWidth)apply(fallback)});
    setTimeout(()=>attempt(true),230)
   }else swaps.delete(img)
  }
 };
 attempt(false);return img
}
// Hold the last visible face while the exact replacement image decodes.
// The deadline belongs to the line, not the network. A late face is
// available for the next compatible line but never interrupts this one.
function loadFace(slot,current,url,ahead=false,retry=false){
 // A smile prepared for a reunion can also be the next line in
 // a first visit. Its decode still obeys the usual per-line deadline.
 const warm=takePortrait(url),img=warm||new Image();
 img.className=current.className;img.alt='';
 if(ahead&&!warm)img.fetchPriority='low';
 const face={url,img,decoded:false,missed:false};
 faces.set(slot,face);if(!warm)img.src=url;
 face.ready=img.decode().then(()=>face.decoded=true,()=>{
  // A speculative miss must not prevent a normal request on its page.
  if(ahead&&!retry&&faces.get(slot)===face){
   if(face.requested)face.retryable=true;else faces.delete(slot)
  }
  return false
 });
 return face
}
// Only Go uses individual expression files. Prepare exactly one already
// validated, adjacent page, never an unparsed stream fragment or a guessed
// branch. Its image stays detached; only changeFace can put it on screen.
export function prepareNextFace(scene){
 if(scene.id!=='go'||!active?.isConnected||previousEcho||shotCovered()||navigator.connection?.saveData)return;
 const p=scene.pages[scene.cursor],next=scene.pages[scene.cursor+1];
 if(previous!==p||!next||next.hidden||next.black||next.fullscreen||next.cg||next.shot||next.site!==p.site)return;
 if(portraitOf(byId.go,next,'other')!=='other'||next.fx?.some?.(f=>f?.name==='fade_to_black'||f?.name==='fade_from_black'))return;
 const slot=active.querySelector('.portraitSlot');
 if(!slot||slot.hidden||slot.dataset.role!=='other')return;
 const picture=slot.querySelector('.standingOther'),target=compactFace(next.emotion);
 if(!picture?.naturalWidth||picture.hidden||picture.getAttribute('src')===target)return;
 const current=compactFace(p.emotion),pending=faces.get(slot);
 // A held face is final for this line once reading starts. Only then can
 // another expression take its place in the one-slot preparation queue.
 if(pending ? !pending.landed||pending.url!==current : picture.getAttribute('src')!==current)return;
 // Retry only a failed speculative request consumed by this line. Reuse
 // one that is still in flight; never retry an unsuccessful second fetch.
 const retry=target===current;
 if(!retry||pending?.retryable)loadFace(slot,picture,target,true,retry)
}
function changeFace(slot,current,url,cycle){
 const pending=faces.get(slot);
 const face=pending?.url===url?pending:loadFace(slot,current,url);
 face.requested=true;
 if(!face.decoded)face.img.fetchPriority='auto';
 swaps.delete(current);
 // Keep the existing deadline. A delayed *paint* can still make the image
 // available before the first glyph. The one extra check belongs to that
 // frame, not to a network callback which could fire mid-sentence.
 function present(){
  if(!face.decoded||revision!==cycle||!current.isConnected||faces.get(slot)!==face)return false;
  current.replaceWith(face.img);faces.delete(slot);return true
 }
 const settled=waitForImage(face.ready,165).then(ok=>{
  if(ok)present();else face.missed=true
 });
 function finish(scene){
  if(!present()&&faces.get(slot)===face){
   face.landed=true;
   if(!face.retryable)face.ready.then(ok=>{
    if(!ok&&face.retryable&&revision===cycle&&faces.get(slot)===face)prepareNextFace(scene)
   })
  }
  prepareNextFace(scene)
 }
 return {settled,finish}
}
const canPlayMovie=()=>!document.hidden&&!active?.closest('[inert]');
function reel(slot,key,rate){
 const old=slot.querySelector('video');
 if(old&&old.dataset.cg!==key){old.pause();old.remove()}
 if(!Object.hasOwn(movies,key))return;
 let video=slot.querySelector('video');
 if(!video){
  const file=movies[key];
  video=document.createElement('video');video.dataset.cg=key;
  video.className='reel background';video.autoplay=canPlayMovie();video.loop=true;
  video.muted=true;video.defaultMuted=true;video.volume=0;video.playsInline=true;video.controls=false;
  video.setAttribute('aria-hidden','true');video.disablePictureInPicture=true;
  // The still below this layer is already the poster. Keep it visible
  // until a decoded movie frame exists, including when playback is denied.
  video.style.opacity='0';
  video.addEventListener('loadeddata',()=>{video.style.opacity=''},{once:true});
  for(const [ext,type] of [['mp4','video/mp4'],['webm','video/webm']]){
   const source=document.createElement('source');source.src='./media/'+file.base+'.'+ext;source.type=type;video.appendChild(source)
  }
  slot.appendChild(video);
  video.addEventListener('error',()=>{video.hidden=true});
  video.addEventListener('playing',()=>{video.hidden=false;video.style.opacity=''});
  if(canPlayMovie())video.play().catch(()=>{video.hidden=true})
 }
 const value=Number.isFinite(rate)?Math.max(.25,Math.min(rate,3)):1;
 if(video.playbackRate!==value)video.playbackRate=value;
}
export function pauseMovies(){
 active?.querySelectorAll('video').forEach(video=>video.pause())
}
export function resumeMovie(){
 if(!canPlayMovie())return;
 const frame=active?.querySelector('.cgMedia:not(.outgoing)');
 if(!frame||deferredCG.has(frame))return;
 const video=frame.querySelector('video');
 if(video?.paused&&video.isConnected)video.play().catch(()=>{})
}
function discardCG(frame){
 if(!frame)return;
 frame.querySelector('video')?.pause();frame.remove()
}
function addCGFrame(viewport){
 const frame=document.createElement('div');frame.className='cgMedia full';
 frame.innerHTML='<img class="cgStill background" alt="">';
 viewport.append(frame);return frame
}
// A named CG focus anchors the cover crop AND the zoom at the same spot.
// Cropping around the center first could cut the target out before zooming.
const lenses={
 wave:{face:[1.46,64,19],hand:[1.5,20,34]},
 runner:{face:[1.48,59,8],hand:[1.52,0,24]},
 doorway:{face:[1.5,61,10]},book:{face:[1.47,56,9],book:[1.62,29,69]},
 roast:{face:[1.47,60,9]},riverside:{lamp:[1.45,100,12]}
};
// The hand-marked bounds are authored on the original art. They are not
// scenario commands: on a wide screen they just keep that same focus in frame.
const focusBounds={
 wave:[609,1084,{face:[232,135,388,331],hand:[73,286,207,452]}],
 runner:[379,676,{face:[121,41,252,182],hand:[0,103,107,217]}],
 doorway:[379,676,{face:[126,48,238,191]}],
 book:[379,676,{face:[124,43,264,187],book:[66,339,176,505]}],
 roast:[379,676,{face:[122,45,247,194]}],
 riverside:[380,676,{lamp:[297,55,365,123]}]
};
function paintCGCamera(frame){
 const key=frame.dataset.focusAsset,focus=frame.dataset.focus;
 let [zoom,x,y]=lenses[key]?.[focus]||[1,50,50];
 const bounds=focusBounds[key],box=bounds?.[2][focus];
 const w=box?frame.offsetWidth:0,h=box?frame.offsetHeight:0;
 if(box&&h>0&&w>h){
  const [iw,ih]=bounds,[left,top,right,bottom]=box,margin=6,fit=Math.max(w/iw,h/ih);
  zoom=Math.max(1,Math.min(zoom,(w-2*margin)/((right-left)*fit),(h-2*margin)/((bottom-top)*fit)));
  const magnification=zoom*fit;
  // Moving the object-position and the transform origin together keeps the
  // CG covering the whole frame; only the crop shifts to retain the subject.
  const anchor=(size,source,lo,hi,original)=>{
   const travel=magnification*source-size;if(travel<.01)return original;
   const minimum=(magnification*hi-size+(hi<source?margin:0))/travel;
   const maximum=(magnification*lo-(lo>0?margin:0))/travel;
   return 100*Math.max(0,Math.min(1,Math.max(minimum,Math.min(maximum,original/100))))
  };
  x=anchor(w,iw,left,right,x);y=anchor(h,ih,top,bottom,y)
 }
 const anchor=x+'% '+y+'%',pictures=frame.querySelectorAll('.cgStill,.reel');
 frame.style.transform=zoom===1?'none':'scale('+zoom+')';frame.style.transformOrigin=anchor;
 for(const picture of pictures)picture.style.objectPosition=anchor;
 return {anchor,pictures}
}
const cameraOf=frame=>({transform:frame.style.transform||'none',transformOrigin:frame.style.transformOrigin||'50% 50%'});
function retargetCGCamera(frame){
 const motion=cgMotion.get(frame),{anchor}=paintCGCamera(frame);
 if(!motion||motion.camera.playState!=='running'&&!offstage.has(motion.camera))return;
 // The same animation clock and lock continue through a rotation. Change
 // only its destination so the last animated frame meets the new crop.
 motion.camera.effect?.setKeyframes?.([motion.cameraFrom,cameraOf(frame)]);
 for(const crop of motion.crops)crop.effect?.setKeyframes?.([{objectPosition:motion.cropFrom},{objectPosition:anchor}])
}
const paintedMovie=video=>!!video&&!video.hidden&&video.readyState>=2;
const nap=ms=>new Promise(done=>setTimeout(done,ms));
const stopping=()=>{
 revision++;
 for(const ticket of imageWindows)ticket.finish(false);
 for(const a of animations)a.cancel();animations=[]
};
export const stageBusy=()=>!!active?.classList.contains('transitioning');
function runFX(container,p,paintArt,old,leavingCG,backdropChanged){
 const art=container.querySelector('.sceneArt'),fx=container.querySelector('.direction'),shade=container.querySelector('.curtain');
 const previousZoom=Number(getComputedStyle(art).scale)||1;
 stopping();const cycle=revision;
 const isCurrent=()=>active===container&&revision===cycle;
 const effectsList=(p.fx||[]).slice(0,6);
 const duration=(q,fallback=550)=>Math.max(100,Math.min(4500,Number(q.ms)||fallback));
 const fades=effectsList.filter(q=>q.name==='fade_to_black'||q.name==='fade_from_black');
 const autoCut=!fades.length&&!!old&&!p.black&&(leavingCG||backdropChanged||!!old.fullscreen!==!!p.fullscreen);
 if(autoCut)fades.push({name:'fade_to_black',ms:340},{name:'fade_from_black',ms:420});
 container.classList.remove('transitioning');
 if(reduced()){
  art.style.scale='1';shade.style.opacity=p.black?'1':'0';return Promise.resolve(paintArt(null))
 }
 const animate=(target,from,to,ms,style={})=>{
  const frames=Array.isArray(from)?from:[from,to];
  const a=target.animate(frames,{duration:ms,easing:'ease-in-out',...style});
  animations.push(a);park(a);return a
 };
 const wait=a=>a?.finished.then(()=>isCurrent(),()=>false);
 const jobs=[];let curtainJob=null;
 if(fades.length){
  const showCuts=async()=>{
   let painted=false;
   let opacity=fades[0].name==='fade_from_black'||old?.black||old?.fullscreen?1:0;
   shade.style.opacity=String(opacity);
   const draw=async opaque=>{await paintArt(null,opaque);painted=true};
   if(!old||fades[0].name==='fade_from_black'){await draw(opacity===1);if(!isCurrent())return}
   for(const fade of fades){
    const target=fade.name==='fade_to_black'?1:0;
    const a=animate(shade,{opacity},{opacity:target},duration(fade),{fill:'forwards'});
    if(!await wait(a))return;
    shade.style.opacity=String(target);a.cancel();opacity=target;
    if(target===1&&!painted){
     // Swap under a fully opaque, separate curtain, even on a slow renderer.
     await nap(leavingCG?120:15);if(!isCurrent())return;await draw(true);if(!isCurrent())return;
     if(fades.length>1)await nap(leavingCG?160:15);
     if(!isCurrent())return
    }
   }
   if(!painted)await draw(false);
   shade.style.opacity=p.black?'1':'0';
  };
  curtainJob=showCuts();
 }else{
  shade.style.opacity=p.black?'1':'0';
  const a=paintArt(animate);if(a)jobs.push(typeof a.then==='function'?a:wait(a))
 }
 const playCues=()=>{
  const parts=[];
  if(p.black||p.fullscreen){art.style.scale='1';return parts}
  // Old slow zoom is background camera motion, not a reading lock. Hold the
  // frame on this line; drift back on the next. Individual scale composes
  // with a shake/tilt rather than fighting its transform animation.
  const zoom=effectsList.filter(q=>q.name==='slow_zoom').at(-1);
  const start=zoom?1:previousZoom,end=zoom?Math.max(1.01,Math.min(1.35,Number(zoom.scale)||1.08)):1;
  art.style.transformOrigin='50% 40%';art.style.scale=String(end);
  if(Math.abs(start-end)>.002)animate(art,{scale:String(start)},{scale:String(end)},zoom?Math.max(600,Math.min(8000,Number(zoom.ms)||3400)):420);
  const later=(target,frames,ms)=>parts.push(wait(animate(target,frames,null,ms)));
  for(const cue of effectsList){
   const {name}=cue;if(!effects.includes(name)||name==='fade_to_black'||name==='fade_from_black'||name==='slow_zoom')continue;
   const ms=duration(cue),power=Math.min(1.5,Math.max(.5,Number(cue.power)||1));
   if(name==='screen_shake'){later(art,[0,-1,1,-.8,.6,-.3,0].map(n=>({transform:'scale(1.04) translateX('+n*5*power+'px)'})),ms);continue}
   if(name==='impact_zoom'||name==='pulse'){
    const n=(name==='impact_zoom'?.14:.035)*power;
    later(art,[{transform:'scale(1)'},{transform:'scale('+(1+n)+')',offset:name==='impact_zoom'?.15:.66},{transform:'scale(1)'}],ms);
    continue
   }
   if(name==='tilt'){later(art,[{transform:'scale(1.08) rotate(-3deg)'},{transform:'none'}],ms);continue}
   const filters={blur:'blur(6px)',focus:'blur(3px) brightness(1.2)',color_grade:'sepia(.5) contrast(1.2)',desaturate:'grayscale(1)',chromatic_aberration:'contrast(1.35) saturate(2) hue-rotate(16deg)'};
   if(Object.hasOwn(filters,name)){later(art,[{filter:'none'},{filter:filters[name]},{filter:'none'}],ms);continue}
   fx.className='direction full cue-'+name;later(fx,[{opacity:0},{opacity:Math.min(1,.8*power)},{opacity:0}],ms)
  }
  return parts
 };
 // A flash or camera movement on the incoming scene must not finish unseen
 // behind the curtain. The action lock stays in place across both phases.
 if(curtainJob)jobs.push(curtainJob.then(()=>isCurrent()?Promise.allSettled(playCues()):null));
 else jobs.push(...playCues());
 if(jobs.length){
  container.classList.add('transitioning');
  return Promise.allSettled(jobs).then(()=>{if(isCurrent())container.classList.remove('transitioning')})
 }
 return Promise.resolve()
}
export function leave(){
 stopping();
 cgResize?.disconnect();cgResize=null;
 preparedStills.clear();
 for(const url of stillArt)assets.delete(url);
 // Detach the reusable picture before the old reader (and its prose)
 // goes away, so the small scenery cache cannot retain an entire screen.
 pauseMovies();active?.querySelector('.sceneBackground')?.remove();
 for(const img of scenery.values())if(active?.contains(img))img.remove();
 leadLoad?.img.remove();active=null;previous=null;previousEcho=false
}
function priorPortrait(s,c,otherwise){
 for(let i=s.scene.cursor-1;i>=0;i--){
  const p=s.scene.pages[i];
  const role=portraitOf(c,p,'unknown');
  if(role!=='unknown')return role
 }
 return otherwise
}
// The last packet adds controls; it doesn't replace the line being read.
// Preserve both real input targets from pointerdown to click. Replacing them
// can drop the click entirely or turn a reveal into an accidental advance.
function finishStreamUI(ui,html){
 const fresh=document.createElement('template');fresh.innerHTML=html;
 const content=fresh.content,picks=content.querySelector('.pickDock');
 ui.querySelector('.top').replaceWith(content.querySelector('.top'));
 ui.querySelector('.lineEnd').replaceWith(content.querySelector('.lineEnd'));
 if(!picks)return;
 const paper=ui.querySelector('.storyWindow'),surface=ui.querySelector('.touchNext');
 paper.removeAttribute('data-advance');paper.classList.add('hasPick');
 picks.inert=ui.parentElement.classList.contains('spelling');
 if(picks.inert){
  surface.classList.add('typingPad');surface.setAttribute('aria-label','この文を最後まで表示')
 }else surface.remove();
 paper.after(picks)
}
export function paint(stage,s,v,html){
 const id=s.scene.id,p=s.scene.pages[s.scene.cursor],c=byId[id],echo=!!v.echo;
 if(!active?.isConnected||active.dataset.id!==id){
  leave();prepare(id);
  stage.innerHTML='<div class="novel full encounterView"><div class="sceneArt full"><img class="sceneBackground background" alt=""><div class="portraitSlot" aria-hidden="true" hidden><i class="standingLead" hidden></i><img class="standingOther" alt="" hidden></div><div class="cgViewport full" hidden><div class="cgMedia full" data-focus="full"><img class="cgStill background" alt=""></div></div></div><div class="direction full"></div><div class="curtain full" aria-hidden="true"></div><div class="sceneUI full"></div></div>';
  active=stage.firstElementChild;active.dataset.id=id;
  if(typeof ResizeObserver==='function'){
   const panel=active;
   cgResize=new ResizeObserver(()=>{
    if(panel!==active)return;
    const frame=panel.querySelector('.cgViewport:not([hidden]) .cgMedia:not(.outgoing)');
    if(frame&&(frame.dataset.focus!=='full'||cgMotion.has(frame)))retargetCGCamera(frame)
   });
   cgResize.observe(panel)
  }
  // This is the exact element whose bytes were decoded, not another CSS
  // consumer that can re-request them after the participant starts speaking.
  active.querySelector('.standingLead').append(leadLoad.img);
 }
 active.classList.toggle('noUI',!!v.hidden);
 const art=active.querySelector('.sceneArt'),ui=active.querySelector('.sceneUI');let ready=null;
 const samePage=previous===p&&previousEcho===echo;
 if(samePage&&!echo&&!v.pending&&!v.writing&&ui.querySelector('.inlineWait')){
  finishStreamUI(ui,html);return null
 }
 const keepFrame=samePage&&active.classList.contains('sceneBeat')&&ui.querySelector('.storyWindow.sameVoice');
 if(previous!==p||previousEcho!==echo){
  const slot=art.querySelector('.portraitSlot'),lead=slot.querySelector('.standingLead'),other=slot.querySelector('.standingOther');
  const bg=art.querySelector('.sceneBackground'),cgViewport=art.querySelector('.cgViewport');
  const medium=cgViewport.querySelector('.cgMedia:not(.outgoing)');
  const knownCG=Object.hasOwn(c.art,p.cg)?p.cg:'',dream=id==='dai'&&p.shot==='daydream';
  const cg=p.black||p.fullscreen?'':dream?'daydream':knownCG;
  const clip=Object.hasOwn(movies,cg)?cg:'';
  const poster=clip?movies[clip].poster:cg?dream?'booth':stills[cg]:'';
  const scope=lenses[cg];
  const focus=scope&&Object.hasOwn(scope,p.focus)?p.focus:'full';
  const before=['establish','notice'].includes(p.shot);
  const role=before?'':echo?'lead':portraitOf(c,p,priorPortrait(s,c,art.dataset.person??'other'));
  const shown=p.black||p.fullscreen||cg||before||role==='lead'&&p.leadHidden&&!echo||role==='other'&&p.hidden?'':role;
  const oldCG=art.dataset.cg||'',oldFocus=medium.dataset.focus,oldRole=slot.dataset.role||'';
  const page={scene:s.scene,cursor:s.scene.cursor},waiting=cg&&cg===oldCG?deferredCG.get(medium):null;
  const canShowCG=()=>!!medium.querySelector('img')?.naturalWidth||paintedMovie(medium.querySelector('video'));
  const recoverCG=!!waiting&&(waiting.scene!==page.scene||waiting.cursor!==page.cursor)&&canShowCG();
  const keepCG=waiting&&!recoverCG;
  const expression=leadFaces.includes(p.leadEmotion)?p.leadEmotion:'neutral';
  const backdrop=id==='go'&&p.site===c.sites[1]?'./media/bench.webp':locationArt(c);
  // The visible image, not the authored line or expression, defines a new setting.
  const shot=p.black?'black':p.fullscreen?'full':cg?'cg:'+cg:'bg:'+backdrop;
  const bgReady=image=>image?.complete&&image.naturalWidth>0&&image.getAttribute('src')===backdrop;
  const deferred=art.dataset.deferredBackdrop===backdrop;
  const recover=deferred&&previous!==p&&!p.black&&!p.fullscreen&&bgReady(bg)&&(!cg||oldCG!==cg||keepCG);
  const keepFallback=deferred&&!recover;
  if(!keepFallback)delete art.dataset.deferredBackdrop;
  const oldShot=art.dataset.setting||'',cut=shot!==oldShot||recover||recoverCG;
  const backdropChanged=cut&&oldShot.startsWith('bg:')&&shot.startsWith('bg:');
  const scriptedCut=previous!==p&&(p.fx||[]).some(q=>q.name==='fade_to_black'||q.name==='fade_from_black');
  art.dataset.setting=shot;
  const subject=id==='go'?compactFace(p.emotion):partner(c);
  const deferredOther=shown==='other'&&other.dataset.deferred===subject&&!other.naturalWidth;
  const enteringOther=shown==='other'&&!deferredOther&&(!other.naturalWidth||other.hidden&&!oldRole);
  const wasLateLead=lead.dataset.deferred===leadArt;
  const deferredLead=shown==='lead'&&wasLateLead&&!leadLoad.decoded;
  const enteringLead=shown==='lead'&&!deferredLead&&(!leadLoad.decoded||wasLateLead);
  const incomingActor=enteringOther||enteringLead,waitingActor=incomingActor||deferredOther||deferredLead;
  const newFace=shown==='other'&&oldRole==='other'&&other.naturalWidth&&other.getAttribute('src')!==subject;
  const candidate=faces.get(slot);
  // A tap may arrive before a failed preload can be rearmed for this line.
  if(candidate?.retryable)faces.delete(slot);
  const awaitFace=newFace&&(candidate?.retryable||candidate?.url!==subject||!candidate.missed||candidate.decoded);
  if(!newFace)faces.delete(slot);
  if(!p.black&&!p.fullscreen)preload(backdrop);
  // Consecutive lines can reuse the visible, decoded face. In a cold
  // cache, preloading this same bitmap would request it a second time.
  if(shown==='other'&&!waitingActor&&!newFace&&other.getAttribute('src')!==subject)preload(subject);
  const posterURL=poster?'./media/'+poster+'.webp':'';
  if(posterURL)preload(posterURL);
  if(id==='dai'&&s.scene.actions.includes('一緒に店まで歩く'))preload(boothArt);
  let faceReadiness=null,restoreActor=null,restoreCG=null;
  const switchImage=(animate,opaque=false)=>{
   const expected=[];
   const decode=img=>img.decode().then(()=>true,()=>false);
   // Retry a failed speculative request once inside its original
   // entrance window. WebKit can reject a retry before the original
   // error event. Don't restart a slow download or interrupt a line.
   const preparedImage=(img,url,eligible)=>decode(img).then(ok=>{
    if(ok||!eligible?.()||!img.complete||img.naturalWidth)return ok;
    return new Promise(resolve=>requestAnimationFrame(resolve)).then(()=>{
     if(!eligible())return false;
     img.dataset.retried=url;img.removeAttribute('src');img.src=url;
     return decode(img)
    })
   });
   const place=(img,url,fallback='',needed=true)=>{
    const next=swap(img,url,fallback,opaque);
    if(opaque&&needed)expected.push(decode(next))
   };
   active.classList.toggle('fullPage',!!p.fullscreen);
   art.className='sceneArt full '+id+(p.black?' stageBlack':'')+(p.fullscreen?' stageFullscreen':'')+
    (keepFallback&&!p.black&&!p.fullscreen?' backdropFallback':'');
   art.dataset.shot=dream?'daydream':before?p.shot:cg?'cg':'meeting';
   art.dataset.person=role;art.dataset.cg=cg;art.dataset.layout=shown&&!waitingActor?shown+'-only':'empty';
   // The scenery remains behind a CG, so CG entrances/decode delays cannot
   // flash a bare stage. It is separately masked while black or full-screen.
   bg.hidden=!!(p.black||p.fullscreen||keepFallback);
   // While the bench is on the CG layer, leave the previous scenery
   // underneath. The exit cut moves it back before revealing the actor.
   if(!p.black&&!p.fullscreen&&(!clip||posterURL!==backdrop))
    place(bg,backdrop,'./media/bridge.webp',!cg&&!keepFallback);
   slot.hidden=!shown||waitingActor;slot.dataset.role=waitingActor?'':shown;
   lead.hidden=shown!=='lead'||waitingActor;lead.className='standingLead face-'+expression;
   other.hidden=shown!=='other'||waitingActor;
   let actorReady;
   // Permit a short decode window only at the portrait's first appearance.
   // An overdue image remains masked until another compatible page.
   const token=revision;
   const current=node=>node.isConnected&&token===revision;
   function reveal(node,key,load){
    // A restored scene does not have a preceding walk or establishing
    // panel to prefetch its actor. Allow a little decoding time beyond
    // the backdrop, but don't hold an unusable request indefinitely.
    const show=()=>{
     delete node.dataset.deferred;delete node.dataset.retried;
     node.hidden=false;slot.hidden=false;slot.dataset.role=shown;art.dataset.layout=shown+'-only'
    };
    return waitForImage(load,oldShot?620:restoredActorBudget).then(ok=>{
     if(!current(node))return;
     if(!ok){
      node.dataset.deferred=key;
      // A fresh restore has no preceding shot to load its speaker. An
      // already requested portrait may still finish in the silent beat.
      // Remember only readiness; never reveal from the async callback.
      if(!oldShot&&!scriptedCut){
       let decoded=false;
       load.then(ready=>{decoded=ready},()=>{});
       restoreActor=()=>{
        if(!decoded||!current(node)||node.dataset.deferred!==key)return false;
        show();return true
       }
      }
      return
     }
     show();
     if(animate&&oldRole!==shown)return animate(slot,{opacity:0},{opacity:1},160).finished.catch(()=>{})
    })
   }
   if(enteringOther){
    const src=other.dataset.deferred===subject&&other.naturalWidth?other.getAttribute('src'):subject;
    const prepared=takePortrait(src);
    const img=prepared||swap(other,src,'',true);
    if(prepared){
     swaps.delete(other);img.alt='';img.className=other.className;img.hidden=true;
     other.replaceWith(img)
    }
    const load=preparedImage(img,src,prepared&&(()=>current(img)&&!img.dataset.deferred)).then(ok=>{
     const fallback=partner(c);
     if(ok||!current(img)||fallback===subject)return ok;
     img.src=fallback;return decode(img)
    });
    actorReady=reveal(img,subject,load)
   }else if(enteringLead)actorReady=reveal(lead,leadArt,loadLead());
   else if(deferredLead&&leadLoad.failed&&!lead.dataset.retried){
    lead.dataset.retried=leadArt;loadLead(true)
   }else if(deferredOther&&other.complete&&other.dataset.retried!==subject){
    // Retry a failed request once in the background; don't restart a stall.
    swap(other,subject,'',true).dataset.retried=subject
   }else if(newFace&&!opaque){
    if(awaitFace){
     faceReadiness=changeFace(slot,other,subject,token);
     actorReady=faceReadiness.settled
    }
   }else if(!other.hidden){faces.delete(slot);place(other,subject,partner(c))}
   cgViewport.hidden=!cg;
   cgViewport.querySelectorAll('.outgoing').forEach(discardCG);
   let now=medium,cameraFrom,cropFrom,outgoing=null;
   if(animate&&cg&&oldCG===cg&&!waiting&&oldFocus!==focus){
    cameraFrom=cameraOf(now);
    cropFrom=now.querySelector('.cgStill').style.objectPosition||'50% 50%';
   }
   if(animate&&cg&&oldCG&&oldCG!==cg){
    // Like the old reader: keep the old CG (and its playing video) opaque
    // under the incoming one. Same-CG focus/rate never replaces its node.
    outgoing=medium;outgoing.classList.add('outgoing');
    now=addCGFrame(cgViewport)
   }
   // A delayed CG stays behind the usable backdrop. A frame that did
   // not make its own pre-text beat waits for the next compatible page.
   now.style.opacity=keepCG?'0':'1';
   if(keepCG)deferredCG.set(now,page);else deferredCG.delete(now);
   now.dataset.focus=focus;now.dataset.focusAsset=cg;
   let still=now.querySelector('.cgStill');
   const incoming=clip?scenery.get(posterURL):preparedStills.get(posterURL);
   const onStage=incoming===bg&&!bg.hidden&&bg.complete&&bg.naturalWidth>0;
   if(incoming&&(!incoming.isConnected||incoming===still||incoming===bg))
    still=movePicture(still,incoming);
   else if(posterURL)still=swap(still,posterURL,'',opaque||oldCG!==cg);
   reel(now,clip,p.rate);
   const {anchor,pictures:framed}=paintCGCamera(now);
   if(cg&&(oldCG!==cg||recoverCG)){
    const token=revision,video=now.querySelector('video'),delay=opaque?450:650;
    if(!onStage)now.style.opacity='0';
    const release=()=>discardCG(outgoing);
    const image=onStage?Promise.resolve(true):incoming===still?preparedImage(still,posterURL,()=>current(still)&&!deferredCG.has(now)):decode(still);
    const show=()=>{
     if(still.naturalWidth){
      if(stillArt.has(posterURL))preparedStills.set(posterURL,still);
      else if(clip&&!scenery.has(posterURL))rememberScenery(posterURL,still);
      assets.set(posterURL,Promise.resolve(true))
     }
     deferredCG.delete(now);now.style.opacity='1';resumeMovie()
    };
    return waitForImage(image,delay,video).then(ok=>{
     if(!now.isConnected||token!==revision){release();return}
     if(!ok){
      deferredCG.set(now,page);video?.pause();release();
      // A poster can finish between the short CG dissolve budget and
      // the start of the line. Do not reload it or pop it into a sentence.
      if(!scriptedCut){
       let decoded=false;
       image.then(ready=>{decoded=ready});
       restoreCG=()=>{
        if(!now.isConnected||token!==revision||deferredCG.get(now)!==page||
          !decoded&&!paintedMovie(video))return;
        show();return now
       }
      }
      return
     }
     show();
     if(!animate||onStage){release();return}
     return animate(now,{opacity:0},{opacity:1},500).finished.then(release,release)
    })
   }
   if(opaque&&expected.length){
    const pictures=Promise.race([Promise.allSettled(expected),nap(450)]);
    return actorReady?Promise.allSettled([pictures,actorReady]):pictures
   }
   if(actorReady)return actorReady;
   if(!animate)return null;
   if(cameraFrom){
    const camera=animate(now,cameraFrom,cameraOf(now),900);
    const crops=[...framed].map(picture=>animate(picture,{objectPosition:cropFrom},{objectPosition:anchor},900));
    const motion={camera,crops,cameraFrom,cropFrom};cgMotion.set(now,motion);
    return Promise.allSettled([camera,...crops].map(animation=>animation.finished)).then(()=>{
     if(cgMotion.get(now)===motion)cgMotion.delete(now)
    })
   }
   if(shown&&!waitingActor&&oldRole!==shown)return animate(slot,{opacity:0},{opacity:1},160);
   return null
  };
  const effectsDone=runFX(active,previous===p?{...p,fx:[]}:p,switchImage,previous,!!oldCG&&!cg,backdropChanged);
  // A real reframe is also something to see before the next line. Do not
  // delay on an unchanged crop, a portrait expression, or a slow zoom cue.
  const reframed=previous!==p&&cg===oldCG&&!!cg&&!waiting&&oldFocus!==focus;
  // A preloaded protagonist still needs the same entrance beat as a
  // late image. Keep ordinary speaker changes and the player's echo quick.
  const warmLead=shown==='lead'&&!oldRole&&!waitingActor&&!echo&&!p.fx?.length;
  // Ordinary handoffs already have a brief portrait fade. Let the first
  // glyph follow that fade, without adding the longer establishing beat.
  const handoff=shown&&oldRole&&!waitingActor&&shown!==oldRole&&!echo&&!p.fx?.length&&!reduced();
  if(cut||scriptedCut){
   const asset=posterURL||(p.black||p.fullscreen?'':backdrop);
   const picture=asset?waitForImage(preload(asset),arrivalBudget):null;
   // Await the curtain and any already-started dissolve. Only asset loading
   // is bounded; an authored visual transition still gets to finish first.
   const token=revision;
   const settled=Promise.allSettled([effectsDone,picture]).then(async()=>{
    const cgFrame=art.querySelector('.cgMedia:not(.outgoing)');
    if((!cg||deferredCG.has(cgFrame))&&!p.black&&!p.fullscreen&&!keepFallback&&token===revision&&art.isConnected){
     const image=art.querySelector('.sceneBackground');
     if(!bgReady(image)&&image.getAttribute('src')===backdrop){
      await waitForImage(image.decode(),175)
     }
     // If the connection is stalled, settle on the soft backdrop. A later
     // successful decode can still land in the quiet beat. After the
     // reader starts, stage it on the next page, never mid-sentence.
     if(!bgReady(image)&&token===revision&&art.isConnected){
      image.hidden=true;art.dataset.deferredBackdrop=backdrop;art.classList.add('backdropFallback')
     }
    }
    const moving=art.querySelector('.cgMedia:not(.outgoing)')?.getAnimations()||[];
    return Promise.allSettled(moving.map(animation=>animation.finished))
   });
   // This callback is polled only while the current page is visible,
   // uncovered and still waiting for its first glyph. Do not reserve a
   // second network timeout, or interrupt an authored CG/black transition.
   const refreshPicture=!p.black&&!p.fullscreen&&(!keepFallback||cg)?()=>{
    if(token!==revision||!art.isConnected)return false;
    let changed=false;
    const reveal=layer=>{
     changed=true;
     if(reduced())return;
     const a=layer.animate([{opacity:0},{opacity:1}],{duration:135,easing:'ease-out'});
     animations.push(a);park(a)
    };
    if(cg){
     const frame=restoreCG?.();
     if(frame){restoreCG=null;reveal(frame)}
     return changed
    }
    if(art.dataset.deferredBackdrop===backdrop){
     const current=art.querySelector('.sceneBackground');
     if(bgReady(current)){
      delete art.dataset.deferredBackdrop;current.hidden=false;
      art.classList.remove('backdropFallback');reveal(current)
     }
    }
    if(restoreActor?.()){restoreActor=null;reveal(slot)}
    return changed
   }:null;
   ready={settled,reframeOnly:false,refreshPicture}
  }else if(reframed||incomingActor||warmLead)ready={settled:effectsDone,reframeOnly:true};
  // A same-speaker picture may gate the very first glyph, but a
  // non-cut authored cue keeps its established text and tap behavior.
  else if(faceReadiness||handoff)ready={
   settled:faceReadiness?.settled||effectsDone,faceOnly:true,
   beforeRead:faceReadiness&&(()=>faceReadiness.finish(page.scene)),
   sameVoice:!!faceReadiness&&!echo&&!previousEcho&&p.speaker&&
    previous?.speaker===p.speaker&&previous.kind===p.kind&&previous.to===p.to
  };
  if(id==='go'&&shown==='other'&&!echo){
   const token=revision;
   effectsDone.then(()=>{if(token===revision)prepareNextFace(page.scene)})
  }
  previous=p;previousEcho=echo
 }
 ui.innerHTML=html;
 if(ready?.sameVoice||keepFrame)ui.querySelector('.storyWindow')?.classList.add('sameVoice');
 return ready;
}
