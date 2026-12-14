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
 assert.deepEqual([...seen],['neighbors','diner','walk']);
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
 assert.ok(system.includes('話者ひとり'));assert.ok(system.includes('主人公は左、相手は右'));
 assert.doesNotMatch(system,/position: left|position: right/u);
});
test('単位なしの演出秒数とミリ秒、ズーム倍率は旧作の記法でも読める',async()=>{
 const {interpret,byId}=await import('../story.js');
 const fx=param=>interpret('[direction: slow_zoom, '+param+']\n表情が変わった。',byId.go).pages[0].fx[0];
 assert.equal(fx('duration: 2').ms,2000);assert.equal(fx('duration: 0.6s').ms,600);
 assert.equal(fx('duration: 600').ms,600);assert.equal(fx('duration: 450ms').ms,600);
 assert.equal(fx('').ms,3400);assert.equal(fx('duration: 12s').ms,8000);
 assert.equal(fx('scale: 1.23').scale,1.23);assert.equal(fx('zoom=4').scale,1.35);
});

test('6人の導入は場所→姿に気付く→主人公の反応→相手。再会は短く違う描写',async()=>{
 const {cast,bookTurn,demoTurn,rewind}=await import('../story.js');
 const arrivals=new Set(),asides=new Set(),reunions=new Set(),mornings=new Set();
 for(const c of cast){
  const s=newStory();s.phase='hub';s.candidates=[c.id];begin(s,c.id);
  assert.equal(s.scene.pages.length,4);
  const [place,see,think,say]=s.scene.pages;
  assert.equal(place.shot,'establish');assert.equal(place.leadHidden&&place.hidden,true);
  assert.equal(see.shot,'notice');assert.equal(see.speaker,'');arrivals.add(see.text);
  assert.equal(think.shot,'meeting');assert.equal(think.portrait,'lead');assert.equal(think.speaker,'主人公');assert.equal(think.kind,'thought');
  assert.ok(['neutral','smile','embarrassed','flustered','serious','angry'].includes(think.leadEmotion));asides.add(think.text);
  assert.equal(say.speaker,c.name);assert.equal(say.text,c.hi);assert.equal(say.shot,'meeting');assert.equal(say.portrait,'other');assert.deepEqual(s.scene.actions,c.open);
  assert.doesNotMatch(JSON.stringify(makePayload(s,'話す')),/establish|shoulder|reverse/);
  s.phase='play';s.scene.cursor=3;const a='「マコトって呼んで」';bookTurn(s,a,demoTurn(s,a));
  const replay=rewind(s,s.log.length-1);assert.equal(replay.scene.cursor,2);assert.equal(replay.scene.pages[0].shot,'notice');
  advanceDay(s);mornings.add(s.yesterday);s.phase='hub';begin(s,c.id);
  assert.equal(s.scene.pages.length,3);assert.equal(s.scene.pages[0].shot,'establish');
  assert.match(s.scene.pages[1].text,/マコト/);reunions.add(s.scene.pages[1].text.replace(c.name,''));
  assert.equal(s.scene.pages[2].text,c.again);assert.equal(s.scene.reunion,true);
 }
 assert.deepEqual([arrivals.size,asides.size,reunions.size,mornings.size],[6,6,6,6])
});
test('固定の対面導入はタグ付きの台本。見た目・改ページ用の識別子は Gemini に渡さない',()=>{
 const s=newStory();s.phase='hub';begin(s,'go');s.phase='play';s.scene.cursor=3;
 const text=makePayload(s,'声をかける').contents.find(c=>c.role==='model').parts[0].text;
 assert.match(text,/\[主人公\] \[thought\] \[flustered\]/u);
 assert.match(text,/\[剛志\] \[main\] \[neutral\]:/u);
 assert.doesNotMatch(text,/duet|meeting|establish|reverse|主人公の心の声：/u);
});
test('プロフィールは二度の書き直しから最後のひとことへ。書きかけは残さない',async()=>{
 const {trialLine}=await import('../opening.js');
 const draft=prologue.at(-2);assert.ok(draft.draft);assert.ok(!draft.bio);
 assert.equal(trialLine('「恋人募'),'恋人募');
 assert.equal(trialLine('「恋人募集中」と打って'),'恋人募集中');
 assert.equal(trialLine('「恋人募集中」と打って、消す。'),'恋人');
 assert.equal(trialLine('「恋人募集中」と打って、ひと文字ずつ消していく。'),'');
 assert.equal(trialLine('「恋人募集中」と打って、消す。\n「友だちから」も'),'友だちから');
 assert.equal(trialLine(draft.copy),'');assert.ok(prologue.at(-1).bio.includes('餃子'));
});
test('履歴は繰り返した自分の台詞を一度だけ表示し、考え事・小声・分割文と選択のインデックスを保つ',async()=>{
 const {storyLog}=await import('../ui.js');
 const log=[
 {day:1,kind:'あなた',text:'「あれは？」',replay:{}},
 {day:1,kind:'主人公',text:'あれは？'},
 {day:1,kind:'剛志',text:'あの',more:true},
 {day:1,kind:'剛志',text:'橋や。',continued:true},
 {day:1,kind:'主人公',text:'あれは？',voice:'thought'},
 {day:1,kind:'あなた',text:'手を振る',replay:{}},
 {day:1,kind:'剛志',text:'手を振る',voice:'whisper'},
 {day:2,kind:'地の文',text:'翌朝。'}
 ];
 const before=JSON.stringify(log),rows=storyLog(log);
 assert.deepEqual(rows.map(x=>x.index),[0,2,4,5,6,7]);assert.equal(rows[1].text,'あの橋や。');
 assert.equal(rows[2].voice,'thought');assert.equal(rows[4].voice,'whisper');assert.equal(JSON.stringify(log),before);
 assert.equal(storyLog([log[0],log[4]]).length,2);assert.equal(storyLog([log[0],{...log[1],day:2}]).length,2);
});
test('普通の名前のやりとりで剛志の特殊な発光表情に切り替わらない',async()=>{
 const {bookTurn,demoTurn}=await import('../story.js');const s=newStory();s.phase='hub';begin(s,'go');s.phase='play';s.scene.cursor=2;
 for(let n=0;n<6;n++){const t=demoTurn(s,'なんて呼べばいい？');assert.ok(t.pages.every(x=>x.emotion!=='serious'));bookTurn(s,'なんて呼べばいい？',t)}
});

