// Loaded only on an explicit ?debug=1 launch. No Web Storage, headers,
// network calls, analytics, console output or automatic clipboard access.
import {systemPrompt,postMessage,generationOptions} from './story.js?v=48';
import {allowedModel,labelFor} from './gemini.js?v=23';
import {esc,icon,btn,cta} from './ui.js?v=48';

const $=s=>document.querySelector(s);
const sensitive=/^(?:authorization|x-goog-api-key|api[-_]?key|access[-_]?token|refresh[-_]?token|headers|secret|private[-_]?key|thoughtSignature)$/i;
const secretPattern=/(?:AIza[\w-]{24,}|AQ\.[a-z0-9_.:-]{22,}|(?:Bearer|Basic)\s+[a-z0-9.+=/_-]{12,}|(?:sk-|gh[pors]_|github_pat_)[a-z0-9_-]{15,}|-----BEGIN\b.{0,20}PRIVATE KEY)/gi;
function clean(k,v){
 if(sensitive.test(k))return '[非表示]';
 if(v&&typeof v==='object'&&v.thought===true)return {thought:true,text:'[非表示]'};
 return typeof v==='string'?v.replace(secretPattern,'[非表示]'):v;
}
export function safeBody(raw){
 try{return JSON.stringify(JSON.parse(raw),clean,2)}catch{return String(raw).replace(secretPattern,'[非表示]')}
}
export function exportSettings({first,selected,model},prompt,tail=postMessage){
 if(!allowedModel(first)||!allowedModel(model)||!Array.isArray(selected)||!selected.every(allowedModel))throw Error('model');
 // Explicit allowlist: never copy an application state, transcript or API body.
 return JSON.stringify({schema:'machi.prompt-settings.v3',systemPrompt:prompt,finalUserMessage:tail,models:{default:first,active:model,visible:selected},generationConfig:generationOptions},clean,2);
}
function readable(data,outgoing){
 try{
  const obj=JSON.parse(data);
  if(outgoing){
   return ['SYSTEM',obj.systemInstruction?.parts?.map(p=>p.text).join('\n'),'CONTENTS',...(obj.contents||[]).flatMap(c=>c.parts.map(p=>{try{return JSON.stringify(JSON.parse(p.text),null,2)}catch{return p.text}}))].join('\n\n')
  }
  return (Array.isArray(obj)?obj:[obj]).map(x=>x.candidates?.[0]?.content?.parts?.filter(p=>!p.thought).map(p=>p.text).join('')||'').join('')||data;
 }catch{return data}
}
function validPrompt(value,sensitiveValue){
 return value.trim()&&value.length<=24000&&!sensitiveValue(value)&&value===value.replace(secretPattern,'[非表示]')&&!/(?:api[_ -]?key|authorization|x-goog-api-key)\s*[:=]\s*\S/i.test(value);
}
export function createDebug({show,toast,getSettings,sensitiveValue}){
 let edits=systemPrompt,applied=systemPrompt,tail=postMessage,final=postMessage,tab='prompt',timeline=[],index=0,raw=true,number=0;
 function begin(model,payload){
  const serialized=JSON.stringify(payload);
  const row={n:++number,model,time:Date.now(),sent:sensitiveValue(serialized)?'[非表示]':safeBody(serialized),received:'',state:'送信中',status:0};
  timeline=[row,...timeline].slice(0,4);index=0;tab='response';
  return {
   capture(status,body){row.status=status;row.received=sensitiveValue(body)?'[秘密情報を含むため非表示]':safeBody(body)},
   finish(detail){row.elapsed=((Date.now()-row.time)/1000).toFixed(1);row.state=detail}
  }
 }
 function clear(){timeline=[];number=0;tab='prompt';index=0}
 function reset(){clear();applied=edits=systemPrompt;tail=final=postMessage}
 function promptView(){
  return `<div class="devHead"><b>システムプロンプト</b><small id="devDirty">${edits===applied&&tail===final?'適用中':'未適用'}</small></div>
   <textarea id="devPrompt" autocomplete="off" autocorrect="off" spellcheck="false" maxlength="24000" aria-label="システムプロンプトを編集">${esc(edits)}</textarea>
   <div class="devHead"><small id="devLen">${edits.length} 文字</small>${btn('dev:reset','初期値を読み込む','link')}</div>
   <p class="sub">人物・場所別の文法と素材の情報だけを自動で加えます。下の固定文は contents の末尾に付けます。</p>
   <div class="devHead"><b>末尾の固定メッセージ</b></div>
   <textarea id="devTail" autocomplete="off" spellcheck="false" maxlength="4000" aria-label="固定文を編集">${esc(tail)}</textarea>
   ${cta('dev:apply','次の生成から反映','yes')}`;
 }
 function bodies(){
  const outgoing=tab==='request';
  if(!timeline.length)return `<div class="empty">${icon('log',34)}<strong>まだ生成していません</strong><p>このタブで Gemini を使って行動を送ると、送受信を確認できます。キーの確認や体験版の操作は対象外です。</p></div>`;
  const item=timeline[index];
  const body=outgoing?item.sent:item.received||'応答本文はありません。';
  return `<div class="devHead"><select aria-label="確認する送信" id="devRecent">${timeline.map((r,i)=>`<option value="${i}" ${index===i?'selected':''}>#${r.n}　${esc(labelFor(r.model))}　${new Date(r.time).toLocaleTimeString('ja-JP',{hour12:false})}</option>`).join('')}</select></div>
   <div class="devStats"><b>${item.status?'HTTP '+item.status:'未受信'}</b><span>${esc(item.state)}　${item.elapsed?item.elapsed+' 秒':''}</span></div>
   <div class="devHead"><b>${outgoing?'送信':'受信'} BODY</b>${btn('dev:format',raw?'本文を読む':'JSON を見る','link')}</div>
   <pre aria-label="本文" class="scroll">${esc(raw?body:readable(body,outgoing))}</pre>
   <div class="devHead"><small>直近4件。受信はイベント順。キーは除外。</small>${btn('dev:clear','履歴を消去','link')}</div>`;
 }
 function exportView(){
  const settings=getSettings();
  return `<div class="devHead"><b>初期設定として渡す</b></div>
   <p class="sub">適用中のプロンプト・末尾の固定文・生成設定・モデルの選択状態だけを JSON にします。API キーや受信本文、会話履歴、個人のセーブは含めません。</p>
   ${edits!==applied||tail!==final?'<p class="devAlert">未適用の編集は含みません。プロンプト欄で先に反映してください。</p>':''}
   ${cta('dev:copy','設定をコピー','save')}
   <div class="devHead"><small>コピーする内容</small><small id="devCopyStatus" role="status"></small></div>
   <textarea id="devExport" aria-label="コピーする設定のプレビュー" readonly>${esc(exportSettings(settings,applied,final))}</textarea>`
 }
 function open(which=tab){
  tab=which;
  const labels=[['request','送信'],['response','受信'],['prompt','プロンプト'],['export','設定コピー']];
  const nav=labels.map(([k,name])=>btn('dev:'+k,name,tab===k?'selected':'','aria-pressed="'+(tab===k)+'"')).join('');
  const contents=tab==='prompt'?promptView():tab==='export'?exportView():bodies();
  show('dev','開発モード',`<p class="devIntro">このタブ限定。編集・セーブ・送受信記録は再読込で消え、通常版には反映されません。</p>
   <div class="devNav">${nav}</div>${contents}
   <a class="devExit" href="./">通常版へ戻る ${icon('out',15)}</a>`,'tune','tall lab');
 }
 function handle(key){
  if(key==='open'){open();return}
  if(!$('.sheet.lab'))return;
  switch(key){
   case 'prompt':case 'request':case 'response':case 'export':open(key);break;
   case 'format':raw=!raw;open();break;
   case 'reset':edits=systemPrompt;tail=postMessage;open('prompt');break;
   case 'apply':
    if(!validPrompt(edits,sensitiveValue)||!validPrompt(tail,sensitiveValue)){toast('空欄やキーを含む内容は反映できません。');return}
    applied=edits;final=tail;open();toast('次の生成から反映します。');break;
   case 'clear':clear();open('request');break;
   case 'copy':{
    if(!validPrompt(applied,sensitiveValue)||!validPrompt(final,sensitiveValue)){toast('この設定はコピーできません。');return}
    const text=exportSettings(getSettings(),applied,final);
    const fallback=()=>{const area=$('#devExport');if(!area)return;area.focus();area.select();area.setSelectionRange(0,area.value.length);$('#devCopyStatus').textContent='選択して手動でコピーしてください'};
    if(!navigator.clipboard?.writeText){fallback();break}
    navigator.clipboard.writeText(text).then(()=>{if($('#devCopyStatus'))$('#devCopyStatus').textContent='コピーしました。'},fallback);break
   }
  }
 }
 function input(e){
  if(e.target.id==='devRecent'){index=Number(e.target.value);open();return}
  if(e.target.id==='devPrompt')edits=e.target.value;else if(e.target.id==='devTail')tail=e.target.value;else return;
  $('#devDirty').textContent=edits===applied&&tail===final?'適用中':'未適用';$('#devLen').textContent=edits.length+' 文字';
 }
 return {get prompt(){return applied},get tail(){return final},begin,reset,clear,handle,input}
}
