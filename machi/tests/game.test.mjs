import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cast,byId,newStory,roll,weight,begin,advanceDay,draftLike,bookTurn,makePayload,syncTurn,postMessage,interpret,demoTurn,systemPrompt,rewind,upgradeLog,SceneReader} from '../story.js';
import {allowedModel,fetchModels,generate,ApiFault} from '../gemini.js';
const opener=()=>{const s=newStory();s.phase='hub';begin(s,'go');return s};
const raw=t=>'[bg: 橋のたもと]\n[chara_show: 剛志, expression: smile]\n[剛志] [main] [smile]: "'+t+'"\n[choices: "名前を聞く" | "川辺を歩く"]';
test('最初に剛志。6人とも成人。1日3人まで・重複なし',()=>{
 let s=newStory();assert.equal(s.candidates[0],'go');assert.equal(cast.length,6);assert.ok(cast.every(c=>c.age>=20));
 for(let i=0;i<85;i++){let ids=roll(s);assert.ok(ids.length<=3);assert.equal(ids.length,new Set(ids).size)}
});
test('タグといいねが翌日の重みに影響。未マッチから会えない',()=>{
 const s=newStory();s.phase='hub';s.candidates=['go'];const c=cast[1];const w=weight(s,c);
 draftLike(s,c.id);assert.ok(weight(s,c)>w);s.tags=[c.tags[0]];assert.ok(weight(s,c)>w+.10);
 assert.deepEqual(s.candidates,['go']);assert.throws(()=>begin(s,c.id));assert.equal(s.phase,'hub');
 advanceDay(s);assert.equal(s.day,2);assert.equal(s.likes.length,0);
});
test('会った人は再会のみ。二重終了を無視',()=>{
 const s=opener();s.phase='play';advanceDay(s);assert.equal(s.met.go.last,1);assert.equal(s.day,2);
 assert.ok(!s.candidates.includes('go'));advanceDay(s);assert.equal(s.day,2);s.phase='hub';begin(s,'go');assert.ok(s.scene.reunion)
});
test('文法・表情とCGのスコープ。外部の命令は実行しない',()=>{
 const c=byId.go,m=interpret(raw('夕方もええな。'),c);
 assert.equal(m.pages[0].emotion,'smile');assert.equal(m.actions.length,2);
 assert.equal(interpret('[jump: ending]\n'+raw('残る'),c).skipped,1);
 assert.throws(()=>interpret('[大輔] [main] [smile]: "別人"\n[choices: "A" | "B"]',c));
 assert.equal(interpret('あと一歩。',c).fallback,true);assert.equal(interpret('あと一歩。\n[choices: "jump" -> next | "B"]',c).fallback,true);
 const r=interpret('[cg: steel]\n[cg_focus: face]\n顔を上げた。\n[cg: riverside]\n[cg_focus: lamp]\n川が光った。\n[choices: "A" | "B"]',c);
 assert.equal(r.skipped,2);assert.equal(r.pages[0].cg,'');assert.equal(r.pages[0].focus,'full');assert.equal(r.pages[1].focus,'lamp');
});
test('毎回、相手の履歴・専用文法のみ、末尾の固定文は一回',()=>{
 const s=opener();s.phase='play';s.met.yu={archive:[{action:'別人の秘密'}]};
 const answer=raw('見覚えあるな。'),turn=interpret(answer,byId.go);
 bookTurn(s,'話題を振る',turn);
 syncTurn(s,turn,{role:'user',parts:[{text:'話題を振る'}]},{role:'model',parts:[{text:answer}]});
 const p=makePayload(s,'名前を聞く');let z=JSON.stringify(p);
 assert.equal(p.contents.at(-1).parts[0].text,postMessage);assert.ok(z.includes('話題を振る'));assert.ok(!z.includes('別人の秘密'));
 assert.ok(z.includes('riverside'));assert.ok(!z.includes('steel'));assert.ok(!z.includes('ユニットバス'));assert.equal(z.split(postMessage).length,2);
});
test('固定シナリオも選択と自由入力で分岐し、全員と再会できる',()=>{
 let s=newStory();for(const c of cast){s.phase='hub';s.candidates=[c.id];begin(s,c.id);s.phase='play';
 let str='なんて呼べばいい？',t=demoTurn(s,str);assert.ok(t.pages.some(p=>p.text.includes(c.name)));bookTurn(s,str,t);
 for(let i=0;i<5;i++){const a=s.scene.actions[0];bookTurn(s,a,demoTurn(s,a));assert.equal(s.scene.actions.length,2)}
 advanceDay(s)}assert.deepEqual(s.candidates,[]);assert.equal(Object.keys(s.met).length,cast.length);
});
test('APIキーはURLに付けず、モデルを検査し、生成エラーを区別する',async()=>{
 assert.equal(allowedModel('gemini-3.8-flash'),true);assert.equal(allowedModel('../bad'),false);
 const stub=async(url,req)=>{assert.equal(new URL(url).hostname,'generativelanguage.googleapis.com');assert.ok(!url.includes('localdummy'));assert.equal(req.headers['x-goog-api-key'],'localdummy');return new Response(JSON.stringify({models:[{name:'models/gemini-3.8-flash',supportedGenerationMethods:['generateContent']},{name:'models/gemini-image',supportedGenerationMethods:['generateImages']}]}))};
 assert.ok((await fetchModels('localdummy',stub)).includes('gemini-3.8-flash'));
 await assert.rejects(()=>generate('localdummy','gemini-3.8-flash',{},null,async()=>new Response('{}',{status:429})),e=>e instanceof ApiFault&&e.code==='quota');
 await assert.rejects(()=>generate('localdummy','gemini-3.8-flash',{},null,async()=>new Response('{"promptFeedback":{"blockReason":"SAFETY"}}')),e=>e instanceof ApiFault&&e.code==='safety');
});

