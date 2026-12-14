import test from 'node:test';
import assert from 'node:assert/strict';
import {newStory,byId,cast,begin,enterEncounter,makePayload,bookTurn,syncTurn,rewind,advanceDay,postMessage} from '../story.js';
import {interpret} from '../scene.js';
const opening=(id='go')=>{const s=newStory();s.phase='hub';s.candidates=[id];begin(s,id);s.phase='play';s.scene.cursor=s.scene.pages.length-1;return s};
const u=text=>({role:'user',parts:[{text}]});
const m=text=>({role:'model',parts:[{text}]});
test('本来の対話履歴を、タグと改行を一切加工せず contents の user / model として再送する',()=>{
 const s=opening(),action='橋の補修について聞く。\n「その刻印は何ですか？」',raw='[bg: 橋のたもと]\r\n[剛志] [main] [smile]: "うちの仕事の印なんや。"\r\n[choices: "うなずく" | "手を振る"]\n';
 const request=makePayload(s,action,undefined,'この送信だけの固定末尾');
 assert.deepEqual(request.contents.at(-2),u(action));assert.deepEqual(request.contents.at(-1),u('この送信だけの固定末尾'));
 let t=interpret(raw,byId.go);
 bookTurn(s,action,t);
 syncTurn(s,t,request.contents.at(-2),m(raw));
 const next=makePayload(s,'それから？');
 assert.deepEqual(next.contents.slice(-4),[u(action),m(raw),u('それから？'),u(postMessage)]);
 assert.equal(next.contents.filter(c=>c.parts.some(p=>p.text===postMessage)).length,1);
 assert.ok(!JSON.stringify(next).includes('この送信だけの固定末尾'));
 assert.ok(!JSON.stringify(next).includes('今回の確定履歴'));
});
test('旧保存や途中で切断された本文は読めるが、推測で作った履歴でモデルに書き方を教えない',()=>{
 const s=opening();const legacy='剛志：整形済みの文。';
 s.scene.turns.push({action:'古い操作',body:legacy});
 s.met.go={count:1,nickname:'',archive:[{action:'前回未完了',body:'最後の行が途切れる'}]};
 const payload=makePayload(s,'続きを見たい');
 assert.ok(!JSON.stringify(payload.contents).includes(legacy));assert.ok(!JSON.stringify(payload.contents).includes('最後の行が途切れる'));
 assert.ok(payload.contents.some(c=>c.role==='model'&&c.parts[0].text.includes('[剛志] [main] [neutral]')));
});
test('対面の導入は全員、場所→見つける→主人公左／相手右を一人ずつ。再会でも急に人物を出さない',()=>{
 for(const c of cast){
  const s=opening(c.id),p=s.scene.pages;
  assert.equal(p[0].shot,'establish');assert.ok(p[0].hidden&&p[0].leadHidden);
  assert.ok(p[0].fx.some(x=>x.name==='fade_from_black'));
  assert.equal(p[1].shot,'notice');assert.ok(p[1].hidden&&p[1].leadHidden);
  assert.equal(p[2].shot,'meeting');assert.equal(p[2].portrait,'lead');assert.equal(p[2].speaker,'主人公');
  assert.equal(p.at(-1).shot,'meeting');assert.equal(p.at(-1).portrait,'other');assert.equal(p.at(-1).speaker,c.name);
  advanceDay(s);s.phase='hub';begin(s,c.id);
  assert.deepEqual(s.scene.pages.map(p=>p.shot),['establish','notice','meeting'])
 }
});
test('履歴編集で分岐する時と再会で、確定済みの同じ相手の生の contents を保持する',()=>{
 const s=opening(),first='メモする',raw='[剛志] [main] [smile]: "分かった。何でも聞いて。"'+'\n[choices: "書く" | "戻る"]';
 const ref=interpret(raw,byId.go);
 bookTurn(s,first,ref);syncTurn(s,ref,u(first),m(raw));
 const second='もう一つだけ';bookTurn(s,second,ref);syncTurn(s,ref,u(second),m(raw+'\n'));
 const rewound=rewind(JSON.parse(JSON.stringify(s)),s.log.length-1),q=makePayload(rewound,'別の話');
 assert.ok(q.contents.some(x=>x.role==='model'&&x.parts[0].text===raw));
 assert.ok(!q.contents.some(x=>x.role==='model'&&x.parts[0].text===raw+'\n'));
 advanceDay(s);s.phase='hub';begin(s,'go');assert.ok(makePayload(s,'おかえり').contents.some(x=>x.role==='model'&&x.parts[0].text===raw));
});
test('単一表情のキャラでも表示・非表示が独立し、初期位置は主人公左、相手右',()=>{
 const t=interpret('[chara_hide: 大輔]\n目を閉じた。\n[chara_show: 大輔, position: right, expression: neutral]\n[主人公][main][smile]: "大丈夫。"',byId.dai);
 assert.equal(t.skipped,0);assert.equal(t.pages[0].hidden,true);assert.equal(t.pages[0].leadPosition,'left');assert.equal(t.pages[1].position,'right');assert.equal(t.pages[1].hidden,false);
});

test('旧版で連絡だけ終えたセーブにも導入を適用、すでに読み始めたページは書き換えない',()=>{
 const s=newStory();s.phase='hub';begin(s,'go');
 const old={...s.scene.pages.at(-1),shot:'shoulder'};
 s.scene.pages=[old];assert.ok(enterEncounter(s));assert.equal(s.scene.pages[0].shot,'establish');
 s.scene.pages[0]=old;assert.equal(enterEncounter(s),false);assert.equal(s.scene.pages[0],old)
});
