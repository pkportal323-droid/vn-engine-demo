import {effects,movies,defaultActions,leadFaces} from './scene.js?v=4';
export {SceneReader,interpret} from './scene.js?v=4';
// machi — story model, kept independent of the UI, storage and network.
// Actor ids, backgrounds, expressions, CGs and their regions are allowlists.
export const tags = ['会社員','筋トレ','散歩','アウトドア','読書','珈琲','料理','犬好き','ランニング','写真','釣り','映画'];
export const cast = [
 {id:'go',name:'剛志',age:39,job:'橋梁工事の鉄工職人',body:'183 cm  /  96 kg',role:'タチ',
   tags:['筋トレ','犬好き','釣り'],place:'川沿い',sites:['橋のたもと','川沿いのベンチ'],
   faces:['neutral','serious','smile','embarrassed','flustered','angry'],art:{steel:['full','face','mark'],riverside:['full','lamp']},
   line:'仕事帰り。会って相性を見たい。',bio:'普段は鉄工所で働いてます。口数は少ないけど、気が合えばよく笑います。仕事帰りなら作業着のままで。',voice:'物静かで愛想を振りまかない。打ち解けると軽い関西弁。自分が補修した橋の話になると饒舌。',
   meet:'日が傾いた川辺。作業用の革エプロンをつけた大柄な男が、手すりから体を起こした。',hi:'剛志です。……写真より怖い？\n今、笑ったつもりやねんけど。',open:['笑って、手を差し出す','「この橋、直してるんですか？」'],detail:'ここの継ぎ目、俺が直したんよ。誰も見んとこやけど、通るたびに気になる。',hook:'橋の継ぎ目の話をした。',invite:'ちょっと座ろか。缶コーヒー、どっちがええ？',again:'また来てくれたんや。今度はちゃんと笑えてるやろ？'},
 {id:'dai',name:'大輔',age:34,job:'営業職',body:'178 cm  /  89 kg',role:'リバ',
   tags:['会社員','筋トレ','散歩'],place:'遊歩道',sites:['遊歩道'],faces:['neutral'],art:{wave:['full','face','hand']},
   line:'まず会ってみよう。あとは二人で。',bio:'日が落ちる頃、川沿いを歩くのが好き。気が合ったら時間を気にせずに過ごしたい。',voice:'率直で気取らない。人の話を聞くときは少し首を傾ける。',
   meet:'川面を渡る風が、緑のシャツを揺らす。写真と同じ顔が、こちらを見て片手を上げた。',hi:'お、こっち。すぐ分かったよ。\nこのあと、どうしたい？',open:['川沿いを少し歩く','もう少し近くで話す'],detail:'あの奥の建物、七時になると窓の明かりが一斉に消えるんだ。ちょっと見てて。',hook:'川沿いの灯りを眺めた。',invite:'そろそろ腹減らない？　もう少しここにいる？',again:'前よりいい風だ。あんたに会うと歩く時間が長くなるな。'},
 {id:'haru',name:'晴人',age:29,job:'スポーツトレーナー',body:'175 cm  /  81 kg',role:'ウケ',
   tags:['ランニング','アウトドア','筋トレ'],place:'公園',sites:['桜並木'],faces:['neutral'],art:{runner:['full','face','hand']},
   line:'短い時間でも、会えたら嬉しい！',bio:'明るいうちにさくっと。走るのはひとりでも、休憩はふたりがいい。',voice:'快活。敬語の中にときどき本音が漏れて照れる。',
   meet:'薄い花びらが風に舞うたび、黄色いランニングシャツが少しずつ近づいてきた。',hi:'お待たせしました！　実は、少し前からあそこの角で待ってました。',open:['「もしかして緊張してる？」','一緒にストレッチをする'],detail:'この道、毎日走ってるんです。今日だけ、曲がり角までやけに長く感じたな。',hook:'桜の下でひと休みした。',invite:'冷たいの、買いません？　ひと息ついたら、もうちょい一緒にいたいです。',again:'今日はまっすぐ来ました。わかります？　ちょっとだけ、慣れたんです。'},
 {id:'shu',name:'修平',age:41,job:'設計事務所勤務',body:'182 cm  /  95 kg',role:'タチ',
   tags:['会社員','料理','映画'],place:'玄関',sites:['玄関'],faces:['neutral'],art:{doorway:['full','face']},
   line:'うちでのんびり。気軽にどうぞ。',bio:'今日は家でゆっくりしたい気分。無理せず、お互いのペースが合えば。',voice:'柔らかい低い声で話す。慎重で、相手にきちんと確かめる。',
   meet:'チャイムを鳴らす前に扉が開き、髭の男がばつの悪そうな顔で笑った。',hi:'あ、ごめん。玄関でずっと待ってた。\n……ひとまず、ここで話す？',open:['「そのシャツ、似合ってる」','手土産の袋を渡す'],detail:'この照明、自分で選んだんだ。だいぶ明るすぎたかな。君の顔を見たら、これでよかった。',hook:'玄関灯の話で笑い合った。',invite:'もうちょっと話したいな。君がよければだけど。',again:'今日はチャイムを待とうと思ってたのに、また開けちゃったな。'},
 {id:'yu',name:'悠人',age:33,job:'図書館司書',body:'175 cm  /  84 kg',role:'ウケ',
   tags:['読書','珈琲','散歩'],place:'古書店',sites:['店先'],faces:['neutral'],art:{book:['full','face','book']},
   line:'落ち着いたところで、二人きりで。',bio:'本屋に寄った帰りです。初めて会う人とは、焦らず目を見て話したい。',voice:'丁寧で少し照れ屋。好きな本の話になると早口になる。',
   meet:'古書店の前。店先に一人、読みかけの本を閉じたり開いたりしている男がいる。',hi:'すみません、本に夢中になって。……いや、実は同じ行をずっと読んでました。',open:['どんな本か聞いてみる','目を合わせて笑う'],detail:'短編集なんです。いちばん好きな話は二ページしかなくて。……よかったら、隣で読みます？',hook:'二ページの短編を読んだ。',invite:'読み終わっても、もう少し一緒にいられますか。',again:'この間の続き、見つけましたよ。きっと気に入ると思って。'},
 {id:'sei',name:'誠',age:44,job:'自家焙煎の喫茶店主',body:'180 cm  /  92 kg',role:'リバ',
   tags:['珈琲','料理','写真'],place:'喫茶店',sites:['カウンター'],faces:['neutral'],art:{roast:['full','face']},
   line:'店を閉めたあとなら、ゆっくり。',bio:'ひと仕事終えた夜に、肩の力を抜ける相手を探してます。甘い物は好き？',voice:'気風がよく、相手をからかうのも好き。ときどき関西弁がのぞく。',
   meet:'看板はもう消えている。ガラス戸の向こうで、白い顎髭の男が手招きしていた。',hi:'いらっしゃい……あかんな、職業病や。\n今日はお客さんやなかったね。',open:['「じゃあ、お邪魔します」','カウンターの隣を勧める'],detail:'閉店後にだけ出す豆があるんよ。苦いけど、最後にちょっと甘い。',hook:'閉店後の店でコーヒーを飲んだ。',invite:'そろそろ一杯だけ淹れよか。ええ香りするで。',again:'今日こそ、いらっしゃいは言わんぞ。……おかえり。'}
];
export const byId=Object.fromEntries(cast.map(c=>[c.id,c]));
export const commonIntro=['この街での暮らしにも、少しずつ慣れてきた。けれど休日の朝は、まだ手持ち無沙汰だ。','昨夜、ふと思い立って入れたアプリ。プロフィールに書いたのは、ただひと言。','「まずは、会ってみたいです。」'];
export function newStory(){return {v:3,opening:4,day:1,phase:'intro',step:0,candidates:['go','dai','haru'],met:{},tags:[],likes:[],scene:null,yesterday:'',log:[]}}
export function weight(s,c){return 1+.05*c.tags.filter(t=>s.tags.includes(t)).length+(s.likes.includes(c.id)?.10:0)}
export function roll(s,rnd=Math.random){
 let pool=cast.filter(c=>!s.met[c.id]),out=[];
 const n=Math.min(pool.length,1+Math.floor(rnd()*3));
 while(pool.length&&out.length<n){let t=rnd()*pool.reduce((a,c)=>a+weight(s,c),0),k=pool.findIndex(c=>(t-=weight(s,c))<=0);out.push(pool.splice(k<0?0:k,1)[0].id)}
 return out;
}
export function draftLike(s,id){
 if(!byId[id]||s.met[id]||s.candidates.includes(id))return;
 s.likes=s.likes.includes(id)?s.likes.filter(k=>k!==id):[...s.likes,id];
}
export function addLog(s,kind,text,extra={}){s.log=[...s.log,{day:s.day,kind,text,...extra}].slice(-200)}
function page(c,text,speaker='',emotion='neutral',extra={}){return {text,speaker,emotion,site:c.sites[0],cg:'',focus:'full',...extra}}
export function begin(s,id){
 if(s.phase!=='hub'||!Object.hasOwn(byId,id)||(!s.candidates.includes(id)&&!s.met[id]))throw Error('今は会えません');
 const c=byId[id],seen=s.met[id],again=!!seen,nickname=seen?.nickname;
 const lead=again?(nickname? '「'+nickname+'」と、聞き覚えのある声がした。振り向くと、'+c.name+'が笑っている。':c.name+'を見つけた。前回よりも近いところで、自然に足を止めた。'):c.meet;
 s.phase='promise';s.step=0;s.scene={id,reunion:again,cursor:0,turns:[],nickname:nickname||'',pages:[page(c,lead,'',again&&id==='go'?'smile':'neutral'),page(c,again?c.again:c.hi,c.name,again&&id==='go'?'smile':'neutral')],actions:again?['「また会いたかった」','前に会った日の話をする']:c.open.slice()};
 addLog(s,'連絡',c.name+'にメッセージを送った。');
}
export function advanceDay(s){
 if(!['hub','play'].includes(s.phase))return;
 const sc=s.scene;
 if(s.phase==='play'&&sc){
   const c=byId[sc.id],old=s.met[c.id]||{count:0,archive:[]};
   const last=sc.turns.at(-1),topic=last?last.action.slice(0,25):c.place+'で顔を合わせた。';
   s.met[c.id]={count:old.count+1,last:s.day,topic,nickname:sc.nickname,archive:[...old.archive,...sc.turns].slice(-12)};
   s.yesterday=c.name+'と別れたときの表情が、ふと頭に浮かんだ。';
   addLog(s,'帰り道',c.name+'と別れた。');
 }else{s.yesterday='昨日はひとりで、のんびり過ごした。';addLog(s,'休日','今日は誰にも会わなかった。')}
 s.day++;s.phase='morning';s.step=0;s.scene=null;s.candidates=roll(s);s.likes=[];
}
export function morning(s){
 return [s.yesterday||'カーテンの隙間から、朝日が差してる。',s.candidates.length?'スマホが短く震えた。通知に写る見慣れない顔が、少し気になった。':'今朝は新しい通知がない。前に会った人を、また誘ってみようか。','コーヒーをひと口飲んで、アプリを開いた。'];
}
export function bookTurn(s,action,t){
 if(s.phase!=='play'||!s.scene||!t.pages.length||!t.actions.length)throw Error('turn');
 const sc=s.scene;
 const replay=checkpoint(s);
 const m=action.match(/(?:「|^)([ぁ-ゖァ-ヺ一-龯A-Za-z]{1,8})(?:って|と)呼んで/);
 if(m&&!['なん','何','どう'].includes(m[1])) sc.nickname=m[1];
 const pair={action,body:t.pages.map(p=>(p.speaker&&!p.continued?p.speaker+'：':'')+p.text).join('\n')};
 sc.turns=[...sc.turns,pair].slice(-24);sc.visual=t.visual;sc.pages=t.pages;sc.actions=t.actions;sc.cursor=0;addLog(s,'あなた',action,{replay});trimPool(s);
}
// Snapshots retain small references to past turns, not recursively nested saves.
// No key, draft, model setting or raw response is part of a checkpoint.
function checkpoint(s,current=s.scene){
 const pool=s.replayPool??={};
 const pack=list=>(list||[]).map(row=>{
  for(const id of Object.keys(pool))if(pool[id].action===row.action&&pool[id].body===row.body)return id;
  const id=String(s.replaySeq=(s.replaySeq||0)+1);pool[id]={action:row.action,body:row.body};return id
 });
 const met=Object.fromEntries(Object.entries(s.met).map(([k,c])=>[k,{...c,archive:pack(c.archive)}]));
 const scene={...current,pages:current.pages.slice(-3),cursor:Math.min(2,current.pages.length-1),turns:pack(current.turns)};
 return {day:s.day,candidates:s.candidates.slice(),tags:s.tags.slice(),likes:s.likes.slice(),yesterday:s.yesterday,met,scene};
}
function trimPool(s){
 if(!s.replayPool)return;
 const used=new Set();
 for(const row of s.log)if(row.replay){
  row.replay.scene.turns.forEach(k=>used.add(k));
  for(const c of Object.values(row.replay.met))c.archive.forEach(k=>used.add(k))
 }
 for(const k of Object.keys(s.replayPool))if(!used.has(k))delete s.replayPool[k]
}
// Legacy saves did not retain day-by-day snapshots. For an open encounter,
// restore only turns verifiable against that day's confirmed actions and log.
export function upgradeLog(s){
 const sc=s.scene;
 if(s.phase!=='play'||!sc?.turns?.length||!Object.hasOwn(byId,sc.id))return;
 const c=byId[sc.id],rows=s.log;
 let index=sc.turns.length-1;
 for(let i=rows.length-1;i>=0&&index>=0;i--){
  const r=rows[i];if(r.day!==s.day)break;
  if(r.kind!=='あなた')continue;
  if(sc.turns[index].action!==r.text)break;
  const before=sc.turns.slice(0,index--);
  if(r.replay)continue;
  const pages=[];
  for(let at=i-1;at>=0&&pages.length<3;at--){
   const line=rows[at];
   if(line.day!==s.day||!['地の文',c.name,'主人公'].includes(line.kind))break;
   pages.unshift(page(c,line.text,line.kind==='地の文'?'':line.kind))
  }
  if(!pages.length)continue;
  let nickname=s.met[c.id]?.nickname||'';
  for(const turn of before){
   const m=turn.action.match(/(?:「|^)([ぁ-ゖァ-ヺ一-龯A-Za-z]{1,8})(?:って|と)呼んで/);
   if(m&&!['なん','何','どう'].includes(m[1]))nickname=m[1];
  }
  r.replay=checkpoint(s,{...sc,nickname,turns:before,pages,visual:undefined});
 }
}
export function rewind(s,i){
 const mark=s.log[i]?.replay;
 if(!mark||!Object.hasOwn(byId,mark.scene?.id))throw Error('checkpoint');
 const read=ids=>ids.map(k=>{const entry=s.replayPool?.[k];if(!entry?.body)throw Error('checkpoint');return entry});
 const met=Object.fromEntries(Object.entries(mark.met).map(([id,c])=>[id,{...c,archive:read(c.archive)}]));
 const fork={...s,...mark,met,phase:'play',step:0,scene:{...mark.scene,turns:read(mark.scene.turns)},log:s.log.slice(0,i),replayPool:{...s.replayPool}};
 trimPool(fork);return fork;
}
export function syncTurn(s,t){
 const sc=s.scene;
 sc.pages=t.pages;
 sc.visual=t.visual;
 sc.actions=t.actions.length?t.actions:defaultActions();
 sc.turns.at(-1).body=t.pages.map(p=>(p.speaker&&!p.continued?p.speaker+'：':'')+p.text).join('\n');
}
export const systemPrompt=`現代日本のビジュアルノベルの小説家としてシナリオを執筆してください。地の文が少なめのライトノベル風の文体にしてください。
【分量】1回の応答で、地の文と台詞の本文だけで必ず日本語1000文字以上。`;
export const postMessage='今回の行動の続きをお願いします。';
export const generationOptions=Object.freeze({maxOutputTokens:16384});
const scriptRules=c=>{
 const rules=['【文法】1行＝地の文、台詞、演出命令のいずれか。地の文はタグなし。',
 '台詞の構文：[話者] [main] [表情]: "台詞"。話者＝'+c.name+' または 主人公。台詞種別は main、side、thought、whisper:宛先。',
 '主人公の立ち絵：[chara_show: 主人公, position: left, expression: 表情]、[chara_hide: 主人公]。位置は left / center / right。',
 '全画面の語り：[fullscreen_text] ～ [fullscreen_text_end]。',
 '画面演出：[direction: 演出名, duration: 600ms]。slow_zoom は scale: 1.01〜1.35。演出名＝'+effects.join(' / ')+'。'];
 if(c.faces.length>1){
  rules.push('立ち絵：[chara_show: '+c.name+', position: center, expression: 表情]、[chara_hide: '+c.name+']。位置は left / center / right。');
 }
 if(c.sites.length>1)rules.push('背景：[bg: 背景名]。');
 if(Object.keys(c.art).length)rules.push('CG：[cg: 登録名]、[cg_focus: 画角名]、[cg_end]。');
 const videos=Object.keys(c.art).filter(id=>Object.hasOwn(movies,id));
 if(videos.length)rules.push('動画の速度：[cg_rate: 倍率]（0.25～3）。動画CG＝'+videos.join('、')+'。');
 rules.push('末尾の行：[choices: "選択肢A" | "選択肢B"]（異なる2件）。');
 return rules.join('\n');
};
// Keep recent exchanges intact; older encounters contribute a short memory
// without repeatedly sending the entire text of each long scene.
function recent(pairs=[],amount=8600){
 const out=[];
 for(const pair of pairs.slice(-12).reverse()){
  const len=Math.min(amount,Array.from(pair.body||'').length);
  if(len<=0)break;
  const body=Array.from(pair.body).slice(-len).join('');
  out.unshift({action:pair.action,body});amount-=len;
 }
 return out;
}
export function makePayload(s,action,custom=systemPrompt,tail=postMessage){
 const sc=s.scene,c=byId[sc.id],now=sc.visual||sc.pages.at(-1),memory=s.met[c.id];
 const sheet={主人公:{設定:'新しい街に越してきた成人男性、32歳。',属性:s.tags,呼び名:sc.nickname||'未指定',表情:leadFaces},相手:{名前:c.name,年齢:c.age,職業:c.job,属性:c.role,人物像:c.bio,話し方:c.voice},会った回数:(memory?.count||0)+1,固定場所:c.place,現在地:now.site,背景:c.sites,表情:c.faces,CGと各フォーカス:c.art};
 const text=[custom,scriptRules(c),'【人物・アセット】'+JSON.stringify(sheet)].join('\n\n');
 const context={過去の対面履歴:recent(memory?.archive,5200),今回の確定履歴:recent(sc.turns),直前の場面:sc.pages.slice(-3).map(p=>p.text),今回の行動:action};
 return {systemInstruction:{parts:[{text}]},contents:[{role:'user',parts:[{text:JSON.stringify(context)}]},{role:'user',parts:[{text:tail}]}],generationConfig:{...generationOptions}};
}