test('体験版の6人×最初の2択には、その人の言葉で選んだ行動への返事がある',async()=>{
 const {cast,demoTurn,bookTurn}=await import('../story.js');
 const replies=new Set();
 for(const c of cast){
  const s=newStory();s.phase='hub';s.candidates=[c.id];begin(s,c.id);s.phase='play';s.scene.cursor=2;
  for(const action of c.open){
   const out=demoTurn(s,action);assert.equal(out.pages.length,2);assert.equal(out.actions.length,2);
   assert.equal(out.pages[1].speaker,c.name);replies.add(out.pages[1].text);
   for(const page of out.pages){assert.ok(c.faces.includes(page.emotion));if(page.cg)assert.ok(c.art[page.cg].includes(page.focus))}
  }
  if(c.id==='dai'){
   const t=demoTurn(s,c.open[0]);assert.match(t.pages[1].text,/餃子/);bookTurn(s,c.open[0],t);
   const reply=demoTurn(s,t.actions[1]);assert.match(reply.pages.at(-1).text,/四皿/);
   const legacy=newStory();delete legacy.opening;legacy.phase='hub';begin(legacy,c.id);legacy.phase='play';
   assert.ok(!JSON.stringify(demoTurn(legacy,c.open[0])).includes('餃子'));
  }
 }
 assert.equal(replies.size,12)
});

