// Browser-only, operator test mode. Never persist keys or send them via URLs.
// No remote scripts, relays, implicit retries or automatic model changes.
export const defaults=['gemini-4-hydrogen','gemini-3.8-flash','gemini-flash-lite-latest'];
export const names={'gemini-4-hydrogen':'4 Hydrogen','gemini-3.8-flash':'3.8 Flash','gemini-flash-lite-latest':'Flash-Lite Latest','gemini-3.5-flash-lite':'3.5 Flash-Lite'};
export function labelFor(id){return names[id]||id.replace(/^gemini-/,'').replace(/-/g,' ')}
export function allowedModel(id){return typeof id==='string'&&/^gemini-[a-z0-9][a-z0-9_.-]{0,84}$/i.test(id)&&!/(?:imagen|image|vision|tts|robotics|audio|embedding|computer-use|live|transcribe|deep-research|translate|realtime)/i.test(id)}
export class ApiFault extends Error{constructor(code,status){super(code);this.code=code;if(code==='network'&&[502,503,504].includes(status))this.temporaryService=true}}
const root='https://generativelanguage.googleapis.com/v1beta/models';
async function call(path,key,payload,signal,send,trace=null,stream=null){
 if(!key||/[\s\u0000-\u001f]/.test(key)||key.length>512)throw new ApiFault('key');
 const controller=new AbortController(),abort=()=>controller.abort(),watch=setTimeout(abort,payload?180000:18000);
 signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)abort();
 try{
  const headers={'x-goog-api-key':key};
  const opts={method:payload?'POST':'GET',headers,signal:controller.signal,redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',credentials:'omit'};
  if(payload){opts.body=JSON.stringify(payload);headers['Content-Type']='application/json'}
  const res=await send(root+path,opts);
  if(trace&&payload&&(!stream||!res.ok)){
   // Debug receives only the response body and numeric status, never headers.
   try{const raw=await res.clone().text();trace.capture(res.status,raw.replaceAll(key,'[非表示]'))}catch{}
  }
  if(!res.ok){
   let reason='';
   if(res.status===400){try{const j=await res.json();reason=j.error?.details?.[0]?.reason||''}catch{}}
   throw new ApiFault(res.status===429?'quota':res.status===404?'missing':[401,403].includes(res.status)||reason.includes('API_KEY')||(!payload&&res.status===400)?'key':res.status===400?'request':'network',res.status)
  }
  if(stream)return await stream(res);
  return await res.json()
 }catch(e){if(e instanceof ApiFault)throw e;throw new ApiFault(signal?.aborted?'cancel':'network')}
 finally{clearTimeout(watch);signal?.removeEventListener('abort',abort)}
}
export async function fetchModels(key,send=fetch,signal=null){
 const ids=new Set();let next='';let pages=0;
 do{
  const data=await call('?pageSize=1000'+(next?'&pageToken='+encodeURIComponent(next):''),key,null,signal,send);
  for(const item of data.models||[]){
   const id=(item.name||'').replace(/^models\//,'');
   if(allowedModel(id)&&item.supportedGenerationMethods?.includes('generateContent'))ids.add(id);
  }
  next=data.nextPageToken||'';
 }while(next&&++pages<8);
 // models.list can omit aliases. A read-only models.get is enough to offer
 // a known alias on a project; no requests are made to generate content here.
 for(const id of defaults)if(!ids.has(id)){
  try{const item=await call('/'+id,key,null,signal,send);if(item.supportedGenerationMethods?.includes('generateContent'))ids.add(id)}
  catch(e){if(e.code==='cancel'||e.code==='quota')throw e}
 }
 if(!ids.size)throw new ApiFault('missing');
 return [...defaults.filter(id=>ids.has(id)),...[...ids].filter(id=>!defaults.includes(id)).sort()];
}
// Do not render thoughts, provider-blocked content or non-text parts.
// For partial failures the caller keeps only the complete lines already seen.
function eventText(obj,key){
 if(obj.error){
  const n=Number(obj.error.code);
  throw new ApiFault(n===429?'quota':n===401||n===403?'key':n===404?'missing':'network',n);
 }
 const candidate=obj.candidates?.[0];
 const end=candidate?.finishReason;
 if(obj.promptFeedback?.blockReason||['SAFETY','RECITATION','BLOCKLIST','PROHIBITED_CONTENT','SPII','IMAGE_SAFETY'].includes(end))throw new ApiFault('safety');
 const text=candidate?.content?.parts?.filter(p=>!p.thought&&typeof p.text==='string').map(p=>p.text).join('')||'';
 if(text.includes(key))throw new ApiFault('format');
 return {text,end}
}
export async function generate(key,model,body,signal,send=fetch,trace=null,onPart=null){
 if(!allowedModel(model))throw new ApiFault('missing');
 const path='/'+model+':streamGenerateContent?alt=sse';
 return call(path,key,body,signal,send,trace,async res=>{
  let combined='',stopped=false;
  const events=[];
  const accept=obj=>{
   if(trace)events.push(obj);
   const {text,end}=eventText(obj,key);
   if(text){
    combined+=text;
    if(combined.includes(key))throw new ApiFault('format');
    if(combined.length>48000)throw new ApiFault('length');
    onPart?.(text);
   }
   if(end==='MAX_TOKENS')throw new ApiFault('length');
   if(end==='STOP')stopped=true;
   if(end&&end!=='STOP'&&end!=='FINISH_REASON_UNSPECIFIED')throw new ApiFault('format');
  };
  const parse=data=>{
   if(!data||data==='[DONE]')return;
   let value;try{value=JSON.parse(data)}catch{throw new ApiFault('format')}
   if(Array.isArray(value))value.forEach(accept);else accept(value)
  };
  try{
   if(!res.body||/application\/json/i.test(res.headers.get('content-type')||''))parse(await res.text());
   else{
    const reader=res.body.getReader(),utf=new TextDecoder();let rest='',plain='',pending='',sse=false;
    const line=l=>{
     l=l.replace(/\r$/,'');
     if(l.startsWith('data:')){
      sse=true;
      const data=l.slice(5).trim();
      if(pending)pending+='\n';
      pending+=data;
      // Gemini sends a JSON object per data line. Also allow multi-line SSE.
      try{JSON.parse(pending)}catch{if(pending!=='[DONE]')return}
      const record=pending;pending='';parse(record);
     }else if(!l.trim()){if(pending){parse(pending);pending=''}}
     else if(!sse&&!/^(?:event:|:|id:|retry:)/.test(l))plain+=l+'\n';
    };
    try{
     for(;;){
      const {done,value}=await reader.read();if(done)break;
      rest+=utf.decode(value,{stream:true});
      const lines=rest.split('\n');rest=lines.pop();for(const l of lines)line(l);
      if(rest.length+plain.length+pending.length>1500000)throw new ApiFault('length');
     }
     const tail=rest+utf.decode();if(tail)line(tail);
     if(pending)parse(pending);if(!sse&&plain)parse(plain);
    }finally{reader.cancel().catch(()=>{});reader.releaseLock()}
   }
   if(!combined)throw new ApiFault('format');
   if(!stopped)throw new ApiFault('network');
   return combined
  }finally{
   if(trace)trace.capture(res.status,JSON.stringify(events.length===1?events[0]:events).replaceAll(key,'[非表示]'));
  }
 });
}
export function pacificDay(now=new Date()){
 return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
}

