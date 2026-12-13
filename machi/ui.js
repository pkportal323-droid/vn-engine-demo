import {cast,byId,tags,commonIntro,morning} from './story.js?v=2';
import {labelFor} from './gemini.js?v=2';
import {paths} from './icons.js';

export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const icon=(id,size=20)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[id]||paths.next}"/></svg>`;
export const btn=(action,body,cls='',attr='')=>`<button type="button" data-a="${esc(action)}" class="${cls}" ${attr}>${body}</button>`;
export const cta=(action,label,glyph='go',cls='',attr='')=>btn(action,esc(label)+`<i>${icon(glyph,19)}</i>`,'cta '+cls,attr);
export const line=(action,title,glyph='next',desc='')=>btn(action,icon(glyph)+`<span>${esc(title)}${desc?'<small>'+esc(desc)+'</small>':''}</span>`+icon('next',17),'line');
const brand='<div class="brand"><img src="./media/machi.svg" alt="">machi</div>';
const image=(id,cls='')=>`<img src="./media/${id}.webp" alt="" class="${cls}" draggable="false">`;
const go=(face='neutral')=>`<img src="../assets/chara/raizo_${byId.go.faces.includes(face)?face:'neutral'}.png" alt="" class="actor" draggable="false">`;
const portrait=(id,cls='')=>`<span aria-hidden="true" class="portrait ${id} ${cls}">${id==='go'?image('bridge','background')+go():image(id,'actor')}</span>`;
const sky=()=>image('morning','dawn');
const pretty=(key)=>esc(labelFor(key));
export function title(active){
 return `<div class="title full">${sky()}
 <div class="signature"><div>MACHI　 /　 A STORY OF US</div><h1>きょう、<br>誰と会う？</h1><i></i></div>
 ${btn('settings',icon('gear',17)+'設定','glass titleSettings')}
 <footer>${cta('new','はじめから')}${btn('continue','つづきから','glass resume',active?'':'disabled')}</footer></div>`
}
export function narrative(s,auto){
 const intro=s.phase==='intro', notify=!intro&&s.step>0, cards=s.candidates;
 const text=(intro?commonIntro:morning(s))[s.step];
 return `<div class="novel full">${sky()}
 <div class="top"><span class="glass chapter">${intro?'序章':s.day+'日目・朝'}</span><div class="glass tools">${[['log','LOG'],['save','SAVE'],['auto','AUTO'],['double','SKIP'],['menu','MENU']].map(([id,label])=>btn(id,icon(id,17)+'<small>'+label+'</small>',id==='auto'&&auto?'on':'')).join('')}</div></div>
 ${notify?`<div class="notice"><div>${brand}<small>たった今</small></div><div><strong>${cards.length?'今朝のマッチングは '+cards.length+' 件です。':'今朝の新しいマッチングは０件です。'}</strong><span class="bunch">${cards.map(id=>portrait(id)).join('')}</span></div></div>`:''}
 ${btn('next','', 'touchNext','aria-label="読み進める"')}
 ${btn('next',`<span>07:15　 自宅</span><p>${esc(text)}</p><div class="arrowDown">${s.step===2&&!intro?'アプリを開く':''}${icon('down')}</div>`,'dialog narrative')}
 </div>`;
}
const empty=(headline,text,glyph)=>`<div class="empty">${icon(glyph,38)}<strong>${headline}</strong><p>${text}</p></div>`;
const status=(s,id)=>s.met[id]?'再会':s.candidates.includes(id)?'今日':s.likes.includes(id)?'いいね済み':'';
function card(c,visit){
 return btn('person:'+c.id,portrait(c.id,'thumb')+`<span class="cardText"><span class="who"><strong>${c.name}</strong><small>${c.age}歳</small>${icon('next',16)}</span>
 <span class="place">${icon('pin',15)}${c.place} ${icon(visit?'repeat':'clock',15)}${visit?esc(visit.last)+'日目に会った':c.at}</span><span class="quote">${visit?esc(visit.topic):c.line}</span></span>`,'card');
}
function grid(s,filter){
 const people=cast.filter(c=>filter==='all'||(filter==='liked'?s.likes.includes(c.id):s.met[c.id]));
 return `<div class="heading"><h2>ロケーション</h2><small>全${cast.length}人</small></div>
 <div class="filters">${[['all','すべて'],['liked','いいね済み'],['met','会った人']].map(([key,label])=>btn('filter:'+key,label,filter===key?'on':'')).join('')}</div>
 ${people.length?`<div class="gallery">${people.map(c=>btn('person:'+c.id,portrait(c.id,'tile')+
 `<span class="stamp ${s.met[c.id]?'green':s.likes.includes(c.id)?'liked':''}">${s.likes.includes(c.id)?icon('like',15):status(s,c.id)}</span><div class="tileText"><strong>${c.name}<small>${c.age}</small></strong>${c.place}</div>`,'tileBtn')).join('')}</div>
 <p class="guidance">プロフィールを開いて、気になる人にいいね。<br>明日の候補に少しだけ選ばれやすくなります。</p>`:empty('まだ誰もいません',filter==='liked'?'今日の候補以外の人に、いいねができます。':'一度会うと、こちらにも表示されます。',filter==='liked'?'like':'people')}`;
}
function own(localTags){
 return `<h2>プロフィール更新</h2><p class="sub">自分に合うタグを、3つまで選んでください。</p>
 <div class="tagHead"><strong>今の自分</strong><b>${localTags.length} / 3</b></div>
 <div class="tagGrid">${tags.map((t,i)=>btn('tag:'+i,(localTags.includes(t)?icon('yes',15):'')+t,localTags.includes(t)?'chosen':'','aria-pressed="'+localTags.includes(t)+'"')).join('')}</div>
 <p class="guidance rose">${localTags.length===3?'入れ替えるには、選んだタグをタップして外してください。':'共通のタグがある相手が、少しだけ候補に入りやすくなります。'}</p>
 <hr><h4>${icon('sun')} 明日の朝から反映されます</h4><p class="sub">今日の候補は変わりません。</p>
 <div class="grow"></div>${cta('saveTags','この内容で保存','yes')}`;
}
const skipDay=()=>btn('finish',icon('close',18)+'閉じる','muted');
const dayNum=s=>`<span class="day">${icon('sun',15)} ${s.day}日目・朝</span>`;
export function hub(s,v){
 const chat=v.tab==='chat', gridView=v.tab==='grid', edit=v.tab==='own';
 const ids=chat?Object.keys(s.met).sort((a,b)=>s.met[b].last-s.met[a].last):s.candidates;
 const list=`<div class="heading"><h2>${chat?'チャット':'今朝のマッチング'}</h2><b class="count">${ids.length}${chat?'人':'件'}</b></div>
 <p class="sub">${chat?'前に会った人に連絡して、また会えます。':'会いたい人のプロフィールを見てみよう。'}</p>
 ${ids.length?`<div class="cardList">${ids.map(id=>card(byId[id],chat?s.met[id]:null)).join('')}</div>`:
 empty(chat?'まだ会った人がいません':'新しい出会いはありません',chat?'一度会うと、ここからまた誘えます。':'チャットから、前に会った人を誘えます。',chat?'chat':'meet')+btn(chat?'tab:match':'tab:chat',(chat?'今朝のマッチング':'チャット')+'を見る','link')}
 <div class="grow"></div><p class="guidance">${chat?'連絡をとると、待ち合わせの場面へ進みます。':'今日はひとりと会えます。'}</p>
 ${btn('finish',icon('xday',18)+'今日は何もしない','outline')}`;
 return `<div class="app full"><header>${brand}${dayNum(s)}${btn('menu',icon('menu',19),'hubMenu','aria-label="ゲームメニュー"')}${skipDay()}</header>
 <div class="hubBody scroll ${gridView?'gridView':''}">${gridView?grid(s,v.filter):edit?own(v.localTags):list}</div>
 <nav>${[['grid','city','ロケーション'],['match','meet','マッチング'],['chat','chat','チャット'],['own','me','プロフィール']].map(([k,i,title])=>btn('tab:'+k,icon(i,24)+title+(k==='match'&&s.candidates.length?'<i>'+s.candidates.length+'</i>':''),v.tab===k?'on':'','aria-current="'+(v.tab===k?'page':'false')+'"')).join('')}</nav></div>`;
}
export function profile(s,id){
 const c=byId[id],met=s.met[id],available=met||s.candidates.includes(id),liked=s.likes.includes(id);
 return `<div class="app full"><header>${btn('back',icon('back')+'プロフィール','back')}${skipDay()}</header>
 <div class="profile scroll"><div class="banner">${portrait(id,'wide')}<span class="stamp ${met?'green':''}">${met?'会った人':available?'今日の候補':'未マッチ'}</span><div class="bannerText"><h2>${c.name} <small>${c.age}歳</small></h2>${icon('pin',15)} ${c.place}</div></div>
 <div class="profileBody"><strong>${c.body}　・　${c.job}</strong><div class="badges">${c.tags.map(t=>'<b>'+t+'</b>').join('')}</div><h4>${met?'この前のこと':'今日の気分'}</h4>
 <p>${met?esc(met.topic):c.line}</p><p>${c.bio}</p><hr>
 ${available?`<h4>今日の待ち合わせ</h4><div class="time">${icon('clock',19)}${c.at}　${c.place}</div>`:'<h4>マッチングするまで、会う約束はできません。</h4>'}</div></div>
 <footer>${available?cta('meet:'+id,met?'連絡をとる':c.name+'と今日会う'):btn('like:'+id,icon('like')+(liked?'いいね済み':'いいねする'),liked?'outline greenBtn':'cta')}
 <small>${available?'約束すると、待ち合わせの場面に進みます。':liked?'明日の候補に入りやすくなりました。':'明日の候補に少しだけ入りやすくなります。'}</small></footer></div>`;
}
export function promise(s){
 const c=byId[s.scene.id];
 return btn('arrive',sky()+`<div class="booked"><b>${s.day}日目</b><div class="circle">${portrait(c.id)}<i>${icon('yes',24)}</i></div><h2>${c.name}と約束した。</h2><hr><strong>${c.at}</strong><b>${c.place}</b><span>待ち合わせへ ${icon('go',17)}</span></div>`,'full promise');
}
export function play(s,v){
 const sc=s.scene,c=byId[sc.id],p=sc.pages[sc.cursor],last=sc.cursor===sc.pages.length-1,isGo=c.id==='go';
 const hasFocus=p.cg&&c.art[p.cg]?.includes(p.focus);
 const focus=hasFocus?p.focus:'full',bench=p.site===c.sites[1]||p.cg==='riverside';
 const art=`<div class="sceneArt full ${c.id} focus-${focus} ${p.cg==='riverside'?'noActor':''}">${isGo?image(bench?'bench':'bridge','background')+go(p.emotion):image(c.id,'actor')}</div>`;
 const mode=btn('models',`<i></i><span>${v.online?pretty(v.model):'体験版'}</span>`+icon('down',16),'model','aria-label="生成モデルを選ぶ"');
 const text=esc(p.text),who=p.speaker?esc(p.speaker):'';
 const prose=`<p>${who?(p.continued?'':'「')+text+(p.more?'':'」'):text}</p>`;
 const actions=`<div class="choices">${sc.actions.map((a,i)=>btn('choose:'+i,`<i>${i+1}</i><span>${esc(a)}</span>`+icon('next',17),'choice')).join('')}${btn('write',icon('pen',19)+'自分で書く'+icon('next',17),'choice ownText')}</div>`;
 const write=`<div class="compose"><textarea maxlength="500" rows="2" enterkeyhint="enter" aria-label="自分の言葉で行動を入力" placeholder="台詞や行動を書く…">${esc(v.draft)}</textarea>${btn('send',icon('send',24),'submit','aria-label="送信"'+(v.draft.trim()?'':' disabled'))}</div><div class="composeFoot">${btn('choices',icon('back',16)+'選択肢に戻る')}<span id="length">${v.draft.length} / 500</span></div>`;
 const long=sc.pages.length>3;
 const read=long?btn('reader',icon('log',16)+(last?'本文':'まとめ読み'),'readAll','aria-label="今回の本文をまとめて読む"'):'';
 const head=`<div class="dialogTop"><strong>${who||c.place}</strong>${read}${last?mode:''}</div>`;
 const progress=long?`<span>${sc.cursor+1} / ${sc.pages.length}</span>`:'';
 const panel=last?`<div class="dialog actionPanel scroll ${v.writing?'writing':''}">${head}${prose}${v.writing?write:actions}</div>`:`<div class="dialog reading">${head}${btn('next',prose+'<div class="arrowDown">'+progress+icon('down')+'</div>','readLine','aria-label="続きを読む"')}</div>`;
 return `<div class="novel full">${art}<div class="top encounter">
 <span class="glass location">${icon('pin',16)}<span>${esc(p.site)}</span></span>
 ${btn('log',icon('log',18),'glass round','aria-label="履歴"')}${btn('finish','今日はここまで','glass endDay')}
 </div>${last?'':btn('next','','touchNext','aria-label="読み進める"')}${panel}</div>`;
}

