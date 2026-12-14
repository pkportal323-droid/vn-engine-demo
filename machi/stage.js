import {byId} from './story.js?v=6';
import {effects,movies,leadFaces} from './scene.js?v=6';
const assets=new Map();
let active=null,previous=null,animations=[],curtainTimer=0;
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function preload(url){
 if(!assets.has(url)){
  const img=new Image();
  img.src=url;
  assets.set(url,img.decode().then(()=>true,()=>false))
 }
 return assets.get(url)
}
const faceUrl=key=>'../assets/chara/raizo_'+(byId.go.faces.includes(key)?key:'neutral')+'.png';
export function prepare(id){
 preload('./media/lead.webp');
 preload('./media/shoulder.webp');
 if(id==='go'){
  for(const key of byId.go.faces)preload(faceUrl(key));
  for(const bg of ['bench','bridge'])preload('./media/'+bg+'.webp');
 }else if(Object.hasOwn(byId,id))preload('./media/'+id+'.webp')
}
function swap(img,url){
 if(img.dataset.want===url)return;
 img.dataset.want=url;
 // Never clear the current image while its replacement is decoding.
 if(!img.getAttribute('src'))img.src=url;
 else preload(url).then(ok=>{if(ok&&img.isConnected&&img.dataset.want===url)img.src=url});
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
  stage.innerHTML='<div class="novel full encounterView"><div class="sceneArt full"><img class="background" alt=""><img class="actor" alt=""><i class="overShoulder" aria-hidden="true"></i><i class="leadReaction" aria-hidden="true"></i></div><div class="direction full"></div><div class="curtain full"></div><div class="sceneUI full"></div></div>';
  active=stage.firstElementChild;active.dataset.id=id;
 }
 active.classList.toggle('noUI',!!v.hidden);
 const art=active.querySelector('.sceneArt'),ui=active.querySelector('.sceneUI');
 const actor=art.querySelector('.actor'),bg=art.querySelector('.background');
 if(previous!==p){
  const movie=Object.hasOwn(movies,p.cg)&&Object.hasOwn(c.art,p.cg)?p.cg:'';
  const focus=p.cg&&c.art[p.cg]?.includes(p.focus)?p.focus:'full';
  const pos=['left','right'].includes(p.position)?p.position:'center';
  const wish=id==='dai'&&p.shot==='daydream';
  const cut=wish?'daydream':['shoulder','reverse'].includes(p.shot)?p.shot:'straight';
  if(id==='dai'&&s.scene.actions.includes('一緒に店まで歩く'))preload('./media/booth.webp');
  const expression=leadFaces.includes(p.leadEmotion)?p.leadEmotion:'neutral';
  const switchImage=()=>{
  art.dataset.arrival=['reverse','daydream'].includes(art.dataset.shot)?'answer':'';
  art.dataset.shot=cut;
  art.querySelector('.leadReaction').className='leadReaction face-'+expression;
  art.className='sceneArt full '+id+' focus-'+focus+' pos-'+pos+(movie||p.hidden?' noActor':'');
  if(id==='go'){
   swap(bg,'./media/'+(p.site===c.sites[1]||movie?'bench':'bridge')+'.webp');swap(actor,faceUrl(p.emotion));
  }else{bg.hidden=true;swap(actor,'./media/'+(wish?'booth':id)+'.webp')}
  reel(art,movie,p.rate);
  };
  runFX(active,p,switchImage);previous=p
 }
 active.classList.toggle('fullPage',!!p.fullscreen);
 ui.innerHTML=html;
}
