import {graphemes} from './letters.js?v=10';
// Streaming subset of the original scene language. No eval or script routing.
export const leadFaces=['neutral','smile','serious','embarrassed','flustered','angry'];
// V9 saved the surface state but not its active actor. Restore only the
// visible role from saved pages; neither this nor visual state is wire history.
export function savedVisual(c,scene){
 const base=scene.visual||scene.pages.at(-1)||{};
 if(portraitRoles.includes(base.portrait))return base;
 const roles=scene.pages.map(p=>portraitOf(c,p)).filter(Boolean);
 const seenLead=roles.includes('lead'),seenOther=roles.includes('other');
 const role=roles.slice().reverse().find(r=>r==='lead'?!base.leadHidden:!base.hidden)||'';
 return {...base,portrait:role,leadVisible:base.leadVisible||seenLead,otherVisible:base.otherVisible||seenOther}
}
const isLead=who=>['主人公','俺','自分','あなた','player','me'].includes(who);
export const effects=['fade_from_black','fade_to_black','flash','screen_shake','blur','vignette','letterbox','color_grade','focus','pulse','slow_zoom','impact_zoom','tilt','desaturate','chromatic_aberration','film_grain','rain_streaks','spotlight'];
// Time-free cues authored for the original reader keep their pace.
const cueDurations={flash:360,screen_shake:440,slow_zoom:3400};
export const movies={riverside:{poster:'bench',base:'riverside'}};
export const stills={wave:'dai',runner:'haru',doorway:'shu',book:'yu',roast:'sei'};
const portraitRoles=['','lead','other'];
export function portraitOf(c,p,otherwise=''){
 if(portraitRoles.includes(p.portrait))return p.portrait;
 if(isLead(p.speaker))return 'lead';
 if(p.speaker===c.name)return 'other';
 if(p.hidden&&p.leadHidden)return '';
 return otherwise
}
const unquote=s=>s.trim().replace(/^"([\s\S]*)"$/u,'$1').replace(/^「([\s\S]*)」$/u,'$1').replace(/^“([\s\S]*)”$/u,'$1').trim();
const forbidden=/[<>\[\]]/;
// Kinsoku is applied at page boundaries; CSS still handles line breaks.
const opening=/^[「『（【《〈〔｛“‘(]/u;
const trailing=/^[。、，．：；！？?!,.:;」』）】》〉〕｝”’ー〜ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ]/u;
const joined=/^[…‥―—]/u;
function boundary(chars,n){
 const a=chars[n-1],b=chars[n];
 if(opening.test(a)||trailing.test(b)||(joined.test(a)&&joined.test(b)))return 0;
 if(/^[。！？…‥.!?」』）】”]/u.test(a))return 4;
 if(/^[、，,：；]/u.test(a))return 3;
 if(/\s/u.test(a))return 2;
 return /[A-Za-z0-9]/.test(a)&&/[A-Za-z0-9]/.test(b)?0:1;
}
export function paginate(text){
 const chars=graphemes(text),pages=[];
 for(let i=0;i<chars.length;){
  const left=chars.length-i;
  if(left<=109){pages.push(chars.slice(i).join(''));break}
  // Favor sentence endings, while avoiding a tap just to read "た。".
  const max=Math.min(109,left-20),min=left<=218?Math.max(60,left-109):60;
  const target=Math.min(max,Math.max(min,Math.min(106,left-28)));
  let best=0,score=0;
  for(let size=max;size>=60;size--){
   const value=boundary(chars,i+size);
   if(!value||(value<4&&size<76)||(value===1&&size>target))continue;
   const rank=value+(size>=min?5:0);
   if(rank<=score)continue;
   best=size;score=rank;if(rank===9)break
  }
  if(!best)best=target;
  pages.push(chars.slice(i,i+best).join(''));i+=best
 }
 return pages;
}
function visual(c,p){
 const cg=Object.hasOwn(c.art,p.cg)?p.cg:'';
 const portrait=portraitOf(c,p);
 return {portrait,site:c.sites.includes(p.site)?p.site:c.sites[0],emotion:c.faces.includes(p.emotion)?p.emotion:c.faces[0],
 leadEmotion:leadFaces.includes(p.leadEmotion)?p.leadEmotion:'neutral',
 leadPosition:['left','center','right'].includes(p.leadPosition)?p.leadPosition:'left',
 leadVisible:p.leadVisible===true||portrait==='lead',otherVisible:p.otherVisible===true||portrait==='other',
 leadHidden:!!p.leadHidden,
 cg,focus:cg&&c.art[cg]?.includes(p.focus)?p.focus:'full',rate:cg&&isFinite(p.rate)?Math.max(.25,Math.min(3,p.rate)):1,
 position:['left','right','center'].includes(p.position)?p.position:'right',hidden:!!p.hidden,black:!!p.black,fullscreen:!!p.fullscreen};
}
export const defaultActions=()=>['そのまま話を続ける','相手の反応を待つ'];
export class SceneReader{
 constructor(c,previous={},accept=()=>{}){
  this.c=c;this.visual=visual(c,previous);this.accept=accept;this.data={pages:[],actions:[],skipped:0};
  this.pending='';this.choice='';this.length=0;this.fx=[];
 }
 actor(name){return [this.c.name,this.c.id].includes(unquote(name||''))}
 push(chunk){
  if(typeof chunk!=='string')return;
  this.length+=chunk.length;
  if(this.length>48000)throw Error('length');
  const list=(this.pending+chunk).split(/\r?\n/);
  this.pending=list.pop();for(const raw of list)this.line(raw);
 }
 line(raw){
  let l=raw.trim().replaceAll('［','[').replaceAll('］',']');
  if(!l||/^`{3}(?:\w+)?$/.test(l))return;
  if(this.choice){
   if(!/^(?:["「“|｜\]]|[^\[\]]+\]$)/.test(l)||this.choice.length>440){this.data.skipped++;this.choice=''}
   else {l=this.choice+' '+l;this.choice=''}
  }
  if(/^\[choices\s*[:：]/i.test(l)&&!l.includes(']')){
   if(/["「」“”|｜]$/.test(l)||/[:：]$/.test(l)){this.choice=l;return}
   this.data.skipped++;return
  }
  // Keep valid prose on the same line as a cue, even if a cue is malformed.
  const items=l.replace(/\[(?:(?:bg|cg|cg_focus|cg_rate|chara_show|chara_hide|direction|choices)\s*[:：][^\]]+|cg_end|fullscreen_text(?:_end)?)\]/gi,x=>'\n'+x+'\n').split('\n');
  for(const str of items)if(str.trim()&&!this.item(str.trim()))this.data.skipped++;
 }
 item(l){
  const c=this.c,v=this.visual,out=this.data;
  let m=l.match(/^\[choices\s*[:：]\s*(.+?)\]$/i);
  if(m){
   const options=m[1].split(/[|｜]/u).map(unquote);
   if(options.length!==2||new Set(options).size!==2||options.some(o=>!o||o.length>80||/->|[\[\]<>]/.test(o)))return false;
   out.actions=options;return true;
  }
  if(out.actions.length)return false;
  if((m=l.match(/^\[bg\s*[:：]\s*([^\]]+)\]$/i))){
   let site=unquote(m[1]);if(c.place===site)site=c.sites[0];
   if(!c.sites.includes(site))return false;
   Object.assign(v,{site,cg:'',focus:'full',rate:1});return true;
  }
  if((m=l.match(/^\[chara_show\s*[:：]\s*([^,，\]]+)(.*)\]$/i))){
   const lead=isLead(unquote(m[1]));
   if(!lead&&!this.actor(m[1]))return false;
   const next={hidden:false};for(const arg of m[2].split(/[,，]/).filter(Boolean)){
    const [k,value]=arg.trim().split(/\s*[:：=]\s*/).map(unquote);
    if(k==='expression'&&(lead?leadFaces:c.faces).includes(value))next.emotion=value;
    else if(k==='position'&&['left','center','right'].includes(value))next.position=value;
    else return false;
   }
   if(lead){
    v.leadVisible=true;v.leadHidden=false;
    if(next.emotion)v.leadEmotion=next.emotion;
    if(next.position)v.leadPosition=next.position;
   }else {Object.assign(v,next);v.otherVisible=true}
   v.portrait=lead?'lead':'other';
   return true;
  }
  if((m=l.match(/^\[chara_hide(?:\s*[:：]\s*([^\]]+))?\]$/i))){
   const who=unquote((m[1]||'').split(/[,，]/)[0]);
   const role=isLead(who)?'lead':this.actor(who)?'other':!who?v.portrait:null;
   if(role===null)return false;
   if(role==='lead'){v.leadVisible=false;v.leadHidden=true}
   if(role==='other'){v.otherVisible=false;v.hidden=true}
   if(v.portrait===role)v.portrait=v.otherVisible&&!v.hidden?'other':v.leadVisible&&!v.leadHidden?'lead':'';
   return true;
  }
  if((m=l.match(/^\[cg\s*[:：]\s*"?([\w-]+)"?\s*\]$/i))){
   if(!Object.hasOwn(c.art,m[1]))return false;
   v.cg=m[1];v.focus='full';v.rate=1;return true;
  }
  if((m=l.match(/^\[cg_focus\s*[:：]\s*"?([\w-]+)"?\s*\]$/i))){
   if(!c.art[v.cg]?.includes(m[1]))return false;
   v.focus=m[1];return true;
  }
  if((m=l.match(/^\[cg_rate\s*[:：]\s*"?(\d*\.?\d+)"?\s*\]$/i))){
   if(!Object.hasOwn(movies,v.cg)||!(+m[1]>0))return false;
   v.rate=Math.max(.25,Math.min(3,+m[1]));return true;
  }
  if(l==='[cg_end]'){v.cg='';v.focus='full';v.rate=1;return true}
  if(l==='[fullscreen_text]'||l==='[fullscreen_text_end]'){v.fullscreen=l==='[fullscreen_text]';return true}
  if((m=l.match(/^\[direction\s*[:：]\s*([\w-]+)\s*([^\]]*)\]$/i))){
   const name=m[1];if(!effects.includes(name))return false;
   const duration=m[2].match(/duration\s*[:=]\s*(\d+(?:\.\d+)?)\s*(ms|s)?/i);
   const seconds=duration&&(duration[2]?.toLowerCase()==='s'||(!duration[2]&&+duration[1]<=20));
   const zoomCue=name==='slow_zoom';
   const ms=duration?Math.min(zoomCue?8000:4500,Math.max(zoomCue?600:100,+duration[1]*(seconds?1000:1))):(cueDurations[name]??550);
   const zoom=m[2].match(/(?:scale|zoom)\s*[:=]\s*(\d+(?:\.\d+)?)/i);
   const scale=zoom?Math.max(1.01,Math.min(1.35,+zoom[1])):1.08;
   const strength=m[2].match(/(?:strength|intensity)\s*[:=]\s*(\w+)/i)?.[1];
   if(name==='fade_to_black')v.black=true;
   if(name==='fade_from_black')v.black=false;
   if(this.fx.length<6)this.fx.push({name,ms,...(name==='slow_zoom'?{scale}:{}),power:['strong','heavy','high'].includes(strength)?1.5:['light','soft','low'].includes(strength)?.6:1});
   return true;
  }
  let speaker='',kind='narration',to='',face=null;
  // A missing actor means the on-screen partner. An unknown actor never does.
  m=l.match(/^(?:\[([^\]]+)\]\s*)?\[(main|side|thought|whisper(?:[:：][^\]]+)?)\]\s*(?:\[([\w-]+)\]\s*)?[:：]?\s*(.+)$/i);
  if(!m){
   const short=l.match(/^\[([^\]]+)\]\s*\[([\w-]+)\]\s*[:：]\s*(.+)$/u);
   if(short)m=[l,short[1],'main',short[2],short[3]];
  }
  if(m){
   const who=m[1]?.trim()||c.name,me=isLead(who);
   if(!me&&!this.actor(who))return false;
   if(!me&&m[3]&&!c.faces.includes(m[3]))return false;
   if(me&&m[3]&&!leadFaces.includes(m[3]))return false;
   speaker=me?'主人公':c.name;face=me?null:m[3];
   [kind,to='']=m[2].split(/[:：]/).map(s=>s.trim());kind=kind.toLowerCase();
   if(to&&!['主人公','俺','自分','あなた',c.id,c.name].includes(to))return false;
   l=unquote(m[4]);
   if(kind==='thought'&&((l.startsWith('（')&&l.endsWith('）'))||(l.startsWith('(')&&l.endsWith(')'))))l=l.slice(1,-1).trim();
   if(me&&m[3]&&l&&!forbidden.test(l))v.leadEmotion=m[3];
  }
  if(!l||forbidden.test(l))return false;
  if(speaker){
   const lead=isLead(speaker);
   v.portrait=lead?'lead':'other';
   if(lead){v.leadVisible=true;v.leadHidden=false}
   else{v.otherVisible=true;v.hidden=false;if(face)v.emotion=face}
  }
  const parts=paginate(l);
  for(const [i,text] of parts.entries()){
   if(out.pages.length>=400)throw Error('length');
   const p={...v,speaker,kind,to,text,continued:i>0,more:i+1<parts.length};
   if(this.fx.length){p.fx=this.fx;this.fx=[]}
   out.pages.push(p);this.accept(p,out)
  }
  return true;
 }
 finish({partial=false}={}){
  if(this.pending.trim()&&!partial)this.line(this.pending);
  this.pending='';if(this.choice){this.data.skipped++;this.choice=''}
  if(!this.data.pages.length)throw Error('format');
  this.data.visual=visual(this.c,this.visual);
  if(!this.data.actions.length){this.data.actions=defaultActions();this.data.fallback=true}
  return this.data;
 }
}
export function interpret(text,c,previous={}){
 const r=new SceneReader(c,previous);r.push(text);return r.finish()
}
