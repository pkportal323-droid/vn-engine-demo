import {test} from 'node:test';
import assert from 'node:assert/strict';
import {interpret} from '../scene.js';
import {byId,begin,enterEncounter,makePayload,newStory} from '../story.js';
import {frame,trialLine} from '../opening.js';

test('会話の立ち絵は一人。地の文は直前、showは指定人物、hideは保持中の相手に戻す',()=>{
 const a=interpret(['[剛志] [main] [smile]: "こっちや。"', '川を見た。','[主人公] [thought] [serious]: "どうしよう。"', '息をひとつ吸った。','[chara_hide: 主人公]','風が吹いた。','[chara_show: 主人公, position: left, expression: smile]','靴音が近づく。'].join('\n'),byId.go);
 assert.deepEqual(a.pages.map(x=>x.portrait),['other','other','lead','lead','other','lead']);
 assert.equal(a.pages[1].emotion,'smile');
 assert.equal(a.pages[3].leadEmotion,'serious');
 assert.equal(a.visual.portrait,'lead');
 const s=newStory();s.phase='hub';begin(s,'dai');enterEncounter(s);
 assert.deepEqual(s.scene.pages.map(x=>x.portrait),['','','lead','other']);
});
test('CGフォーカスは登録済みの実CGのみ。立ち絵は対象外、無効な命令で現在画角を変えない',()=>{
 const a=interpret(['[cg: steel]','[cg_focus: mark]','橋の下で立ち止まった。','[cg: riverside]','[cg_focus: lamp]','灯りが揺れた。','[cg_focus: mark]','前と同じ画角のまま。','[cg_end]','[cg_focus: lamp]','場面を見渡した。'].join('\n'),byId.go);
 assert.deepEqual(a.pages.map(x=>[x.cg,x.focus]),[['','full'],['riverside','lamp'],['riverside','lamp'],['','full']]);
 assert.equal(a.skipped,4);assert.ok(!Object.hasOwn(byId.go.art,'steel'));
 const s=newStory();s.phase='hub';begin(s,'go');enterEncounter(s);
 const sent=makePayload(s,'空を見上げる');
 assert.doesNotMatch(sent.systemInstruction.parts[0].text,/steel|position: left|position: right/u);
 assert.match(sent.systemInstruction.parts[0].text,/CG表示中のみ/u);
 assert.match(sent.systemInstruction.parts[0].text,/1000文字以上/u);
});
test('暗転中の次ターンも黒のまま。明転で正常に戻る',()=>{
 const a=interpret('[direction: fade_to_black, duration: 300ms]\n暗がりの中で言葉を聞いた。',byId.go);
 assert.equal(a.pages[0].black,true);assert.equal(a.visual.black,true);
 const b=interpret('もうひとつ声がした。\n[direction: fade_from_black, duration: 200ms]\n窓の向こうが見えた。',byId.go,a.visual);
 assert.deepEqual(b.pages.map(x=>x.black),[true,false]);assert.ok(!b.visual.black);
});
test('スマホは2稿ごとに現実的な間を取り、一度に1文字ずつ消す',()=>{
 const s=newStory();s.step=8;const f=frame(s);
 const match=[...f.copy.matchAll(/「([^」]+)」/gu)];
 assert.equal(match.length,2);
 for(const m of match){
  const close=m.index+m[0].length,erase=f.copy.indexOf('消',close);
  assert.ok(erase-close>=12);assert.equal(trialLine(f.copy.slice(0,erase)),m[1]);
  assert.equal(trialLine(f.copy.slice(0,erase+1)).length,m[1].length-1);
  assert.equal(trialLine(f.copy.slice(0,erase+2)).length,m[1].length-2);
 }
 assert.equal(trialLine(f.copy),'');
});
