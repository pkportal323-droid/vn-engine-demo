// Browser-only, operator test mode. Never persist keys or send them via URLs.
// No remote scripts, relays, implicit retries or automatic model changes.
export const defaults=['gemini-4-hydrogen','gemini-3.8-flash','gemini-flash-lite-latest'];
export const names={'gemini-4-hydrogen':'4 Hydrogen','gemini-3.8-flash':'3.8 Flash','gemini-flash-lite-latest':'Flash-Lite Latest','gemini-3.5-flash-lite':'3.5 Flash-Lite'};
export function labelFor(id){return names[id]||id.replace(/^gemini-/,'').replace(/-/g,' ')}
export function allowedModel(id){return typeof id==='string'&&/^gemini-[a-z0-9][a-z0-9_.-]{0,84}$/i.test(id)&&!/(?:imagen|image|vision|tts|robotics|audio|embedding|computer-use|live|transcribe|deep-research|translate|realtime)/i.test(id)}
export class ApiFault extends Error{constructor(code){super(code);this.code=code}}
const root='https://generativelanguage.googleapis.com/v1beta/models';
async function call(path,key,payload,signal,send,trace=null){
 if(!key||/[\s\u0000-\u001f]/.test(key)||key.length>512)throw new ApiFault('key');
 const controller=new AbortController(),abort=()=>controller.abort(),watch=setTimeout(abort,payload?180000:18000);
 signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)abort();
 try{
  const headers={'x-goog-api-key':key};
  const opts={method:payload?'POST':'GET',headers,signal:controller.signal,redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',credentials:'omit'};
  if(payload){opts.body=JSON.stringify(payload);headers['Content-Type']='application/json'}
  const res=await send(root+path,opts);
  if(trace&&payload){
   // Debug receives only the response body and numeric status, never headers.
   try{const raw=await res.clone().text();trace.capture(res.status,raw.replaceAll(key,'[非表示]'))}catch{}
  }
  if(!res.ok){
   let reason='';
   if(res.status===400){try{const j=await res.json();reason=j.error?.details?.[0]?.reason||''}catch{}}
   throw new ApiFault(res.status===429?'quota':res.status===404?'missing':[401,403].includes(res.status)||reason.includes('API_KEY')||(!payload&&res.status===400)?'key':res.status===400?'request':'network')
  }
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
export async function generate(key,model,body,signal,send=fetch,trace=null){
 if(!allowedModel(model))throw new ApiFault('missing');
 const obj=await call('/'+model+':generateContent',key,body,signal,send,trace),candidate=obj.candidates?.[0];
 if(obj.promptFeedback?.blockReason||['SAFETY','RECITATION','BLOCKLIST','PROHIBITED_CONTENT','SPII','IMAGE_SAFETY'].includes(candidate?.finishReason))throw new ApiFault('safety');
 if(candidate?.finishReason==='MAX_TOKENS')throw new ApiFault('length');
 if(!candidate||candidate.finishReason&&candidate.finishReason!=='STOP')throw new ApiFault('format');
 const text=candidate.content?.parts?.filter(p=>!p.thought&&p.text).map(p=>p.text).join('');
 if(!text||text.includes(key))throw new ApiFault('format');
 return text;
}
export function pacificDay(now=new Date()){
 return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
}
