import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newStory,begin,makePayload,advanceDay} from '../story.js';
import {frame,prologue,legacyIntro} from '../opening.js';
import {planText,paceFrom,graphemes,positionAt} from '../letters.js';

test('序章は食堂→帰り道→最初の朝へ。以前の途中セーブでは当時の3ページを維持',()=>{
 const s=newStory(),seen=new Set();
 assert.ok(prologue.length>=7&&prologue.length<=12);
 for(let i=0;i<prologue.length;i++){
  s.step=i;const p=frame(s);
  assert.equal(p.copy,prologue[i].copy);assert.ok(p.copy.length>0&&p.copy.length<90);
  assert.equal(p.last,i===prologue.length-1);seen.add(p.art);
 }
 assert.deepEqual([...seen],['diner','walk']);
 delete s.opening;
 for(let i=0;i<3;i++){s.step=i;assert.equal(frame(s).copy,legacyIntro[i]);assert.equal(frame(s).last,i===2)}
});
test('朝は通知と主人公をカードと重ねない。アプリを開く前に結果を変えない',()=>{
 const s=newStory();s.phase='morning';const initial=s.candidates.slice();
 s.step=0;assert.equal(frame(s).art,'morning');assert.ok(!frame(s).notify);
 s.step=1;assert.ok(frame(s).notify);assert.equal(frame(s).art,'morning');
 s.step=2;assert.ok(!frame(s).notify);assert.equal(frame(s).art,'sunrise');
 assert.ok(frame(s).last);assert.deepEqual(initial,s.candidates);
 const last=frame(s).copy;s.phase='hub';advanceDay(s);s.step=2;
 assert.notEqual(frame(s).copy,last);
});
test('導入専用の小道具はGemini台本や送信末尾を上書きしない',()=>{
 const s=newStory();s.phase='hub';begin(s,'go');s.phase='play';
 const payload=makePayload(s,'手を振る');
 assert.ok(payload.systemInstruction.parts[0].text.includes('1000文字以上'));
 assert.equal(payload.contents.at(-1).parts[0].text,'今回の行動の続きをお願いします。');
 assert.ok(!JSON.stringify(payload).includes('餃子'));
});
test('表示速度は元の40字/秒が標準。即時表示・不正値・端末の低モーションを区別',()=>{
 assert.equal(paceFrom(undefined),40);assert.equal(paceFrom(0),0);assert.equal(paceFrom(120),40);
 assert.equal(paceFrom(10),10);assert.equal(paceFrom(100),100);assert.equal(paceFrom(50,true),0);
 assert.equal(paceFrom('60'),40);assert.equal(paceFrom(NaN),40);
});
test('濁点・異体字セレクタ・絵文字の途中で止めず、会話に小さな間をつける',()=>{
 const text='は\u3099🌙👨🏽‍💻☕️。次';
 const gs=graphemes(text);assert.deepEqual(gs,['は\u3099','🌙','👨🏽‍💻','☕️','。','次']);
 const p=planText(text,40);
 assert.equal(p.length,gs.length);
 assert.equal(p[1].at-p[0].at,25);assert.ok(p.at(-1).at-p.at(-2).at>25);
 assert.equal(positionAt(p,0),gs[0].length);
 assert.equal(positionAt(p,25),gs[0].length+gs[1].length);
 assert.equal(positionAt(p,1e5),text.length);assert.equal(positionAt([],30),0);
 assert.equal(positionAt(planText(text,0),0),text.length);
 assert.equal(positionAt(planText('',40),0),0);
});
test('主人公と相手の表情・表示状態・位置を独立させる。異なる人物名には割り当てない',async()=>{
 const {interpret,byId}=await import('../story.js');
 const src=['[chara_show: 主人公, position: left, expression: embarrassed]','空を見た。','[剛志][main][angry]: "待て。"','[主人公][thought][smile]: （そう来たか）','[chara_hide: 主人公]','二人で歩いた。','[chara_show: 主人公, position: right, expression: flustered]','足を止めた。','[主人公] [main] [unknown]: "無効"','[choices: "振り向く" | "見送る"]'];
 const t=interpret(src.join('\n'),byId.go);
 assert.equal(t.skipped,1);assert.equal(t.pages.length,5);
 const [a,b,c,d,e]=t.pages;
 assert.equal(a.leadVisible,true);assert.equal(a.leadPosition,'left');assert.equal(a.leadEmotion,'embarrassed');
 assert.equal(b.emotion,'angry');assert.equal(b.leadEmotion,'embarrassed');
 assert.equal(c.leadEmotion,'smile');assert.equal(c.emotion,'angry');assert.equal(c.text,'そう来たか');
 assert.ok(d.leadHidden);assert.equal(d.hidden,false);
 assert.equal(e.leadPosition,'right');assert.equal(e.leadEmotion,'flustered');
 assert.equal(t.visual.leadEmotion,'flustered');
 const s=newStory();s.phase='hub';begin(s,'dai');
 const system=makePayload(s,'続ける').systemInstruction.parts[0].text;
 assert.ok(system.includes('chara_show: 主人公'));assert.ok(!system.includes('chara_show: 大輔'));
});
test('単位なしの演出秒数とミリ秒、ズーム倍率は旧作の記法でも読める',async()=>{
 const {interpret,byId}=await import('../story.js');
 const fx=param=>interpret('[direction: slow_zoom, '+param+']\n表情が変わった。',byId.go).pages[0].fx[0];
 assert.equal(fx('duration: 2').ms,2000);assert.equal(fx('duration: 0.6s').ms,600);
 assert.equal(fx('duration: 600').ms,600);assert.equal(fx('duration: 450ms').ms,450);
 assert.equal(fx('scale: 1.23').scale,1.23);assert.equal(fx('zoom=4').scale,1.35);
});
