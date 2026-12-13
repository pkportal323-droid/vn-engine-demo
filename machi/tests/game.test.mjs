import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cast,byId,newStory,roll,weight,begin,advanceDay,draftLike,bookTurn,makePayload,postMessage,interpret,demoTurn} from '../story.js';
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
 assert.throws(()=>interpret('[jump: ending]\n'+raw('×'),c));
 assert.throws(()=>interpret('[大輔] [main] [smile]: "別人"\n[choices: "A" | "B"]',c));
 assert.throws(()=>interpret('あと一歩。',c));assert.throws(()=>interpret('あと一歩。\n[choices: "jump" -> next | "B"]',c));
 const r=interpret('[cg: steel]\n[cg_focus: face]\n顔を上げた。\n[cg: riverside]\n[cg_focus: face]\n川が光った。\n[choices: "A" | "B"]',c);
 assert.equal(r.pages[0].focus,'face');assert.equal(r.pages[1].focus,'full');
});
test('毎回、相手の履歴・専用文法のみ、末尾の固定文は一回',()=>{
 const s=opener();s.phase='play';s.met.yu={archive:[{action:'別人の秘密'}]};
 bookTurn(s,'話題を振る',interpret(raw('見覚えあるな。'),byId.go));
 const p=makePayload(s,'名前を聞く');let z=JSON.stringify(p);
 assert.equal(p.contents.at(-1).parts[0].text,postMessage);assert.ok(z.includes('話題を振る'));assert.ok(!z.includes('別人の秘密'));
 assert.ok(z.includes('steel'));assert.ok(!z.includes('ユニットバス'));assert.equal(z.split(postMessage).length,2);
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

test('剛志の橋とベンチは個別の画角、呼び名は再会にも反映',()=>{
 const s=opener();s.phase='play';const a='この橋は？';const steel=demoTurn(s,a);
 assert.equal(steel.pages[0].focus,'mark');assert.equal(steel.pages[1].focus,'face');
 bookTurn(s,a,steel);const b='ベンチに座る';const river=demoTurn(s,b);assert.equal(river.pages[0].cg,'riverside');assert.equal(river.pages[0].focus,'lamp');
 bookTurn(s,b,river);const nick='「マコトって呼んで」';bookTurn(s,nick,demoTurn(s,nick));
 advanceDay(s);s.phase='hub';begin(s,'go');assert.match(s.scene.pages[0].text,/マコト/);
});
test('単一背景・単一表情の人には不要な変更文法を渡さない',()=>{
 const s=newStory();s.phase='hub';begin(s,'dai');const text=makePayload(s,'手を振る').systemInstruction.parts[0].text;
 assert.ok(text.includes('wave'));assert.ok(!text.includes('steel'));
 assert.ok(!text.includes('chara_show:'));assert.ok(!text.includes('[bg:'));
});
test('生成失敗で利用中の場面・履歴が変わらない',()=>{
 const s=opener();s.phase='play';const before=JSON.stringify(s);
 for(const invalid of ['[jump: ending]','<script>','[bg: 不明]\n本文\n[choices: "A" | "B"]']){
  assert.throws(()=>bookTurn(s,'行動',interpret(invalid,byId.go)));
  assert.equal(JSON.stringify(s),before)
 }
});