test('剛志の橋の会話は通常の立ち絵、ベンチの動画だけ寄れる。呼び名の引継ぎはそのまま',()=>{
 const s=opener();s.phase='play';const a='この橋は？';const bridge=demoTurn(s,a);
 assert.ok(bridge.pages.every(p=>!p.cg&&p.focus==='full'));assert.match(bridge.pages[0].text,/革エプロン/);
 bookTurn(s,a,bridge);const b='ベンチに座る';const river=demoTurn(s,b);assert.equal(river.pages[0].cg,'riverside');assert.equal(river.pages[0].focus,'lamp');
 bookTurn(s,b,river);const nick='「マコトって呼んで」';bookTurn(s,nick,demoTurn(s,nick));
 advanceDay(s);s.phase='hub';begin(s,'go');assert.match(s.scene.pages.find(p=>p.shot==='notice').text,/マコト/);
});
test('単一背景・単一表情の人には不要な変更文法を渡さない',()=>{
 const s=newStory();s.phase='hub';begin(s,'dai');const text=makePayload(s,'手を振る').systemInstruction.parts[0].text;
 assert.ok(text.includes('wave'));assert.ok(!text.includes('steel'));
 assert.match(text,/話者ひとり。主人公は左、相手は右/);assert.doesNotMatch(text,/position:| \/ focus \/ /);
 assert.ok(text.includes('chara_show: 話者, expression: 表情'));assert.ok(!text.includes('[bg:'));
});
test('生成失敗で利用中の場面・履歴が変わらない',()=>{
 const s=opener();s.phase='play';const before=JSON.stringify(s);
 for(const invalid of ['[jump: ending]','<script>','[bg: 不明]\n[choices: "A" | "B"]']){
  assert.throws(()=>bookTurn(s,'行動',interpret(invalid,byId.go)));
  assert.equal(JSON.stringify(s),before)
 }
});

test('Flash-Lite の話者省略は対面中の一人だけ。選択肢の改行と全角区切りも解釈',()=>{
 const parse=line=>interpret('[bg: 橋のたもと]足音が近づいた。\n'+line+'\n［choices：\n「声をかける」｜\n「手を振る」\n］',byId.go);
 const t=parse('[main] [neutral]: "来たか。"');
 assert.deepEqual(t.actions,['声をかける','手を振る']);
 assert.equal(t.pages[1].speaker,'剛志');assert.equal(t.pages[1].text,'来たか。');
 assert.equal(parse('[剛志][smile]：「よかった」').pages[1].emotion,'smile');
 for(const bad of ['[大輔][main][neutral]: "来たか"','[main][unknown]: "あ"','[jump: other]','[not_main][smile]: "あ"'])assert.equal(parse(bad).skipped,1);
});

test('長い段落を削らず、画面ごとに分ける。分割前の本文に復元できる',()=>{
 const body='少し前を歩いていた剛志が、川沿いのベンチのそばでふと振り返った。🌇'.repeat(96);
 const t=interpret(raw(body),byId.go);
 assert.ok(t.pages.length>14);assert.ok(Array.from(body).length>2000);
 assert.equal(t.pages.map(p=>p.text).join(''),body);
 assert.ok(t.pages.every(p=>Array.from(p.text).length<=109&&p.speaker==='剛志'));
 assert.equal(t.pages[0].continued,false);assert.equal(t.pages.at(-1).more,false);
 assert.equal(t.pages[1].continued,true);assert.equal(t.pages[1].more,true);
});

