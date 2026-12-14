import {byId} from './story.js?v=8';
import {effects,movies,leadFaces} from './scene.js?v=8';
const assets=new Map(),swaps=new WeakMap();
let active=null,previous=null,animations=[],curtainTimer=0;
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function preload(url){
 if(!assets.has(url)){
  const img=new Image();
  img.src=url;
  const decode=img.decode().then(()=>true,()=>{
   if(assets.get(url)===decode)assets.delete(url);
   return false
  });
  assets.set(url,decode)
 }
 return assets.get(url)
}
const compactFace=key=>'./media/go-'+(byId.go.faces.includes(key)?key:'neutral')+'.webp';
const partner=c=>c.id==='go'?compactFace('neutral'):'./media/'+c.id+'-sprite.webp';
const locationArt=c=>c.id==='go'?'./media/bridge.webp':'./media/'+c.id+'-place.webp';
const hero='lead-stage';
export function prepare(id){
 const c=byId[id];if(!c)return;
 for(const url of ['./media/'+hero+'.webp',locationArt(c),partner(c)])preload(url);
 if(id==='go'){preload('./media/bench.webp');preload(compactFace('smile'))}
}
function swap(img,url,fallback=''){
 if(swaps.get(img)?.url===url)return;
 if(img.getAttribute('src')===url&&img.complete&&img.naturalWidth)return;
 const ticket={url};swaps.set(img,ticket);
 const current=()=>img.isConnected&&swaps.get(img)===ticket;
 const apply=src=>{if(current()&&img.getAttribute('src')!==src)img.src=src};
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
 attempt(false);
}
function reel(slot,key,rate){
 const old=slot.querySelector('video');
 if(old&&old.dataset.cg!==key){old.pause();old.remove()}
 if(!Object.hasOwn(movies,key))return;
 let video=slot.querySelector('video');
 if(!video){
  const file=movies[key];
  video=document.createElement('video');video.dataset.cg=key;
  video.className='reel background';video.autoplay=true;video.loop=true;
  video.muted=true;video.defaultMuted=true;video.playsInline=true;video.controls=false;
  video.setAttribute('aria-hidden','true');video.disablePictureInPicture=true;
  video.poster='./media/'+file.poster+'.webp';
  for(const [ext,type] of [['mp4','video/mp4'],['webm','video/webm']]){
   const source=document.createElement('source');source.src='./media/'+file.base+'.'+ext;source.type=type;video.appendChild(source)
  }
  slot.appendChild(video);
  video.addEventListener('error',()=>{video.hidden=true});
  video.addEventListener('playing',()=>{video.hidden=false});
  video.play().catch(()=>{video.hidden=true})
 }
 const value=Number.isFinite(rate)?Math.max(.25,Math.min(rate,3)):1;
 if(video.playbackRate!==value)video.playbackRate=value;
}
export function resumeMovie(){
 const video=active?.querySelector('video');if(video?.paused&&video.isConnected)video.play().catch(()=>{})
}
function runFX(container,p,switchImage){
 clearTimeout(curtainTimer);
 for(const animation of animations)animation.cancel();animations=[];
 const art=container.querySelector('.sceneArt'),fx=container.querySelector('.direction'),shade=container.querySelector('.curtain');
 shade.style.opacity=p.black?'1':'0';
 if(reduced()){switchImage();return}
 const animate=(target,frames,ms,delay=0)=>{
  animations.push(target.animate(frames,{duration:ms,easing:'ease-in-out',delay,fill:delay?'backwards':'none'}));
 };
 // Cut to the new background only while the curtain is opaque.
 const fades=(p.fx||[]).slice(0,6).filter(q=>q.name==='fade_to_black'||q.name==='fade_from_black');
 const length=q=>Math.max(100,Math.min(4500,Number(q.ms)||550));
 if(fades.length){
  let total=0,cut=0;
  const track=[{opacity:fades[0].name==='fade_to_black'?0:1,offset:0}];
  for(const q of fades){
   total+=length(q);
   const dark=q.name==='fade_to_black';
   track.push({opacity:dark?1:0,offset:total});
   if(dark&&!cut)cut=total
  }
  for(const point of track){point.offset/=total;point.easing='ease-in-out'}
  animations.push(shade.animate(track,{duration:total,easing:'linear'}));
  if(cut&&previous)curtainTimer=setTimeout(switchImage,cut);
  else switchImage();
 }else switchImage();
 for(const cue of (p.fx||[]).slice(0,6)){
  const {name}=cue;if(!effects.includes(name))continue;
  const ms=Math.min(4500,Math.max(100,Number(cue.ms)||550)),power=Math.min(1.5,Math.max(.5,Number(cue.power)||1));
  if(name==='fade_to_black'||name==='fade_from_black')continue;
  if(name==='screen_shake'){animate(art,[0,-1,1,-.8,.6,-.3,0].map(n=>({transform:'scale(1.04) translateX('+n*5*power+'px)'})),ms);continue}
  if(name==='slow_zoom'||name==='impact_zoom'||name==='pulse'){
   const n=name==='slow_zoom'?Math.max(.01,Math.min(.35,(Number(cue.scale)||1.08)-1)):(name==='impact_zoom'?.14:.035)*power;
   animate(art,[{transform:'scale(1)'},{transform:'scale('+(1+n)+')',offset:name==='impact_zoom'?.15:.66},{transform:'scale(1)'}],ms);continue
  }
  if(name==='tilt'){animate(art,[{transform:'scale(1.08) rotate(-3deg)'},{transform:'none'}],ms);continue}
  const filters={blur:'blur(6px)',focus:'blur(3px) brightness(1.2)',color_grade:'sepia(.5) contrast(1.2)',desaturate:'grayscale(1)',chromatic_aberration:'contrast(1.35) saturate(2) hue-rotate(16deg)'};
  if(Object.hasOwn(filters,name)){animate(art,[{filter:'none'},{filter:filters[name]},{filter:'none'}],ms);continue}
  fx.className='direction full cue-'+name;animate(fx,[{opacity:0},{opacity:Math.min(1,.8*power)},{opacity:0}],ms);
 }
}
export function leave(){
 clearTimeout(curtainTimer);
 active?.querySelector('video')?.pause();active=null;previous=null;for(const a of animations)a.cancel();animations=[]
}
export function paint(stage,s,v,html){
 const id=s.scene.id,p=s.scene.pages[s.scene.cursor],c=byId[id];
 if(!active?.isConnected||active.dataset.id!==id){
  leave();prepare(id);
  stage.innerHTML='<div class="novel full encounterView"><div class="sceneArt full"><img class="background" alt=""><img class="actor" alt=""><i class="overShoulder" aria-hidden="true"></i><i class="leadReaction" aria-hidden="true"></i><i class="leadStage" aria-hidden="true" hidden></i></div><div class="direction full"></div><div class="curtain full"></div><div class="sceneUI full"></div></div>';
  active=stage.firstElementChild;active.dataset.id=id;
 }
 active.classList.toggle('noUI',!!v.hidden);
 const art=active.querySelector('.sceneArt'),ui=active.querySelector('.sceneUI');
 const actor=art.querySelector('.actor'),bg=art.querySelector('.background');
 if(previous!==p){
  const movie=Object.hasOwn(movies,p.cg)&&Object.hasOwn(c.art,p.cg)?p.cg:'';
  const focus=p.cg&&c.art[p.cg]?.includes(p.focus)?p.focus:'full';
  const pos=['left','center','right'].includes(p.position)?p.position:'right';
  const wish=id==='dai'&&p.shot==='daydream';
  const before=['establish','notice'].includes(p.shot);
  const vintage=['shoulder','reverse'].includes(p.shot);
  const duet=!vintage&&!wish&&!p.cg&&!p.fullscreen;
  const cut=wish?'daydream':vintage?p.shot:before?p.shot:duet?'duet':'straight';
  const expression=leadFaces.includes(p.leadEmotion)?p.leadEmotion:'neutral';
  const backdrop=id==='go'&&(p.site===c.sites[1]||movie)?'./media/bench.webp':locationArt(c);
  const subject=id==='go'?compactFace(p.emotion):wish?'./media/booth.webp':duet?partner(c):'./media/'+id+'.webp';
  const showLead=duet&&!before&&!p.leadHidden,showPartner=!before&&!p.hidden&&!movie;
  preload(backdrop);if(showPartner)preload(subject);
  if(id==='dai'&&s.scene.actions.includes('一緒に店まで歩く'))preload('./media/booth.webp');
  const switchImage=()=>{
   art.dataset.arrival=['reverse','daydream'].includes(art.dataset.shot)?'answer':'';
   art.dataset.shot=cut;
   art.querySelector('.leadReaction').className='leadReaction face-'+expression;
   const lead=art.querySelector('.leadStage');
   lead.hidden=!showLead;lead.className='leadStage face-'+expression;
   art.className='sceneArt full '+id+' focus-'+focus+' pos-'+pos+(duet?' duet':'')+(!showPartner?' noActor':'');
   art.dataset.face=expression;
   art.dataset.layout=showLead&&showPartner?'paired':showLead?'lead-only':showPartner?'partner-only':'empty';
   art.dataset.voice=p.speaker==='主人公'?'lead':p.speaker===c.name?'other':'narrator';
   bg.hidden=id!=='go'&&!duet;
   if(!bg.hidden)swap(bg,backdrop,'./media/bridge.webp');
   if(showPartner)swap(actor,subject,id==='go'?partner(c):wish?'./media/'+id+'.webp':'');
   reel(art,movie,p.rate);
  };
  runFX(active,p,switchImage);previous=p
 }
 active.classList.toggle('fullPage',!!p.fullscreen);
 ui.innerHTML=html;
}