test('食堂で目にした二人と、まだ想像の中の二人。大輔の選択にだけ呼応する',async()=>{
 const {demoTurn,bookTurn,rewind}=await import('../story.js');
 assert.equal(prologue[0].art,'neighbors');assert.equal(prologue[0].shot,'dish');
 assert.equal(prologue[2].art,'neighbors');assert.equal(prologue[4].art,'diner');
 for(const second of [0,1])for(const third of [0,1]){
  const s=newStory();s.phase='hub';begin(s,'dai');s.phase='play';s.scene.cursor=2;
  for(const choice of [0,second,third]){
   const a=s.scene.actions[choice];bookTurn(s,a,demoTurn(s,a));s.scene.cursor=s.scene.pages.length-1
  }
  const [wish,answer]=s.scene.pages;
  assert.equal(wish.shot,'daydream');assert.equal(wish.kind,'thought');assert.equal(wish.speaker,'主人公');
  assert.equal(wish.site,'遊歩道');assert.equal(answer.site,wish.site);assert.equal(answer.shot,undefined);
  assert.equal(answer.speaker,'大輔');assert.ok(!JSON.stringify(makePayload(s,'見上げる')).includes('daydream'));
  assert.ok(!makePayload(s,'見上げる').systemInstruction.parts[0].text.includes('booth'));
  const back=rewind(s,s.log.length-1);assert.ok(!back.scene.pages.some(p=>p.shot==='daydream'));
  assert.ok(!demoTurn(back,'やっぱり今はやめる').pages.some(p=>p.shot==='daydream'));
 }
});
test('続きがあれば再開を優先。進み具合だけを示し、会った人と自由入力は出さない',async()=>{
 const {title}=await import('../ui.js');
 const initial=title(null);
 assert.match(initial,/data-a="new"/);assert.ok(!initial.includes('data-a="continue"'));
 const s=newStory();assert.match(title(s),/序章/);s.day=11;s.phase='hub';begin(s,'go');s.phase='play';
 s.scene.pages.at(-1).text='今日だけの話';
 const again=title(s);assert.match(again,/11日目/);assert.ok(!/今日だけの話|剛志/.test(again));
 assert.ok(again.indexOf('data-a="continue"')<again.indexOf('data-a="new"'));
 assert.match(again,/data-a="continue" class="cta/);
});
test('再会した次の朝は、相手ごとに異なる場面を思い返す。出会いの抽選は従来どおり',async()=>{
 const {cast}=await import('../story.js');
 const words=new Set();
 for(const c of cast){
  const s=newStory();s.phase='hub';s.candidates=[c.id];begin(s,c.id);s.phase='play';advanceDay(s);
  const first=s.yesterday;s.phase='hub';begin(s,c.id);s.phase='play';advanceDay(s);
  assert.notEqual(first,s.yesterday);assert.equal(frame(s).copy,s.yesterday);
  assert.equal(frame(s).art,'quiet');s.step=1;assert.ok(frame(s).notify);assert.equal(frame(s).art,'morning');
  assert.ok(!s.candidates.includes(c.id));words.add(s.yesterday.replaceAll(c.name,''));
  s.phase='hub';advanceDay(s);assert.equal(frame(s).art,'morning');assert.notEqual(s.yesterday,first);
 }
 assert.equal(words.size,6);
});

test('改ページは約物、日本語の結合文字、末尾20文字未満を置き去りにしない',async()=>{
 const {paginate}=await import('../scene.js');
 for(const group of ['…？」「','……','――','。','、ちょっと','は\u3099','👨🏽‍💻','☕️','🧑‍🤝‍🧑']){
  for(let n=61;n<295;n+=3){
   const x='文'.repeat(n)+group+'先'.repeat(n%69+17)+'。',p=paginate(x);
   assert.equal(p.join(''),x);assert.ok(p.every(q=>graphemes(q).length<=109));
   assert.deepEqual(p.flatMap(graphemes),graphemes(x));
   if(p.length>1)assert.ok(graphemes(p.at(-1)).length>=20);
   for(let i=1;i<p.length;i++){
    assert.doesNotMatch(p[i],/^[。、！？）」』っょ]/u);
    assert.doesNotMatch(p[i-1],/[「『（]$/u);
    if(/[―…]$/u.test(p[i-1]))assert.doesNotMatch(p[i],/^[―…]/u);
   }
  }
 }
});
test('句読点が続いても最後まで一度に打ち、間は一度だけ置く',()=>{
 for(const end of ['……','！？','。」','……？」','、』']){
  const p=planText('前'+end+'後',40);
  for(let i=2;i<p.length-1;i++)assert.equal(p[i].at-p[i-1].at,25);
  assert.ok(p.at(-1).at-p.at(-2).at>25&&p.at(-1).at-p.at(-2).at<=105)
 }
});
test('序章で保存した一言と主人公の見た目。旧版の一言は変更しない',async()=>{
 const {hub}=await import('../ui.js');
 const s=newStory();s.phase='hub';s.tags=['筋トレ','読書'];
 const panel=localTags=>hub(s,{tab:'own',localTags});
 assert.match(panel(['筋トレ']),/餃子のうまい店.*ひとりじゃ/s);
 assert.match(panel(['筋トレ']),/未保存　1 \/ 3/);assert.doesNotMatch(panel(['読書','筋トレ']),/未保存/);
 assert.deepEqual(s.tags,['筋トレ','読書']);delete s.opening;
 assert.match(panel(s.tags),/まずは、会ってみたいです/);assert.doesNotMatch(panel(s.tags),/餃子のうまい店/);
});
