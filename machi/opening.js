import {waitForImage} from './stage.js?v=190';
import {commonIntro,morning} from './story.js?v=48';
export const legacyIntro=commonIntro;
// A visual break in a narrow speech box isn't a pause in the script.
// Logs, accessibility, auto-advance and the writer all use the same copy.
const phrased=(...beats)=>({copy:beats.join(''),beats});
const exchange=(...voices)=>({copy:voices.map(([,text])=>text).join(''),voices});
// Only the short authored morning recollections. Honor their own punctuation
// or an intact clause; never split an arbitrary line from a saved scene.
function recollection(copy){
 const sentences=copy.match(/^[^。\n]{5,31}。[^。\n]{5,31}。$/u);
 if(!sentences)return {copy};
 const beats=copy.match(/[^。]+。/gu).flatMap(line=>{
  if(line.length<=16)return [line];
  for(const mark of ['、','振り返ったときの','電車の音で','開けた瞬間と','誠の店で']){
   const i=line.indexOf(mark,3);
   if(i<0)continue;
   const left=i+mark.length,right=line.length-left;
   if(left>=5&&left<=16&&right>=5&&right<=16)return [line.slice(0,left),line.slice(left)]
  }
  return [line]
 });
 return {...phrased(...beats),memory:true}
}
// A saved step from the original three-page opening keeps its original meaning.
export const prologue=[
 {art:'neighbors',shot:'dish',who:'隣の席の男',copy:'「なあ。最後の一個、食う？」'},
 {art:'diner',shot:'table',...phrased('思わず箸を止めた。\n聞かれたのは俺じゃない。隣の席の、','俺と同じくらい肩幅のある男だ。')},
 {art:'neighbors',shot:'pair',...exchange(['friend','「お前、もう四つ食っただろ」\n'],['inviter','「……数えてたのかよ」\n'],['narrative','二人とも、ひどく楽しそうに笑った。'])},
 {art:'neighbors',shot:'share',...exchange(['inviter','「じゃ、半分こな」\n\n'],['narrative','ふたりとも、ひと口でいけるくせに。'])},
 {art:'diner',shot:'glance',who:'主人公',copy:'「……いいな、ああいうの」'},
 {art:'walk',shot:'street',...phrased('この街に越して三週間。','駅からの近道は覚えた。','餃子のうまい店も見つけた。')},
 {art:'walk',shot:'street',...phrased('でも、「今からどう？」って','誘える男は、まだひとりもいない。')},
 {art:'walk',shot:'screen',...phrased('川を渡る電車を一本、見送った。\n「machi」を入れ直す。','近くで会える男を探す、','あのマッチングアプリだ。')},
 {art:'walk',shot:'screen',draft:true,copy:'「恋人募集中」と打った。しばらく眺めて、ひと文字ずつ消していく。\n「友だちから」と打つ。親指が止まる。これも消して、考え直した。'},
 {art:'walk',shot:'bio',bio:'餃子のうまい店、見つけました。\nひとりじゃ、ちょっと多くて。',who:'主人公',...exchange(['lead','「……ほんとは二皿いけるけど」\n\n'],['narrative','ひとりで笑って、保存を押した。'])}
];
// A fixed phone recap, shared by normal, tap-to-complete and static modes.
export const erasedDrafts='<span>恋人募集中</span> → <span>友だちから</span><br>どちらも消した。';
// Link the cursor in the fictional phone to the visible narration. No extra
// timers: changing speed, opening the log or revealing a page stays in sync.
export function profileLine(s){
 return s.opening===4?prologue.at(-1).bio:legacyIntro.at(-1).slice(1,-1);
}
export function trialLine(visible){
 const at=visible.lastIndexOf('「');
 if(at<0)return '';
 const [typed,tail='']=visible.slice(at+1).split('」');
 const erase=tail.indexOf('消');
 return erase<0?typed:typed.slice(0,Math.max(0,typed.length-(tail.length-erase)));
}
const firstMorning=[
 phrased('コトン、とテーブルの上で','スマホが鳴った。\nカーテンの向こうは、もう朝だ。'),
 phrased('通知はmachiからだ。','寝ぼけた目で画面を覗く。','近くで会えそうな人が、','何人か見つかったらしい。'),
 phrased('「……朝から餃子はないけど。','まずは、どんな人か見てみよう」')
];
export function frame(s){
 if(s.phase==='intro'){
  const current=s.opening===4,source=current?prologue:legacyIntro;
  const step=Math.min(source.length-1,Math.max(0,s.step|0));
  const item=current?source[step]:{copy:source[step],art:'morning',shot:'room'};
  return {...item,last:step===source.length-1,notify:false};
 }
 const step=Math.min(2,Math.max(0,s.step|0));
 const lines=morning(s);
 const memory=!step&&s.opening===4&&s.day>1&&s.yesterday?recollection(lines[0]):null;
 // A small change of routine after seeing someone again. Read the previous
 // day from the existing contacts, so no transient state enters a save file.
 if(step===0&&Object.values(s.met||{}).some(v=>v?.last===s.day-1&&v.count>1)){
  return {art:'quiet',shot:'mirror',...(memory||{copy:lines[0]}),last:false,notify:false};
 }
 const first=s.opening===4&&s.day===1&&s.candidates.length;
 lines[2]=s.candidates.length?'「さて。今日はどんな人だろう」':'「……あの人、どうしてるかな」';
 const page=first?firstMorning[step]:memory||{copy:lines[step]};
 const notify=step===1&&s.candidates.length>0;
 return {art:step===2?'sunrise':'morning',shot:step===2?'coffee':notify?'buzz':'room',who:step===2?'主人公':'',...page,last:step===2,notify};
}
const assets=new Map(),firstPreview='neighbors-preview',afterArt={neighbors:'diner',diner:'walk',morning:'sunrise'};
function warmArt(id,priority='low'){
 if(assets.has(id))return;
 const art=new Image();art.decoding='async';art.fetchPriority=priority;
 art.src='./media/'+id+'.webp';assets.set(id,art);
 art.decode().catch(()=>{if(assets.get(id)===art)assets.delete(id)});
}
// The first cut is more urgent than five future stills on a mobile link.
export function prepareOpening(){warmArt(firstPreview,'high');warmArt('neighbors','high')}
// The dining scene cuts back and forth. The title room and coffee shot
// also return each morning. Retain those four pictures only, not their
// surrounding screens, camera animation or a failed network fallback.
const repeated=new Set(['neighbors','diner','morning','sunrise']);
function retire(img){
 if(!img)return;
 const key=img.classList.contains('dawn')?'morning':img.dataset.art;
 img.remove();
 if(!repeated.has(key)||assets.has(key)||img.hidden||!img.complete||!img.naturalWidth)return;
 if(img.getAttribute('src')==='./media/'+key+'.webp')assets.set(key,img)
}
export function retireOpening(panel){
 retire(panel.querySelector('.dawn,.openingStill.onAir'))
}
// Keep one painted image until its successor has decoded. Old requests may
// finish out of order when holding skip or tapping ahead on a mobile network.
const pending=new WeakMap(),deferred=new WeakMap();
export function setOpeningArt(slot,f,page,beat=null){
 const {art,shot}=f;
 const current=slot.querySelector('.onAir');
 slot.dataset.want=art;slot.dataset.requested=shot;
 if(current?.dataset.art===art){
  pending.delete(slot);slot.dataset.shot=shot;current.dataset.shot=shot;return
 }
 if(deferred.get(slot)===page||pending.get(slot)?.art===art)return;
 let preview;
 if(!current&&art==='neighbors'){warmArt(firstPreview,'high');preview=assets.get(firstPreview)}
 const previewReady=()=>preview?.complete&&preview.naturalWidth>0;
 // Reuse the warmed picture itself. A second image request can fail
 // even though the reader has already downloaded this exact scene.
 const prepared=assets.get(art);assets.delete(art);
 const img=prepared&&!prepared.parentNode&&(!prepared.complete||prepared.naturalWidth)?prepared:new Image();
 // Two consecutive pages can own the same still in succession. Its
 // earlier callback must not repaint or substitute a fallback for the new one.
 const ticket={art};pending.set(slot,ticket);
 const show=(painted=art,visible=img)=>{
  if(!slot.isConnected||pending.get(slot)!==ticket)return;
  pending.delete(slot);
  if(visible===img&&assets.get(art)===img)assets.delete(art);
  // Each still keeps its own camera. The outgoing close-up must never be
  // reframed as the incoming wide shot while the two are dissolving.
  // A temporary morning image is not the requested evening background.
  // Label it accurately so the next page can retry the same requested art.
  visible.className='openingStill';visible.alt='';visible.draggable=false;
  visible.dataset.art=painted;visible.dataset.shot=slot.dataset.shot=painted===art||visible===preview?slot.dataset.requested:'room';
  slot.appendChild(visible);visible.getBoundingClientRect();visible.classList.add('onAir');
  if(current){
   current.classList.remove('onAir');
   // A wall-clock timeout can remove the old picture halfway through a
   // dissolve paused by a tab switch. Keep the outgoing layer until its
   // own fade settles. A replay may already be using the preview again.
   const remove=()=>{
    if(current.parentNode!==slot||current.classList.contains('onAir'))return;
    retire(current)
   };
   const fade=current.getAnimations().find(a=>a.transitionProperty==='opacity');
   if(fade)fade.finished.then(remove,remove);else remove()
  }
  return Promise.allSettled(visible.getAnimations().filter(a=>a.transitionProperty==='opacity').map(a=>a.finished))
 };
 img.fetchPriority='high';if(img!==prepared)img.src='./media/'+art+'.webp';
 let decoded=false;
 const next=afterArt[art];
 const warmNext=()=>{if(next&&next!==current?.dataset.art)warmArt(next)};
 const load=img.decode().then(()=>{
  decoded=true;
  if(slot.isConnected&&pending.get(slot)===ticket)warmNext();
  return art
 },async()=>{
  if(pending.get(slot)!==ticket||current||art==='morning'||previewReady())return '';
  img.src='./media/morning.webp';return img.decode().then(()=>'morning',()=>'')
 });
 // Once a page starts over the previous picture, a late decode cannot
 // replace it. Keep the same page stable even when a toolbar rerenders it.
 // Count this wait just like a portrait or CG: while the reader can
 // actually see the new shot, not while the tab or history covers it.
 return waitForImage(load,1100).then(painted=>{
  if(pending.get(slot)!==ticket)return;
  if(painted!==art)deferred.set(slot,page);
  if(painted)return show(painted);
  // Missed the cutoff, but the same illustration may be needed on the
  // next page. Retain only the original request, never a substituted
  // morning fallback, and let a genuine network failure be retried.
  if(slot.isConnected&&!assets.has(art)&&(!img.complete||img.naturalWidth)&&
     img.getAttribute('src')==='./media/'+art+'.webp'){
   assets.set(art,img);
   load.then(result=>{if(result!==art&&assets.get(art)===img)assets.delete(art)})
  }
  // On a slow link begin over the same illustrated moment, not an empty
  // stage. The full image may warm the cache but cannot interrupt this line.
  if(previewReady()){
   warmArt(afterArt[art]);return show(firstPreview,preview)
  }
  pending.delete(slot);
  // The network deadline is not the start of the sentence. If this
  // picture finishes during the remaining visible pause, take the cut,
  // then give the reader the full quiet beat *after* its last frame.
  // Never repaint from decode(), replace a preview or move a notification.
  if(beat&&!f.notify)beat.poll=()=>{
   if(!decoded||!slot.isConnected||pending.has(slot)||deferred.get(slot)!==page||
     slot.dataset.want!==art||slot.querySelector('.onAir')!==current)return false;
   pending.set(slot,ticket);warmNext();
   beat.poll=()=>true;
   show().then(()=>{beat.poll=null});
   return true
  }
 })
}