export function demoTurn(s,action){
 const x=s.scene,c=byId[x.id],n=x.turns.length;
 const nameQuestion=/(呼べば|お名前|なんて呼|名前(を|って|は|、)|自己紹介)/.test(action),close=/(握|近|笑|隣|側|手を|会いた|気にな|目を)/.test(action);
 let lead,reply,options,focus='full',cg='',site=x.pages.at(-1).site,emotion=c.id==='go'?(n%3===0?'smile':n%3===1?'embarrassed':'serious'):'neutral';
 const shownName=x.nickname?x.nickname+'、':'';
 if(nameQuestion){lead=c.name+'はひと呼吸おいて笑った。';reply=c.name+'、でいいよ。そっちは？\nなんて呼ばれたい？';options=['自分も下の名前を伝える','「ケンって呼んで」'];focus='face'}
 else if(/って呼んで|と呼んで|下の名前/.test(action)){lead='自分の呼び名を、ゆっくりと伝えた。';reply='いいね。じゃあ、次に会ったときもそう呼んでいい？';options=['「うん、約束」','今度はこっちから誘うと伝える'];focus='face'}
 else if(c.id==='go'&&/橋|仕事|職人|革|現場/.test(action)){
   lead='剛志は革エプロンに浮いた金色の印を、親指でなぞった。';reply=c.detail;options=['「あの印、仕事場の？」','隣のベンチに誘う'];cg='steel';focus='mark';emotion='smile';
   if(/あの印/.test(action)){reply='親父の代から使うとる工場の印。……こういうとこ、よう見てくれるんやな。';options=['「その目印で、すぐ分かった」','笑ってベンチを指さす'];focus='face'}
 }else if(c.id==='go'&&/ベンチ|座|珈琲|コーヒー|缶|休もう/.test(action)){
   site=c.sites[1];lead='川面に灯りが揺れ、温かい缶がベンチにふたつ並んだ。';reply='ブラックと微糖、どっちにする？　俺、どっちも好きやから。';options=['微糖を選ぶ','ブラックを開けて乾杯する'];cg='riverside';focus='lamp';
 }else if(c.id==='go'&&/微糖|乾杯|ブラック/.test(action)){
   site=c.sites[1];lead='軽い金属音が、水の音にまぎれた。';reply='あんたとこうして休んでるん、ええなあ。やっと一日が終わった気がするわ。';options=['今度は自分が買うと約束する','もう少し黙って川を眺める'];emotion='smile';
 }else if(/前に会った/.test(action)&&s.met[c.id]){
   lead='前に会った日のことを話すと、記憶をたどるように相手の目が細くなった。';reply=shownName+'あの日のこと、俺も覚えてる。今日はどうしよっか。';options=['行きたい場所を聞く','このまま二人で過ごす'];
 }else if(n%4===0){
   lead=close?c.name+'が目を細める。二人の距離が少しだけ近くなった。':c.name+'は一度だけ視線をそらし、ゆっくりと話しだした。';reply=close?(c.id==='go'?'手ぇ、でかいやろ。……そっちも、ええ手してるな。':'そういうの、ちょっと嬉しいな。緊張してたの、分かった？'):c.detail;
   options=c.id==='go'?['仕事の話を聞く','一緒にベンチに座る']:['「なんて呼べばいい？」','相手の隣でひと息つく'];focus=close?'face':'full'
 }else if(n%4===1){
   lead='ふいに会話が途切れた。急いで言葉を足す必要は、もうなさそうだ。';reply=c.invite;options=c.id==='go'?['並んでベンチに座る','「もっと話、聞かせて」']:['「もう少し、ここで」','「最近、何か楽しみはある？」']
 }else if(n%4===2){
   lead=c.name+'は、返事を待つあいだもこちらを見ていた。';reply=shownName+'会って話すと、写真で見たときと全然違うな。俺は今のほうが好きだよ。';options=['「初めはどんな印象だった？」','素直に、また会いたいと伝える'];focus='face'
 }else{
   lead='スマホを見て、こんなに時間が経っていたのかと驚いた。';reply='そろそろいい時間だね。また誘ってもいい？';options=['「もちろん。また連絡して」','もう少しだけ、ここにいる']
 }
 // Echo a spoken action with the protagonist's portrait in the fixed demo.
 const utterance=action.match(/^「([^「」\n]{1,78})」$/u)?.[1];
 const asLead=!!utterance&&cg!=='riverside';
 const voice=asLead?'主人公':'';
 const expression=asLead&&/？/.test(utterance)?'serious':asLead?'smile':'neutral';
 const shot=cg||((focus!=='full')?Object.keys(c.art)[0]:'');
 return {pages:[page(c,asLead?utterance:lead,voice,emotion,{site,cg:shot,focus,leadEmotion:expression,...(shot==='riverside'?{rate:1,fx:[{name:'fade_to_black',ms:420,power:1},{name:'fade_from_black',ms:520,power:1}]}:{})}),page(c,reply,c.name,emotion,{site,cg:shot==='riverside'?'':shot,focus:shot==='riverside'?'full':focus==='mark'?'face':focus})],actions:options}
}
