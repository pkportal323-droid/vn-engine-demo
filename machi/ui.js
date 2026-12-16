import {graphemes} from './letters.js?v=220';
import {frame,profileLine,erasedDrafts} from './opening.js?v=220';
import {cast,byId,tags} from './story.js?v=48';
import {labelFor} from './gemini.js?v=23';
import {paths} from './icons.js';

export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const icon=(id,size=20)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[id]||paths.next}"/></svg>`;
export const btn=(action,body,cls='',attr='')=>`<button type="button" data-a="${esc(action)}" class="${cls}" ${attr}>${body}</button>`;
export const cta=(action,label,glyph='go',cls='',attr='')=>btn(action,esc(label)+`<i>${icon(glyph,19)}</i>`,'cta '+cls,attr);
export const line=(action,title,glyph='next',desc='')=>btn(action,icon(glyph)+`<span>${esc(title)}${desc?'<small>'+esc(desc)+'</small>':''}</span>`+icon('next',17),'line');
const brand='<div class="brand"><img src="./media/machi.svg" alt="">machi</div>';
const image=(id,cls='')=>`<img src="./media/${id}.webp" alt="" class="${cls}" draggable="false">`;
let goCard='go-card';
export function newCardVisit(){goCard='go-card'}
export function recoverGoCard(img){
 // The compact original standee is already shipped. Reuse it for this
 // visit if the sharper card is unavailable, without retrying every screen.
 if(goCard&&img.getAttribute('src')==='./media/go-card.webp'){
  goCard='go-neutral';img.src='./media/go-neutral.webp';return
 }
 goCard='';img.hidden=true;img.removeAttribute('src')
}
const portrait=(id,cls='')=>`<span aria-hidden="true" data-letter="${esc(byId[id].name.slice(0,1))}" class="portrait ${id} ${cls}">${id==='go'?image('bridge','background')+(goCard?image(goCard,'actor'):'<img class="actor" alt="" hidden>'):image(id,'actor')}</span>`;
const sky=()=>image('morning','dawn');
const pretty=(key)=>esc(labelFor(key));
// Rejoin pages split for the tiny screen. Leave the recorded rows and their
// original indices intact so "edit this action" always targets the right branch.
export function storyLog(log){
 const rows=[];
 for(const [index,row] of log.entries()){
  const prev=rows.at(-1);
  if(prev&&prev.day===row.day){
   if(prev.kind==='あなた'&&row.kind==='主人公'&&!row.more&&
     (!row.voice||row.voice==='main')&&prev.text==='「'+row.text+'」')continue;
   if(row.continued&&prev.more&&row.kind===prev.kind&&row.voice===prev.voice){
    prev.text+=row.text;prev.more=row.more;continue;
   }
  }
  rows.push({...row,index});
 }
 return rows;
}
export function title(saved,temporary=false){
 // The title can be visible to someone else. Keep character names, user
 // actions and generated text inside the restored game.
 const progress=saved?.phase==='intro'?'序章':esc(saved?.day)+'日目';
 const resume=btn('continue','<small>'+progress+(temporary?'　・　このタブのみ':'')+'</small>つづきから<i>'+icon('go',19)+'</i>','cta returnGame');
 const controls=saved?resume+btn('new','はじめから','glass resume'):cta('new','はじめから');
 return `<div class="title full">${sky()}
 <div class="signature"><div>MACHI　 /　 A STORY OF US</div><h1>きょう、<br>誰と会う？</h1><i></i></div>
 ${btn('settings',icon('gear',17)+'設定','glass titleSettings')}
 <footer>${controls}</footer></div>`
}
export function narrative(s,auto,still=false,hidden=false){
 const intro=s.phase==='intro',cards=s.candidates,f=frame(s);
 const hud=[['log','LOG','履歴'],['save','SAVE','セーブ'],['auto','AUTO','自動送り'],['double','SKIP','アプリまでスキップ'],['menu','MENU','メニュー']];
 const chapter=intro?'序章':s.day+'日目・朝';
 const name=f.who?`<b class="openingName">${esc(f.who)}</b>`:'';
 const message=f.notify?`<div class="notice"><div>${brand}<small>たった今</small></div><div><strong>今朝のマッチングは <span>${cards.length} 件です。</span></strong><span class="bunch">${cards.map(id=>portrait(id)).join('')}</span></div></div>`:'';
 const bio=f.bio||f.draft?`<div class="introBio ${f.draft?'composing':'written'}"><div>${brand}<b>ひとこと</b></div>${f.draft?(still?'<p class="draftRest">'+erasedDrafts+'</p>':'<p data-trial aria-hidden="true"></p>'):'<p data-letters data-max-cps="18" data-rest="620">'+esc(f.bio)+'</p>'}</div>`:'';
 const end=f.last&&!intro?'machiを開く':'';
 const runs=f.voices||f.beats?.map(t=>['',t]);
 const style=f.voices?' class="exchange"':f.memory?' class="memory"':'';
 const body=runs
  ?'<p data-letters data-beats'+style+' aria-label="'+esc(f.copy)+'">'+runs.map(([voice,t])=>'<span'+(voice?' data-voice="'+esc(voice)+'"':'')+' aria-hidden="true">'+esc(t)+'</span>').join('')+'</p>'
  :'<p data-letters>'+esc(f.copy)+'</p>';
 const page=`${name}${body}<div class="arrowDown"><small>${end}</small>${icon('down',17)}</div>`;
 return `<div class="top"><span class="glass chapter">${chapter}</span><div class="glass tools">${hud.map(([id,label,title])=>btn(id,icon(id,17)+'<small>'+label+'</small>',id==='auto'&&auto?'on':'','aria-label="'+title+'"'+(id==='auto'?' aria-pressed="'+auto+'"':''))).join('')}</div></div>
 ${message}${bio}
 ${btn('next','', 'touchNext','tabindex="'+(hidden?'0':'-1')+'" aria-label="'+(hidden?'文字を表示':'読み進める')+'"')}
 ${btn('next',page,'dialog narrative '+(f.who==='主人公'?'leadVoice':f.who?'asideVoice':'prose'))}`;
}
const empty=(headline,text,glyph)=>`<div class="empty">${icon(glyph,38)}<strong>${headline}</strong><p>${text}</p></div>`;
const status=(s,id)=>s.met[id]?'再会':s.candidates.includes(id)?'候補':s.likes.includes(id)?'いいね済み':'';
// A saved visit contains a short, sometimes truncated preview. Attribute
// it only when the exact action is still available. Never reveal more of
// the private history than the saved preview or change the wire contents.
function visitPreview(visit){
 const text=String(visit?.topic??'');
 const action=Array.isArray(visit?.archive)?visit.archive.at(-1)?.action:null;
 if(!text||typeof action!=='string'||text!==action.slice(0,25))
  return {text:text.replace(/[\ud800-\udbff]$/,'…'),mine:false};
 if(text.length===action.length)return {text,mine:true};
 let clip='';
 for(const glyph of graphemes(action)){
  if(clip.length+glyph.length>text.length)break;
  clip+=glyph
 }
 return {text:clip.trimEnd()+'…',mine:true}
}
// The short invitations fit on one line or break between two clauses.
// Chat excerpts stay unmodified, including the original attribution.
function invitation(text){
 const parts=/^([^。、！？\n]{4,11}[。、！？])([^。、！？\n]{4,11}[。！？])$/u.exec(text);
 return parts?esc(parts[1])+'<span>'+esc(parts[2])+'</span>':esc(text)
}
function card(c,visit){
 const preview=visit&&visitPreview(visit);
 return btn('person:'+c.id,portrait(c.id,'thumb')+`<span class="cardText"><span class="who"><strong>${c.name}</strong><small>${c.age}歳</small>${icon('next',16)}</span>
 <span class="place"><b class="role">${c.role}</b> ${visit?'会った回数　'+visit.count+'回':esc(c.job)}</span><span class="quote">${preview?(preview.mine?'あなた：':'')+esc(preview.text):invitation(c.line)}</span></span>`,'card');
}
function locationHint(s,filter){
 if(filter==='met')return 'もう一度会いたい人を選んで、<br>プロフィールから誘ってみよう。';
 if(filter==='liked')return '明日の候補に少しだけ選ばれやすくなります。<br>取り消すときはプロフィールから。';
 if(cast.some(c=>!status(s,c.id)))return '印のない人にはプロフィールから「いいね」。<br>明日の候補に少しだけ選ばれやすくなります。';
 if(s.likes.length)return 'いいねはプロフィールから取り消せます。<br>「候補」「再会」の人は誘えます。';
 return 'ここにいる人なら、誰でも誘えます。<br>会いたい人のプロフィールを開いてみよう。'
}
function emptyGrid(s,filter){
 if(filter==='met')return empty('まだ会った人がいません','一度会うと、こちらにも表示されます。','people');
 return cast.some(c=>!status(s,c.id))?
  empty('まだいいねをしていません','「すべて」で印のない人を選んで、プロフィールから「いいね」を押してみよう。','like'):
  empty('今はいいねできる人がいません','「すべて」から会いたい人を誘えます。','like')
}
function grid(s,filter){
 const people=cast.filter(c=>filter==='all'||(filter==='liked'?s.likes.includes(c.id):s.met[c.id]));
 return `<div class="heading"><h2>ロケーション</h2><small>${filter==='all'?'':people.length+'人 / '}全${cast.length}人</small></div>
 <div class="filters">${[['all','すべて'],['liked','いいね済み'],['met','会った人']].map(([key,label])=>btn('filter:'+key,label,filter===key?'on':'','aria-pressed="'+(filter===key)+'"')).join('')}</div>
 ${people.length?`<div class="gallery">${people.map(c=>btn('person:'+c.id,portrait(c.id,'tile')+
 `<span class="stamp ${s.met[c.id]?'green':s.likes.includes(c.id)?'liked':''}"${s.likes.includes(c.id)?' role="img" aria-label="いいね済み"':''}>${s.likes.includes(c.id)?icon('like',15):status(s,c.id)}</span><div class="tileText"><strong>${c.name}<small>${c.age}</small></strong>${c.place}</div>`,'tileBtn')).join('')}</div>
 <p class="guidance">${locationHint(s,filter)}</p>`:emptyGrid(s,filter)}`;
}
function tagCount(s,picked){
 const changed=s.tags.length!==picked.length||picked.some(x=>!s.tags.includes(x));
 return (changed?'未保存　':'')+picked.length+' / 3'
}
const tagTip=picked=>picked.length===3?'タグを入れ替えるには、選んだものをもう一度タップ。':'タグは3つまで。共通点があると、少し出会いやすくなります。';
// Keep the portrait, scroll and keyboard focus while toggling tags.
export function refreshTags(root,s,picked){
 root.querySelector('.tagGrid').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(picked.includes(tags[i]))));
 root.querySelector('.tagHead b').textContent=tagCount(s,picked);
 root.querySelector('.ownProfile .guidance').textContent=tagTip(picked)
}
function own(s,picked){
 return `<div class="myName"><div class="myPortrait" data-letter="俺" aria-hidden="true">${image('player','selfArt')}</div><div class="myBio"><strong>主人公 <small>32歳</small></strong><p>${esc(profileLine(s))}</p></div></div>
 <div class="tagHead"><h2>プロフィール更新</h2><b aria-live="polite">${tagCount(s,picked)}</b></div>
 <div class="tagGrid">${tags.map((t,i)=>btn('tag:'+i,icon('yes',15)+t,'','aria-pressed="'+picked.includes(t)+'"')).join('')}</div>
 <p class="guidance">${tagTip(picked)}</p>
 <p class="tagHint">同じタグの人と会いやすく。明日の朝から反映。</p>
 <div class="grow"></div><p class="tomorrow">${icon('sun',15)} 明日の朝から反映されます</p>
 ${cta('saveTags','この内容で保存','yes')}`;
}
const dayNum=s=>`<span class="day">${icon('sun',15)} ${s.day}日目・朝</span>`;
export function hub(s,v){
 const chat=v.tab==='chat', gridView=v.tab==='grid', edit=v.tab==='own';
 const ids=chat?Object.keys(s.met).sort((a,b)=>s.met[b].last-s.met[a].last):s.candidates;
 const first=!chat&&s.day===1;
 const list=`<div class="heading meetingCount"><h2>${chat?'チャット':'今朝のマッチング'}</h2><b class="count">${ids.length}${chat?'人':'件'}</b></div>
 ${ids.length?`<p class="sub${first?' firstHint':''}">${chat?'もう一度会いたい人を選ぼう。':first?'気になる人をタップ。<br>プロフィールで「会う」を選べます。':'気になる人をひとり選んで、プロフィールへ。'}</p>`:''}
 ${ids.length?`<div class="cardList">${ids.map(id=>card(byId[id],chat?s.met[id]:null)).join('')}</div>`:
 empty(chat?'まだ会った人がいません':'新しい出会いはありません',chat?'一度会うと、ここからまた誘えます。':'チャットから、前に会った人を誘えます。',chat?'chat':'meet')+btn(chat?'tab:match':'tab:chat',(chat?'今朝のマッチング':'チャット')+'を見る','link')}
 <div class="grow listGap"></div>
 ${btn('finish',icon('xday',18)+'今日は何もしない','outline')}`;
 return `<div class="app full"><header>${brand}${dayNum(s)}${btn('menu',icon('menu',19),'hubMenu','aria-label="ゲームメニュー"')}</header>
 <div class="hubBody scroll ${gridView?'gridView':edit?'ownProfile':'meetingList'}">${gridView?grid(s,v.filter):edit?own(s,v.localTags):list}</div>
 <nav>${[['grid','city','ロケーション'],['match','meet','マッチング'],['chat','chat','チャット'],['own','me','プロフィール']].map(([k,i,title])=>btn('tab:'+k,icon(i,24)+title+(k==='match'&&s.candidates.length?'<i>'+s.candidates.length+'</i>':''),v.tab===k?'on':'','aria-current="'+(v.tab===k?'page':'false')+'"')).join('')}</nav></div>`;
}
export function profile(s,id){
 const c=byId[id],met=s.met[id],preview=met&&visitPreview(met),available=met||s.candidates.includes(id),liked=s.likes.includes(id);
 return `<div class="app full"><header>${btn('back',icon('back')+'プロフィール','back','aria-label="プロフィールを閉じて一覧に戻る"')}</header>
 <div class="profile scroll"><div class="banner">${portrait(id,'wide')}<span class="stamp ${met?'green':''}">${met?'会った人':available?'今日の候補':'未マッチ'}</span><div class="bannerText"><h2>${c.name} <small>${c.age}歳</small></h2></div></div>
 <div class="profileBody"><strong>${c.body}　・　${c.job}</strong><div class="badges"><b class="role">${c.role}</b>${c.tags.map(t=>'<b>'+t+'</b>').join('')}</div><h4>${preview?.mine?'前回のあなたの行動':met?'この前のこと':'ひとこと'}</h4>
 <p class="returnClip">${preview?esc(preview.text):c.line}</p>${met?'<hr><h4>'+esc(c.name)+'の自己紹介</h4>':''}<p>${c.bio}</p>${met?'':'<hr>'}
 ${available?'':'<h4>マッチングすると会えるようになります。</h4>'}</div></div>
 <footer>${available?cta('meet:'+id,c.name+'と会う'):btn('like:'+id,icon('like')+(liked?'いいね済み':'いいねする'),liked?'outline greenBtn':'cta','aria-pressed="'+liked+'"')}
 <small>${available?'':liked?'もう一度タップすると取り消せます。':'明日の候補に少しだけ入りやすくなります。'}</small></footer></div>`;
}
export function promise(s){
 const c=byId[s.scene.id],again=s.scene.reunion;
 const a=again?c.name+'さん、また会いたいな。':c.name+'さんに連絡してみよう。';
 const b=again?'返事が来た。今度はどんな話をしよう。':'……よし、会ってくれるみたいだ！';
 const card=`<div class="arrivalWords" aria-label="主人公の台詞"><b>主人公</b><p data-letters data-rest="740">${esc(a)}</p><p data-letters>${esc(b)}</p>${icon('down',17)}</div>`;
 return btn('arrive',card,'full promise darkArrival', 'aria-label="'+esc(['主人公',a,b,'場面を進める'].join('　'))+'"')
}
// Give a short exchange its own first breath. A break hinted after natural
// punctuation doesn't change the script, its timing or the copied text.
// Keep mixed scripts, long paragraphs and ellipses on normal line breaking.
function phraseWrap(text){
 const [line,tail='',extra]=text.split('\n');
 if(extra!=null||tail.length>17||line.length<23||line.length>34||
    !/^[「（]?[ぁ-ゖァ-ヺー一-龯々〇。、！？　]+[」）]?$/u.test(line))return '';
 let cut=0;
 for(const pause of line.matchAll(/[。、！？]　?/gu)){
  const i=pause.index+pause[0].length,rest=line.length-i;
  if(i<6||i>17||rest<6||rest>17)continue;
  if(!cut||Math.abs(i-rest)<Math.abs(cut*2-line.length))cut=i
 }
 return cut?' class="phraseWrap" style="--phrase:'+cut+'"':''
}
export function play(s,v){
 const sc=s.scene,c=byId[sc.id],p=sc.pages[sc.cursor],last=sc.cursor===sc.pages.length-1,ready=last&&!v.pending;
 const who=v.echo?'主人公':esc(p.speaker||''),kind=v.echo?'action':['thought','whisper','side','main'].includes(p.kind)?p.kind:(who?'main':'narration');
 const suffix=kind==='action'?'行動':kind==='thought'?'心の声':kind==='whisper'?(p.to?esc(p.to)+'に小声で':'小声'):'';
 const quote=kind==='thought'?['（','）']:['「','」'];
 const letter=v.echo?esc(v.echo):(who&&!p.continued?quote[0]:'')+esc(p.text)+(who&&!p.more?quote[1]:'');
 const mark=who?`<span class="speakerTag">${who}${suffix?'<small>'+suffix+'</small>':''}</span>`:'';
 const label=({'gemini-flash-lite-latest':'Lite','gemini-3.5-flash-lite':'3.5 Lite','gemini-3.8-flash':'3.8 Flash','gemini-4-hydrogen':'Hydrogen'})[v.model]||pretty(v.model);
 const model=btn('models',icon('tune',13)+'<span>'+(v.online?label:v.needsKey?'再接続':'体験版')+'</span>'+icon('down',11),'tinyModel','aria-label="'+(v.needsKey?'Gemini API を再接続':'生成モデルを選ぶ')+'"');
 const picks=`<div class="choices"><div class="choiceList scroll">${sc.actions.map((a,i)=>btn('choose:'+i,`<i>${i+1}</i><span>${esc(a)}</span>`+icon('next',16),'choice')).join('')}</div>${btn('write',icon('pen',17)+'自分で書く','choice ownText')}</div>`;
 const write=`<div class="compose"><textarea maxlength="500" rows="2" enterkeyhint="enter" aria-label="自分の言葉で行動を入力" placeholder="台詞や行動を書く…">${esc(v.draft)}</textarea>${btn('send',icon('send',22),'submit','aria-label="送信"'+(v.draft.trim()?'':' disabled'))}</div><div class="composeFoot">${btn('choices',icon('back',16)+'選択肢に戻る')}<span id="length">${v.draft.length} / 500</span></div>`;
 const actionPanel=ready?`<div class="pickDock scroll ${v.writing?'writing':''}">${v.writing?write:picks}</div>`:'';
 const inline=v.pending?btn('stop',`<i></i><span>生成中</span>${icon('close',14)}`,'inlineWait','aria-label="生成を中止"'):'';
 const header=`<div class="top encounter">${v.dev?btn('dev:open','DEV','devBadge','aria-label="開発モード"'):''}${ready?model:inline}<div class="hudRight">${btn('hide',icon('eye',18),'glass round','aria-label="画面の文字を隠す"')}${btn('log',icon('log',18),'glass round','aria-label="履歴"')}${!v.pending?btn('finish','<span><span class="today">今日は</span>ここまで</span>','glass endDay','aria-label="今日はここまで"'):''}</div></div>`;
 const tint=who==='主人公'?'me':who?c.id:'narrator';
 const roleClass=`kind-${kind} tone-${tint}`;
 const next=last?(v.pending?'<i class="typing" aria-label="次の行を受信中"></i>':''):icon('down',17);
 // One WebKit tap target for the whole window, without an extra tab stop.
 const phrase=v.echo||p.fullscreen||p.continued||p.more?'':phraseWrap(letter);
 const story=`<div class="storyWindow ${roleClass} ${p.fullscreen?'fullText':''} ${ready?'hasPick':''}" tabindex="-1"${ready?'':' data-advance="1"'}>${mark}<div class="storyText scroll" role="button" tabindex="0"><p${phrase}${v.echo?'':' data-letters'}>${letter}</p></div><div class="lineEnd">${next}</div></div>`;
 return header+(ready?'':btn('next','','touchNext','tabindex="-1" aria-label="読み進める"'))+story+actionPanel+
   btn('restoreUI','','restoreUI','aria-label="文字を表示"')
}