test('既定は本文1000文字以上。編集後も人物専用文法と末尾の固定文を維持',()=>{
 const s=opener(),p=makePayload(s,'誘う');
 assert.ok(p.systemInstruction.parts[0].text.includes('1000文字以上'));
 assert.ok(p.generationConfig.maxOutputTokens>=8192);
 const q=makePayload(s,'誘う','静かな筆致。');
 assert.ok(q.systemInstruction.parts[0].text.startsWith('静かな筆致。'));
 assert.ok(q.systemInstruction.parts[0].text.includes('riverside'));
 assert.equal(q.contents.at(-1).parts[0].text,postMessage);
 assert.deepEqual(cast.map(c=>c.place),['川沿い','遊歩道','公園','玄関','古書店','喫茶店']);
 assert.ok(cast.every(c=>!Object.hasOwn(c,'town')));
});

test('設定コピーは許可項目のみ。受信本文で認証情報や非表示パートを隠す',async()=>{
 const {exportSettings,safeBody}=await import('../debug.js');
 const model='gemini-flash-lite-latest';
 const s=JSON.parse(exportSettings({first:model,selected:[model],model,apiKey:'dummy',history:'ひみつ',body:'送信文'},'叙景を丁寧に。'));
 assert.deepEqual(Object.keys(s).sort(),['schema','systemPrompt','finalUserMessage','generationConfig','models'].sort());
 assert.deepEqual(s.models,{default:model,active:model,visible:[model]});assert.equal(s.finalUserMessage,postMessage);
 assert.doesNotMatch(JSON.stringify(s),/dummy|ひみつ|送信文/);
 const clean=safeBody(JSON.stringify({headers:{authorization:'dummy'},apiKey:'dummy',parts:[{text:'表示部分'},{thought:true,text:'ひみつ'}]}));
 assert.match(clean,/表示部分/);assert.doesNotMatch(clean,/dummy|ひみつ/);
});

test('生成エラーの本文はキーを伏せて開発画面に渡す。出力切れも自動再送しない',async()=>{
 let calls=0,receipt;
 const send=async()=>{calls++;return new Response(JSON.stringify({error:{message:'localdummy は上限に達しました'}}),{status:429})};
 const trace={capture(status,body){receipt={status,body}}};
 const run=fn=>generate('localdummy','gemini-flash-lite-latest',{},null,fn,trace);
 await assert.rejects(()=>run(send),e=>e.code==='quota');assert.equal(calls,1);
 assert.equal(receipt.status,429);assert.match(receipt.body,/上限/);assert.doesNotMatch(receipt.body,/localdummy/);
 await assert.rejects(()=>run(async()=>{calls++;return new Response(JSON.stringify({candidates:[{finishReason:'MAX_TOKENS'}]}))}),e=>e.code==='length');
 assert.equal(calls,2);
});

