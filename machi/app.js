import {byId,tags,newStory,commonIntro,morning,addLog,begin,advanceDay,bookTurn,demoTurn,makePayload,interpret,draftLike} from './story.js?v=2';
import {defaults,labelFor,allowedModel,pacificDay,fetchModels,generate} from './gemini.js?v=2';
import {esc,icon,btn,cta,line,title,narrative,hub,profile,promise,play} from './ui.js?v=2';

const $=sel=>document.querySelector(sel);
const stage=$('#stage'),sheets=$('#sheets'),note=$('#toast');
const prefix='machi.v3.',memory=new Map();
let clock,toastTimer,modal='',busy=null,auto=false,s=null,apiKey='',known=defaults.slice();
let settingPicks=[],settingFirst='',settingOrigin='',modeOrigin='',connectTarget='',command=null;
let tabScroll=0,lastAction='',activeMode='demo',slotTarget='',onlineSlot=null;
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
const lab=development?(await import('./debug.js?v=2')).createDebug({
 show,toast,getSettings:()=>({first:pref,selected:picks.slice(),model:v.model}),sensitiveValue:guard
}):null;
const devLink=()=>lab?line('dev:open','開発モード','tune','本文確認・プロンプト・設定コピー'):'';
const initial=read('prefs',{});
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
function save(){if(s)put('auto',snapshot())}
function resetView(){
 auto=false;v.tab='match';v.detail=null;v.filter='all';v.localTags=s?.tags.slice()||[];
 v.draft='';v.writing=false;tabScroll=0;lastAction='';
}
function refresh(){
 clearTimeout(clock);
 if(busy||modal)return;
 if(s?.phase==='promise')clock=setTimeout(arrive,2350);
 if(auto&&['intro','morning'].includes(s?.phase))clock=setTimeout(next,3700);
}
function render(){
 v.online=!!apiKey&&activeMode==='gemini';
 const view=!s?title(!!getSave()):s.phase==='hub'?(v.detail?profile(s,v.detail):hub(s,v)):s.phase==='promise'?promise(s):s.phase==='play'?play(s,v):narrative(s,auto);
 stage.innerHTML=view;
 if(lab){
  const badge=btn('dev:open','DEV','devBadge','aria-label="開発モード"');
  if(!s)stage.querySelector('.title').insertAdjacentHTML('beforeend',badge);
  else if(s.phase==='play'){
   const tag=stage.querySelector('.location');
   tag.outerHTML=btn('dev:open','<b>DEV</b>'+tag.querySelector('span').outerHTML,'glass location devLocation','aria-label="開発モード"');
  }else if(s.phase==='hub'&&!v.detail){
   const anchor=stage.querySelector('.day');
   anchor.outerHTML=btn('dev:open','DEV','day devDay','aria-label="開発モード"');
  }else if(stage.querySelector('.chapter')){
   stage.querySelector('.chapter').outerHTML=badge;
  }
 }
 if(v.writing&&$('.actionPanel'))$('.actionPanel').scrollTop=9999;
 refresh();
}
function changed(){save();render()}
function show(name,heading,body,glyph='',style='',goBack='close'){
 clearTimeout(clock);stage.inert=true;modal=name;
 sheets.innerHTML=`<div class="veil"><section role="dialog" aria-modal="true" aria-label="${esc(heading)}" class="sheet ${style}"><header>${glyph?`<i>${icon(glyph,23)}</i>`:''}<h3>${esc(heading)}</h3>${goBack?btn(goBack,icon('close'),'muted round','aria-label="閉じる"'):''}</header><div class="sheetBody scroll">${body}</div></section></div>`;
}
function dismiss(){
 if(busy){busy.abort();busy=null}
 modal='';sheets.innerHTML='';stage.inert=false;command=null;refresh();
}
function cancel(){
 const back=modal==='settings'?settingOrigin:modal==='key'?modeOrigin:'';
 dismiss();if(back==='models'&&s?.phase==='play')models();else if(back==='menu')menu();
}
function ask(heading,text,label,callback,glyph='moon'){
 show('ask',heading,`<p class="blurb">${esc(text)}</p>${cta('accept',label)}${btn('close','戻る','cancel')}`,glyph);
 command=callback;
}
function start(){
 dismiss();s=newStory();resetView();v.model=pref;
 addLog(s,'序章',commonIntro[0]);changed();
}
function restore(item){
 if(item.mode==='gemini'&&!apiKey){onlineSlot=item;keyPanel('restore');return}
 if(item.mode==='demo'&&apiKey){lab?.clear();activeMode='demo';apiKey=''}
 dismiss();s=item.s;resetView();v.model=picks.includes(item.model)?item.model:pref;
 activeMode=item.mode==='gemini'&&apiKey?'gemini':'demo';changed();
}
function home(){
 dismiss();save();s=null;resetView();render();
}
function logPage(){
 if(s.phase==='play'){const p=s.scene.pages[s.scene.cursor];addLog(s,p.speaker||'情景',p.text)}
 else if(s.phase==='morning'||s.phase==='intro')addLog(s,s.phase==='intro'?'序章':'朝',(s.phase==='intro'?commonIntro:morning(s))[s.step]);
}
function stepStory(){
 if(s.phase==='play'){
  if(s.scene.cursor===s.scene.pages.length-1)return;
  s.scene.cursor++;
 }else if(s.phase==='intro'||s.phase==='morning'){
  if(s.step<2)s.step++;
  else{s.phase=s.phase==='intro'?'morning':'hub';s.step=0;if(s.phase==='hub'){resetView();return}}
 }else return;
 logPage();
}
function next(){stepStory();changed()}
function arrive(){
 if(!s||s.phase!=='promise')return;
 s.phase='play';logPage();changed();
}
function finish(){
 const meet=s.phase==='play',h=meet?'今日はここまでにする？':'今日は誰にも会わない？';
 ask(h,meet?byId[s.scene.id].name+'と別れて、翌朝に進みます。また会うときは「チャット」から連絡できます。':'アプリを閉じて翌朝へ進みます。残った候補は、明日の朝に入れ替わります。','翌朝へ進む',()=>{
  advanceDay(s);resetView();logPage();changed()
 });
}
function openTab(id){
 v.tab=id;v.detail=null;v.filter='all';v.localTags=s.tags.slice();render();
}
function menu(){
 show('menu','メニュー',devLink()+line('save','セーブ・ロード','save')+line('log','履歴','log')+line('settings','設定','gear')+line('title','タイトルへ','home','ここまで自動保存されます。'),'menu');
}
function slots(loadOnly=false){
 slotTarget=loadOnly?'load':'save';
 let body=loadOnly?'':'<div class="switch">'+btn('save','セーブ','on')+btn('load','ロード')+'</div>';
 for(const n of [1,2,3]){
  const item=getSave('slot'+n),c=byId[item?.s?.scene?.id];
  const dt=item?new Date(item.when).toLocaleString('ja-JP',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'}):'';
  body+=btn('slot:'+n,`<b>0${n}</b><span>${item?item.s.day+'日目　'+(c?c.name+'と待ち合わせ':item.s.phase==='intro'?'序章':'朝'):'空きスロット'}<small>${dt}</small></span>`+icon('next',16),'line',!item&&loadOnly?'disabled':'');
 }
 if(loadOnly&&s)body+=btn('save','セーブへ戻る','cancel');
 show('slots',loadOnly?'ロード':'セーブ',body,'save');
}
function selectSlot(n){
 const k='slot'+n,item=getSave(k);
 if(slotTarget==='load'){
  if(!item)return;
  const run=()=>restore(item);
  if(s)ask('ここから再開しますか？','今の自動セーブを、このデータで置き換えます。','ロードする',run,'save');else run();
 }else{
  const run=()=>{const ok=put(k,snapshot());dismiss();if(ok)toast('スロット '+n+' に保存しました。')};
  if(item)ask('上書きしますか？','このスロットの前のデータは消えます。','上書きする',run,'save');else run();
 }
}
function reader(){
 if(s?.phase!=='play')return;
 const scene=s.scene,paragraphs=[];
 for(const p of scene.pages){
  if(p.continued&&paragraphs.length)paragraphs.at(-1).text+=p.text;
  else paragraphs.push({text:p.text,speaker:p.speaker});
 }
 const count=paragraphs.reduce((n,p)=>n+Array.from(p.text).length,0);
 const text=paragraphs.map(p=>p.speaker?`<p class="quoted"><b>${esc(p.speaker)}</b>「${esc(p.text)}」</p>`:`<p>${esc(p.text)}</p>`).join('');
 show('reader','今回の本文',`<article class="longRead"><small>${esc(byId[scene.id].name)}　/　${count.toLocaleString('ja-JP')}字</small>${text}</article><div class="readEnd">${cta('readEnd','選択肢へ')}</div>`,'log','tall book');
}
function history(){
 let prev=-1;
 const text=s.log.map(row=>{
  const title=prev===row.day?'':'<h4>'+row.day+'日目</h4>';prev=row.day;
  return title+`<p><b>${esc(row.kind)}</b>${esc(row.text)}</p>`;
 }).join('');
 show('log','履歴',`<div class="history">${text}</div>`+devLink()+line('save','セーブ・ロード','save')+line('settings','設定','gear')+line('title','タイトルへ','home'),'log','tall');
 const area=$('.sheetBody');area.scrollTop=Math.max(0,$('.history').offsetHeight-area.offsetHeight+50);
}

const url=(href,label)=>`<a href="${href}" rel="noopener noreferrer" target="_blank">${esc(label)}${icon('out',15)}</a>`;
const legal=url('https://ai.google.dev/gemini-api/terms?hl=ja','利用条件とデータの扱い');
const privacy=`<div class="privacy">18歳以上対象のフィクションです。実在の人の個人情報や機密は入力しないでください。無料枠では、内容がサービス改善や人による確認に使われる場合があります。利用料金は設定によります。<br>${legal}</div>`;
function keyPanel(target='switch',origin=''){
 connectTarget=target;modeOrigin=origin;
 const launch=target==='start'||target==='restore';
 const primary=apiKey?'接続中のキーで'+(launch?'始める':'続ける'):'接続を確認して'+(launch?'始める':'使う');
 show('key',launch?'プレイ前の設定':'Gemini API の設定',`<h2>Gemini API キーの入力</h2>
 <p class="sub">物語の自動生成にはキーが必要です。行動・人物設定・相手との履歴を Google に送信します。</p>
 <div class="keyLabel"><label for="secret">Gemini API キー</label>${url('https://aistudio.google.com/api-keys','キーを取得')}</div>
 <div class="keyInput"><input id="secret" type="password" placeholder="${apiKey?'接続中。変更する場合のみ入力':'キーを貼り付け'}" autocomplete="off" spellcheck="false" autocorrect="off" autocapitalize="off" maxlength="512">${btn('reveal',icon('eye',22),'round','aria-label="キーの表示切り替え"')}</div>
 <div id="keyError" role="alert"></div><small class="safe">${icon('shield',16)}起動中だけ保持。端末のセーブには含めません。</small>
 ${privacy}${cta('connect',primary)}
 ${btn('offline',launch?'キーなしで体験する（固定シナリオ）':apiKey?'キーを解除して体験版へ':'体験版で続ける','cancel')}`,'key');
}
function activeModels(ids){
 known=ids;let kept=picks.filter(id=>ids.includes(id));
 if(!kept.length)kept=defaults.filter(id=>ids.includes(id));
 if(!kept.length)kept=[ids[0]];
 picks=kept;pref=picks.includes(pref)?pref:picks[0];if(!picks.includes(v.model))v.model=pref;
}
function completeKey(){
 const dest=connectTarget;dismiss();
 if(dest==='start'){start();return}
 if(dest==='restore'){const item=onlineSlot;onlineSlot=null;restore({...item,mode:activeMode});return}
 save();render();
 if(dest==='settings')settings(modeOrigin);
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
async function connect(reload=false){
 if(busy)return;
 const input=$('#secret'),key=reload?apiKey:input.value.trim()||apiKey;
 const err=$('#keyError'),control=$(reload?'[data-a="refresh"]':'[data-a="connect"]');
 if(!key){err.textContent='キーを入力するか、下の体験版を選んでください。';input?.focus();return}
 const job=busy=new AbortController(),old=control.innerHTML;control.disabled=true;control.textContent='接続を確認しています…';err.textContent='';
 try{
  const ids=await fetchModels(key,fetch,job.signal);if(busy!==job)return;
  if(input)input.value='';if(apiKey&&apiKey!==key)lab?.clear();apiKey=key;activeMode='gemini';activeModels(ids);busy=null;
  if(reload){settings(settingOrigin);toast('モデル一覧を更新しました。')}else completeKey();
 }catch(e){
  if(busy!==job)return;
  busy=null;control.disabled=false;control.innerHTML=old;err.textContent=(faults[e.code]||faults.network)[1];
 }
}
function models(){
 const count=daily().sent;
 const options=picks.map((id,i)=>btn('model:'+i,`<span>Gemini ${esc(labelFor(id))}<small>この端末で本日 ${Number(count[id]||0)} 回送信</small></span><i>${v.model===id?icon('yes',15):''}</i>`,'selectRow '+(v.model===id?'selected':''))).join('');
 const hint=`<p class="sub small">送信数はこの端末での目安です。実際の上限や料金は ${url('https://aistudio.google.com/rate-limit','Google AI Studio')} で確認できます。</p>`;
 show('models','次の生成に使うモデル',apiKey?`<p class="sub">切り替えても、入力中の文は残ります。</p><div class="selectList">${options}</div>${hint}${line('settings','表示するモデルの設定','tune')}`:
 `<h2>体験版でプレイ中</h2><p class="blurb">決まった場面とキーワードで分岐します。Gemini に接続すると、ここから先の物語を自分の言葉で動かせます。</p>${cta('key','Gemini API に接続')}${btn('close','体験版で続ける','cancel')}`,'');
}
function settings(origin=''){
 settingOrigin=origin;settingPicks=picks.slice();settingFirst=pref;
 show('settings','設定',devLink()+`<h2>生成モデルの設定</h2><p class="sub">プレイ中に切り替えたいモデルを選びます。</p>
 <div class="connectBox">${line('setup',apiKey?'Gemini API　接続済み':'Gemini API　未接続','key',apiKey?'起動中だけ保持　・　変更 / 解除':'キーを登録して一覧を取得')}</div>
 <div class="keyLabel"><b>候補に表示</b><b id="count"></b></div>
 <div class="search">${icon('search',19)}<input id="search" placeholder="モデル名や ID で検索" type="search" autocomplete="off" aria-label="モデル検索"></div>
 <div class="selectList modelList"></div><div class="first"><label for="first">最初に使うモデル</label><select id="first"></select></div>
 <div id="keyError" role="alert"></div>${apiKey?btn('refresh','一覧を再取得 '+icon('sync',16),'link'):'<small>初期候補を表示しています。接続後、使えるモデルを絞り込めます。</small>'}
 ${cta('apply','この内容で保存','yes')}<hr>
 ${s?line('save','セーブ・ロード','save'):line('load','セーブから再開','save')}
 ${line('data','データとプライバシー','shield')}`,'gear','tall');
 drawModels();
}
function drawModels(){
 const q=$('#search').value.toLowerCase().trim();
 $('#count').textContent=settingPicks.length+' 件を選択中';
 $('.modelList').innerHTML=known.map((id,i)=>{
  if(!('gemini '+labelFor(id)+' '+id).toLowerCase().includes(q))return '';
  const selected=settingPicks.includes(id);
  return btn('toggleModel:'+i,`<i>${selected?icon('yes',17):''}</i><span>Gemini ${esc(labelFor(id))}<small>${esc(id)}</small></span>${settingFirst===id?'<em>初期値</em>':''}`,'selectRow '+(selected?'picked':''),'aria-pressed="'+selected+'"')
 }).join('')||'<p class="sub">見つかりませんでした。</p>';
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
 show('data','データとプライバシー',`<p class="blurb">${lab?'開発モードはこのタブのメモリだけで動作します。再読込すると初期状態に戻ります。':'このブラウザに進行状況・自由入力を含む物語・設定・送信数を保存します。'}端末を共用している場合はご注意ください。ゲームのプレイヤー同士でやり取りする機能はありません。</p>
 <p class="blurb">生成は個人の動作確認用です。入力したキーはブラウザのメモリだけで保持し、Google の公式 API に直接送ります。体験版は Gemini を使用しません。</p>${privacy}
 ${btn('erase',lab?'このタブの開発データを消去':'このゲームの全データを消去','outline danger')}${btn('settings','設定に戻る','cancel')}`,'mark');
}
function clearData(){
 apiKey='';activeMode='demo';s=null;onlineSlot=null;resetView();memory.clear();lab?.reset();
 if(!development)try{for(const n of ['auto','slot1','slot2','slot3','counts','prefs'])localStorage.removeItem(prefix+n)}catch{}
 picks=known=defaults.slice();v.model=pref=defaults[0];dismiss();render();toast('このゲームのデータを消去しました。');
}
function errorPanel(code){
 const [h,detail]=faults[code]||faults.network;
 show('error',h,`<p class="blurb">${esc(detail)}</p><div class="held"><b>今回の行動</b>${esc(lastAction)}</div>
 ${['key','missing','quota','request'].includes(code)?cta(code==='key'?'key':'models',code==='key'?'キーを変更':'別のモデルを選ぶ'):code!=='safety'?cta('retry','もう一度送信'):''}
 ${btn('rewrite','内容を書き直す','outline')}${devLink()}${btn('close',v.writing?'入力に戻る':'選択肢に戻る','cancel')}`,'sync');
}
async function act(action){
 if(busy||s?.phase!=='play'||s.scene.cursor!==s.scene.pages.length-1||!action?.trim())return;
 if(guard(action)){toast('API キーを行動欄には入力しないでください。');return}
 lastAction=action.trim();const sc=s.scene;
 if(activeMode==='demo'){
  bookTurn(s,lastAction,demoTurn(s,lastAction));afterTurn();return
 }
 if(!apiKey){keyPanel('switch');return}
 const payload=makePayload(s,lastAction,lab?.prompt);
 if(guard(JSON.stringify(payload))){toast('本文や設定にキーを含めないでください。');return}
 const job=busy=new AbortController(),model=v.model,trace=lab?.begin(model,payload);
 const stats=daily();stats.sent[model]=(stats.sent[model]||0)+1;put('counts',stats);
 show('pending','次の場面を描いています',`<div class="held"><b>Gemini ${esc(labelFor(model))}</b>${esc(lastAction)}</div><p class="sub small">長い場面は生成に時間がかかります。画面はこのままでお待ちください。</p><div class="loading"><i></i><i></i><i></i></div>${btn('close','生成を中止','cancel')}`,'pen','','');
 try{
  const raw=await generate(apiKey,model,payload,job.signal,fetch,trace);
  if(busy!==job||sc!==s?.scene)return;
  if(guard(raw))throw Error('format');
  const turn=interpret(raw,byId[sc.id],sc.pages.at(-1));bookTurn(s,lastAction,turn);
  if(trace)trace.finish(turn.pages.reduce((a,p)=>a+Array.from(p.text).length,0)+'字・'+turn.pages.length+'ページ');
  busy=null;dismiss();afterTurn();
 }catch(e){
  if(busy!==job){trace?.finish('中止');return}
  trace?.finish((faults[e.code]||faults.format)[0]);busy=null;errorPanel(e.code||'format')
 }
}
function afterTurn(){v.draft='';v.writing=false;lastAction='';logPage();changed()}
function write(text=v.draft){
 dismiss();v.writing=true;v.draft=text;render();const area=$('textarea');area.focus({preventScroll:true});area.setSelectionRange(text.length,text.length)
}
function dispatch(action){
 clearTimeout(toastTimer);note.classList.remove('show');
 const [key,value]=action.split(':'),n=Number(value);
 if(busy&&!['close','offline'].includes(key))return;
 switch(key){
  case 'close':cancel();break;
  case 'accept':{const cb=command;dismiss();cb?.();break}
  case 'new':if(getSave())ask('はじめから遊びますか？','自動セーブが新しい物語に置き換わります。手動のセーブは残ります。','新しく始める',()=>keyPanel('start'),'save');else keyPanel('start');break;
  case 'continue':{const item=getSave();if(item)restore(item);break}
  case 'title':home();break;
  case 'next':next();break;
  case 'reader':reader();break;
  case 'readEnd':{
   dismiss();while(s.phase==='play'&&s.scene.cursor<s.scene.pages.length-1)stepStory();
   changed();break
  }
  case 'dev':lab?.handle(value);break;
  case 'auto':auto=!auto;render();break;
  case 'double':while(s.phase==='intro'||s.phase==='morning')stepStory();changed();break;
  case 'menu':menu();break;
  case 'save':slots();break;
  case 'load':slots(true);break;
  case 'slot':selectSlot(n);break;
  case 'log':history();break;
  case 'tab':openTab(value);break;
  case 'filter':v.filter=value;render();break;
  case 'tag':{
   const t=tags[n],picked=v.localTags;
   if(picked.includes(t))v.localTags=picked.filter(a=>a!==t);
   else if(picked.length<3)picked.push(t);else{toast('選べるタグは3つまでです。');return}
   const pos=$('.hubBody').scrollTop;render();$('.hubBody').scrollTop=pos;break
  }
  case 'saveTags':s.tags=v.localTags.slice();save();toast('保存しました。明日の朝から反映されます。');break;
  case 'person':tabScroll=$('.hubBody').scrollTop;v.detail=value;render();break;
  case 'back':v.detail=null;render();$('.hubBody').scrollTop=tabScroll;break;
  case 'like':draftLike(s,value);changed();toast(s.likes.includes(value)?'いいねしました。':'いいねを取り消しました。');break;
  case 'meet':begin(s,value);v.detail=null;changed();break;
  case 'arrive':arrive();break;
  case 'finish':finish();break;
  case 'choose':act(s.scene.actions[n]);break;
  case 'write':write();break;
  case 'choices':v.writing=false;render();break;
  case 'send':act(v.draft);break;
  case 'retry':dismiss();act(lastAction);break;
  case 'rewrite':write(lastAction);break;
  case 'models':models();break;
  case 'model':v.model=picks[n];dismiss();save();if(v.writing)write();else render();break;
  case 'settings':settings(['models','menu'].includes(modal)?modal:'');break;
  case 'data':data();break;
  case 'erase':ask('すべてのデータを消去しますか？','自動・手動のセーブ、設定、履歴が消え、元に戻せません。','消去する',clearData,'mark');break;
  case 'key':keyPanel('switch',modal==='models'?'models':'');break;
  case 'setup':keyPanel('settings',settingOrigin);break;
  case 'refresh':connect(true);break;
  case 'connect':connect();break;
  case 'offline':lab?.clear();apiKey='';activeMode='demo';completeKey();break;
  case 'reveal':{const input=$('#secret');input.type=input.type==='text'?'password':'text';break}
  case 'toggleModel':toggleModel(known[n]);break;
  case 'apply':{
   picks=settingPicks.slice();pref=settingFirst;if(!s||!picks.includes(v.model))v.model=pref;
   put('prefs',{picks,first:pref});save();const dest=settingOrigin;dismiss();render();if(dest==='models')models();toast('設定を保存しました。');break
  }
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-a]');
 if(!b||b.disabled||!b.isConnected||(modal&&stage.contains(b)))return;
 dispatch(b.dataset.a);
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
 if(e.isComposing)return;
 if(e.key==='Escape'){if(modal)cancel();else if(v.writing)dispatch('choices');else if(v.detail)dispatch('back');else if(s)menu();return}
 if(!modal&&!e.repeat&&['Enter',' '].includes(e.key)&&!e.target.closest('button, input, textarea, select, a')&&$('.touchNext')){e.preventDefault();next()}
});
function viewport(){
 const vv=window.visualViewport,r=document.documentElement.style;
 if(vv&&vv.scale!==1)return;
 r.setProperty('--vh',(vv?.height||innerHeight)+'px');r.setProperty('--vy',(vv?.offsetTop||0)+'px');
 if(v.writing&&$('.actionPanel'))$('.actionPanel').scrollTop=9999;
 if(document.activeElement?.id==='secret')document.activeElement.scrollIntoView({block:'nearest'});
}
window.visualViewport?.addEventListener('resize',viewport);window.visualViewport?.addEventListener('scroll',viewport);
window.addEventListener('resize',viewport);window.addEventListener('pageshow',viewport);
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(clock);if($('#secret'))$('#secret').type='password'}else refresh()});
window.addEventListener('pagehide',()=>{if(lab){lab.reset();memory.clear();sheets.innerHTML=''}if($('#secret'))$('#secret').value='';apiKey='';if(busy){busy.abort();busy=null}});
window.addEventListener('pageshow',e=>{if(e.persisted){if(lab){location.reload();return}dismiss();if(!apiKey&&activeMode==='gemini'){render();keyPanel('switch')}}});
viewport();render();