test('既定の固定文・役割・末尾本文は交換可能。プロバイダー固有の安全設定は変更しない',()=>{
 assert.equal(systemPrompt,'現代日本のビジュアルノベルの小説家としてシナリオを執筆してください。地の文が少なめのライトノベル風の文体にしてください。\n【分量】1回の応答で、地の文と台詞の本文だけで必ず日本語1000文字以上。');
 assert.deepEqual(new Set(cast.map(c=>c.role)),new Set(['タチ','ウケ','リバ']));
 const s=opener(),p=makePayload(s,'行動','変更本文','変更末尾');
 assert.equal(p.contents.at(-1).parts[0].text,'変更末尾');assert.equal(p.safetySettings,undefined);
 assert.equal(p.systemInstruction.parts[0].text.split('\n\n')[0],'変更本文');
 assert.ok(!JSON.stringify(p).includes('2000文字'));assert.ok(cast.every(c=>!Object.hasOwn(c,'at')));
 assert.ok(p.systemInstruction.parts[0].text.includes('fade_to_black'));
});
test('内部ID、空行、全角区切り、壊れた構文が混ざっても正常行を残す',()=>{
 const t=interpret('一行目。\n[dai] [main] [neutral]: "二行目。"\n[bad: unknown]\n[choices: "途中"\n三行目。\n[主人公] [thought]: "四行目。"\n[choices: "A" | "B"]',byId.dai);
 assert.deepEqual(t.pages.map(p=>p.text),['一行目。','二行目。','三行目。','四行目。']);
 assert.equal(t.pages[1].speaker,'大輔');assert.equal(t.pages.at(-1).speaker,'主人公');
 assert.equal(t.skipped,2);assert.deepEqual(t.actions,['A','B']);
});
test('画面演出18種。暗転中の語り、解除、立ち絵、位置、心の声、小声、全画面、動画・画角',async()=>{
 const {effects}=await import('../scene.js');assert.equal(new Set(effects).size,18);
 for(const fx of effects){
  const t=interpret('[direction: '+fx+', duration: 0.6s]\n一行。',byId.go);
  assert.equal(t.pages[0].fx[0].name,fx);assert.equal(t.pages[0].fx[0].ms,600);
 }
 const lines=['[chara_hide: 剛志]','[direction: fade_to_black]','[fullscreen_text]','静寂。','[fullscreen_text_end]','[direction: fade_from_black]','[chara_show: go, position: "left", expression: smile]','[剛志][whisper: 主人公][smile]: "声"','[cg: "riverside"]','[cg_focus: "lamp"]','[cg_rate: 1.5]','[主人公][side]: "なるほど"','[cg_end]','[choices: "A" | "B"]'];
 const t=interpret(lines.join('\n'),byId.go);
 assert.equal(t.skipped,0);const [a,b,c]=t.pages;assert.ok(a.black&&a.fullscreen&&a.hidden);assert.ok(!b.black&&!b.fullscreen&&!b.hidden);
 assert.equal(b.position,'left');assert.equal(b.to,'主人公');assert.equal(b.kind,'whisper');
 assert.equal(c.cg,'riverside');assert.equal(c.focus,'lamp');assert.equal(c.rate,1.5);assert.equal(c.kind,'side');
 assert.equal(t.visual.cg,'');assert.equal(t.visual.rate,1);
 assert.equal(interpret('[cg: riverside]\n[cg_rate: 2]\n通常表示。',byId.dai).skipped,2);
});
test('ストリーミングでは改行ごとに確定し、切断時は未完の末尾だけを捨てる',async()=>{
 const seen=[],r=new SceneReader(byId.dai,{},p=>seen.push(p.text));
 r.push('最');assert.equal(seen.length,0);r.push('初。\r\n[dai] [main] [neutral]: "次');
 assert.deepEqual(seen,['最初。']);r.push('。"\n途切れ');assert.deepEqual(seen,['最初。','次。']);
 const done=r.finish({partial:true});assert.ok(done.fallback);assert.equal(done.pages.length,2);
 const events=[{candidates:[{content:{parts:[{text:'表示する。\n'},{thought:true,text:'非表示'}]}}]},{error:{code:429}}];
 const data=events.map(e=>'data: '+JSON.stringify(e)+'\r\n\r\n').join(''),bytes=new TextEncoder().encode(data);
 const send=async(url,opts)=>{
  assert.ok(url.endsWith(':streamGenerateContent?alt=sse'));assert.equal(opts.method,'POST');
  return new Response(new ReadableStream({start(w){for(let i=0;i<bytes.length;i+=7)w.enqueue(bytes.slice(i,i+7));w.close()}}),{headers:{'Content-Type':'text/event-stream'}})
 };
 const parts=[];await assert.rejects(()=>generate('localdummy','gemini-flash-lite-latest',{},null,send,null,t=>parts.push(t)),e=>e.code==='quota');
 assert.deepEqual(parts,['表示する。\n']);
});
test('過去の行動直前に戻す。別日からの再生成でも後続履歴・呼び名は含めない',()=>{
 const s=opener();s.phase='play';s.scene.cursor=1;
 const index=s.log.length;bookTurn(s,'「タロウって呼んで」',interpret(raw('では、タロウさん。'),byId.go));
 bookTurn(s,'二つ目の行動',interpret(raw('二つ目の返事。'),byId.go));advanceDay(s);
 const saved=JSON.stringify(s),newer=JSON.parse(saved),fork=rewind(newer,index),next=rewind(newer,index+1);
 assert.equal(fork.day,1);assert.equal(fork.scene.turns.length,0);assert.equal(fork.scene.nickname,'');
 assert.equal(next.scene.turns.length,1);assert.equal(next.scene.nickname,'タロウ');
 assert.equal(next.scene.cursor,next.scene.pages.length-1);assert.deepEqual(next.met,{});
 assert.ok(!JSON.stringify(makePayload(next,'別の行動')).includes('二つ目'));
 bookTurn(next,'別の行動',interpret(raw('新しい展開。'),byId.go));
 assert.equal(JSON.stringify(s),saved);assert.ok(!JSON.stringify(next.log).includes('二つ目'));
});
test('従来のセーブでも対面中のログと履歴がそろう行動は再生成可能',()=>{
 const s=opener();s.phase='play';s.scene.cursor=1;
 // Reproduce an actual two-page legacy encounter, without the new reverse shot.
 s.scene.pages=s.scene.pages.slice(1).filter(p=>p.speaker!=='主人公').map(({shot,hidden,leadHidden,...p})=>p);
 for(const p of s.scene.pages)s.log.push({day:1,kind:p.speaker||'地の文',text:p.text});
 const i=s.log.length;bookTurn(s,'挨拶',interpret(raw('こんばんは。'),byId.go));delete s.log[i].replay;delete s.replayPool;
 upgradeLog(s);const fork=rewind(s,i);
 assert.equal(fork.scene.turns.length,0);assert.equal(fork.scene.pages.length,2);assert.equal(fork.scene.pages[1].speaker,'剛志');
});
