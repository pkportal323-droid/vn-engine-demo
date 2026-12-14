import {effects,movies,stills,defaultActions,leadFaces} from './scene.js?v=48';
export {SceneReader,interpret} from './scene.js?v=48';
// machi — story model, kept independent of the UI, storage and network.
// Actor ids, backgrounds, expressions, CGs and their regions are allowlists.
export const tags = ['会社員','筋トレ','散歩','アウトドア','読書','珈琲','料理','犬好き','ランニング','写真','釣り','映画'];
export const cast = [
 {id:'go',name:'剛志',age:39,job:'橋梁工事の鉄工職人',body:'183 cm  /  96 kg',role:'タチ',
   tags:['筋トレ','犬好き','釣り'],place:'川沿い',sites:['橋のたもと','川沿いのベンチ'],
   faces:['neutral','serious','smile','embarrassed','flustered','angry'],art:{riverside:['full','lamp']},
   line:'仕事帰り。会って相性を見たい。',bio:'普段は鉄工所で働いてます。口数は少ないけど、気が合えばよく笑います。仕事帰りなら作業着のままで。',voice:'物静かで愛想を振りまかない。打ち解けると軽い関西弁。自分が補修した橋の話になると饒舌。',
   meet:'橋の下。作業用の革の前掛けをした男が、手すりから体を起こした。俺を見たまま、眉間にぎゅっと皺が寄る。',
   aside:'……睨まれてる？　いや、よく見ると口の端が、ちょっとだけ。',reaction:'flustered',
   returnVisit:'前掛けの金具が鳴る。振り向いた剛志は、もう目尻に皺を寄せていた。',after:'窓の外で金属のぶつかる音がした。橋の下で初めて見た、剛志の不器用な笑顔を思い出す。',
   hi:'剛志です。……写真より怖い？\n今、笑ったつもりやねんけど。',open:['笑って、手を差し出す','「この橋、直してるんですか？」'],detail:'ここの継ぎ目、俺が直したんよ。誰も見んとこやけど、通るたびに気になる。',hook:'橋の継ぎ目の話をした。',invite:'ちょっと座ろか。缶コーヒー、どっちがええ？',again:'また来てくれたんや。今度はちゃんと笑えてるやろ？'},
 {id:'dai',name:'大輔',age:34,job:'営業職',body:'178 cm  /  89 kg',role:'リバ',
   tags:['会社員','筋トレ','散歩'],place:'遊歩道',sites:['遊歩道'],faces:['neutral'],art:{wave:['full','face','hand']},
   line:'まず会ってみよう。あとは二人で。',bio:'日が落ちる頃、川沿いを歩くのが好き。気が合ったら時間を気にせずに過ごしたい。',voice:'率直で気取らない。人の話を聞くときは少し首を傾ける。',
   meet:'遊歩道の向こうで、緑のシャツの男が片手を上げた。俺は念のため、一度うしろを振り返った。',
   aside:'前に、知らない男に思いっきり手を振り返したことがあるんだよな。',reaction:'embarrassed',
   returnVisit:'大輔が片手を上げた。今日は後ろを確かめずに、俺も手を上げた。',after:'目が覚めて、枕元のスマホに手を伸ばす。昨日、俺が振り返ったときの大輔の笑い顔を、ふと思い出した。',
   hi:'こっち、こっち。後ろの人じゃなくて、あんた。\n……よかった。やっと目が合った。',open:['川沿いを少し歩く','もう少し近くで話す'],detail:'あの奥の建物、七時になると窓の明かりが一斉に消えるんだ。ちょっと見てて。',hook:'川沿いの灯りを眺めた。',invite:'そろそろ腹減らない？　もう少しここにいる？',again:'前よりいい風だ。あんたに会うと歩く時間が長くなるな。'},
 {id:'haru',name:'晴人',age:29,job:'スポーツトレーナー',body:'175 cm  /  81 kg',role:'ウケ',
   tags:['ランニング','アウトドア','筋トレ'],place:'公園',sites:['桜並木'],faces:['neutral'],art:{runner:['full','face','hand']},
   line:'短い時間でも、会えたら嬉しい！',bio:'明るいうちにさくっと。走るのはひとりでも、休憩はふたりがいい。',voice:'快活。敬語の中にときどき本音が漏れて照れる。',
   meet:'桜並木の向こうで、黄色いシャツが角から覗いては引っ込んだ。三度目に、ようやくこっちへ走ってくる。',
   aside:'見なかったことにしよう。……だめだ、顔がにやける。',reaction:'smile',
   returnVisit:'桜の下、晴人がこっちを見て手を振っている。今度は角に隠れない。',after:'昨日の服に、小さい桜の花びらが一枚。晴人が走ってきた、あの並木のだ。',
   hi:'お待たせしました！　実は、少し前からあそこの角で待ってました。',open:['「もしかして緊張してる？」','一緒にストレッチをする'],detail:'この道、毎日走ってるんです。今日だけ、曲がり角までやけに長く感じたな。',hook:'桜の下でひと休みした。',invite:'冷たいの、買いません？　ひと息ついたら、もうちょい一緒にいたいです。',again:'今日はまっすぐ来ました。わかります？　ちょっとだけ、慣れたんです。'},
 {id:'shu',name:'修平',age:41,job:'設計事務所勤務',body:'182 cm  /  95 kg',role:'タチ',
   tags:['会社員','料理','映画'],place:'玄関',sites:['玄関'],faces:['neutral'],art:{doorway:['full','face']},
   line:'うちでのんびり。気軽にどうぞ。',bio:'今日は家でゆっくりしたい気分。無理せず、お互いのペースが合えば。',voice:'柔らかい低い声で話す。慎重で、相手にきちんと確かめる。',
   meet:'インターホンに指を伸ばしたところで扉が開いた。俺の人差し指のすぐ先に、紺のシャツの分厚い胸板。',
   aside:'危なかった。初対面でいきなり、胸を押すところだった。',reaction:'flustered',
   returnVisit:'今度こそ先に押そうと指を伸ばした。玄関の向こうから、もう修平の笑い声がする。',after:'朝、宅配のチャイムに起こされた。そういえば昨日、修平の家では押せなかったな。',
   hi:'あ、ごめん。玄関でずっと待ってた。\n……ひとまず、ここで話す？',open:['「そのシャツ、似合ってる」','手土産の袋を渡す'],detail:'この照明、自分で選んだんだ。だいぶ明るすぎたかな。君の顔を見たら、これでよかった。',hook:'玄関灯の話で笑い合った。',invite:'もうちょっと話したいな。君がよければだけど。',again:'今日はチャイムを待とうと思ってたのに、また開けちゃったな。'},
 {id:'yu',name:'悠人',age:33,job:'図書館司書',body:'175 cm  /  84 kg',role:'ウケ',
   tags:['読書','珈琲','散歩'],place:'古書店',sites:['店先'],faces:['neutral'],art:{book:['full','face','book']},
   line:'落ち着いたところで、二人きりで。',bio:'本屋に寄った帰りです。初めて会う人とは、焦らず目を見て話したい。',voice:'丁寧で少し照れ屋。好きな本の話になると早口になる。',
   meet:'古書店の軒先。眼鏡の奥の視線が、文庫本の一番上から一番下へ。もう一度、一番上から。',
   aside:'あと一枚、ページをめくったら声をかけよう。……めくらないな。',reaction:'serious',
   returnVisit:'悠人の手に、見覚えのある背表紙が二冊。俺と目が合うと、片方をそっと差し出した。',after:'読みかけの本を手に取る。昨日の悠人みたいに、俺も同じ一行を三回読んでいた。',
   hi:'すみません、本に夢中になって。……いや、実は同じ行をずっと読んでました。',open:['どんな本か聞いてみる','目を合わせて笑う'],detail:'短編集なんです。いちばん好きな話は二ページしかなくて。……よかったら、隣で読みます？',hook:'二ページの短編を読んだ。',invite:'読み終わっても、もう少し一緒にいられますか。',again:'この間の続き、見つけましたよ。きっと気に入ると思って。'},
 {id:'sei',name:'誠',age:44,job:'自家焙煎の喫茶店主',body:'180 cm  /  92 kg',role:'リバ',
   tags:['珈琲','料理','写真'],place:'喫茶店',sites:['カウンター'],faces:['neutral'],art:{roast:['full','face']},
   line:'店を閉めたあとなら、ゆっくり。',bio:'ひと仕事終えた夜に、肩の力を抜ける相手を探してます。甘い物は好き？',voice:'気風がよく、相手をからかうのも好き。ときどき関西弁がのぞく。',
   meet:'喫茶店の札は、もう「本日終了」だ。帰ろうとした俺の背中に、カラン、とドアのベルが鳴った。',
   aside:'客じゃなくて、俺を待っててくれたのか。',reaction:'embarrassed',
   returnVisit:'ドアのベルが鳴る。いつもの挨拶を言いかけて、誠が慌てて口をつぐんだ。',after:'インスタントの袋を開けたら、ふっと珈琲が香った。昨日、誠がドアを開けた瞬間と同じ匂いがする。',
   hi:'いらっしゃい……あかんな、職業病や。\n今日はお客さんやなかったね。',open:['「じゃあ、お邪魔します」','カウンターの隣を勧める'],detail:'閉店後にだけ出す豆があるんよ。苦いけど、最後にちょっと甘い。',hook:'閉店後の店でコーヒーを飲んだ。',invite:'そろそろ一杯だけ淹れよか。ええ香りするで。',again:'今日こそ、いらっしゃいは言わんぞ。……おかえり。'}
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
export function addLog(s,kind,text,extra={}){
 const old=s.log,dropped=old.length>=200&&old.slice(0,old.length-199).some(row=>row?.replay);
 s.log=[...old,{day:s.day,kind,text,...extra}].slice(-200);
 if(dropped)trimPool(s)
}
function page(c,text,speaker='',emotion='neutral',extra={}){return {text,speaker,emotion,site:c.sites[0],cg:'',focus:'full',...extra}}
const present={
 go:'橋脚のすき間を、夕日が細く通っていた。頭上を車の音が流れて、そのまま川のほうへ遠ざかる。',
 dai:'遊歩道の灯りが、一つずつ点き始めた。水面でほどけた光が、足元の石畳まで伸びてくる。',
 haru:'桜並木を抜けた風が、頬に当たった。少し離れたところで、靴音が規則正しく聞こえる。',
 shu:'玄関の丸い灯りが、扉の木目を照らしていた。持ってきた手土産の紙袋が、指の間でかさりと鳴った。',
 yu:'古書店の灯りは、もう外の夕暮れより明るい。軒先の棚から、古い紙の匂いが流れてくる。',
 sei:'ドアの隙間に珈琲の匂いが残っている。店の奥で、カップをそっと重ねる音がした。'
};
const returnPresent={
 go:'橋の継ぎ目を車が踏む音を聞きながら、前に剛志が立っていた橋脚のほうを見た。',
 dai:'この前は水面ばかり見て歩いた石畳を、今日は向こうから来る人の顔を見ながら歩いた。',
 haru:'桜並木の入口で、前は気にも留めなかった靴音に、つい顔を上げた。',
 shu:'丸い灯りを見上げるまでもなく、あの木の扉の前で足が止まった。',
 yu:'古書店の軒先で立ち止まると、本の背より先に、棚の向こうをのぞき込んでいた。',
 sei:'珈琲の匂いで店の前まで来たとわかって、前より軽くドアを押した。'
};
function encounterPages(c,again,nickname=''){
 const id=c.id,mood=again&&id==='go'?'smile':'neutral';
 const beforeActor={portrait:'',hidden:true,leadHidden:true,leadPosition:'left',position:'right'};
 const facing={shot:'meeting',leadPosition:'left',position:'right'};
 const out=[
  page(c,(again?returnPresent:present)[id],'',mood,{...beforeActor,shot:'establish',fx:[{name:'fade_from_black',ms:560}]}),
  page(c,again?(nickname?'「'+nickname+'」\n':'')+c.returnVisit:c.meet,'',mood,{...beforeActor,shot:'notice'})
 ];
 if(!again)out.push(page(c,c.aside,'主人公',mood,{...facing,portrait:'lead',leadVisible:true,kind:'thought',leadEmotion:c.reaction}));
 out.push(page(c,again?c.again:c.hi,c.name,mood,{...facing,portrait:'other',leadVisible:!again,otherVisible:true,leadEmotion:again?'smile':'neutral'}));
 return out
}
export function begin(s,id){
 if(s.phase!=='hub'||!Object.hasOwn(byId,id)||(!s.candidates.includes(id)&&!s.met[id]))throw Error('今は会えません');
 const c=byId[id],seen=s.met[id],again=!!seen,nickname=seen?.nickname||'';
 // Introductions only change for new encounters. Existing save pages and cursor survive.
 const pages=encounterPages(c,again,nickname);
 s.phase='promise';s.step=0;s.scene={id,reunion:again,cursor:0,turns:[],nickname,pages,actions:again?['「また会いたかった」','前に会った日の話をする']:c.open.slice()};
 addLog(s,'連絡',c.name+'にメッセージを送った。');
}
export function enterEncounter(s){
 if(s?.phase!=='promise'||!Object.hasOwn(byId,s.scene?.id))return false;
 const sc=s.scene;
 // Pending pre-upgrade meetings have not shown a scene yet; only those can
 // take on the new entrance. A saved page already read is never overwritten.
 if(sc.cursor===0&&!sc.turns.length&&sc.pages[0]?.shot!=='establish'){
  sc.pages=encounterPages(byId[sc.id],sc.reunion,sc.nickname);
 }
 s.phase='play';
 return true
}
const afterReunion={
 go:'いつもの橋を渡る電車の音で目が覚めた。昨日は剛志のほうが、先に俺を見つけた。',
 dai:'鏡に映った俺は、ずいぶん機嫌がいい。昨日、大輔に手を振ったときも、こんな顔だったのかな。',
 haru:'桜並木の角を思い出す。まっすぐ俺に向かってきた、昨日の晴人の足音まで。',
 shu:'朝、玄関を出る前に吹き出した。修平の家のチャイム、今度こそ俺が先に押してやる。',
 yu:'机の上に、文庫本が二冊。昨日、悠人が差し出したときの、少し得意そうな顔が浮かんだ。',
 sei:'洗面台の鏡に向かって、小さく「ただいま」と言ってみた。昨日、誠の店で言いそびれたひと言だ。'
};
export function advanceDay(s){
 if(!['hub','play'].includes(s.phase))return;
 const sc=s.scene;
 if(s.phase==='play'&&sc){
   const c=byId[sc.id],old=s.met[c.id]||{count:0,archive:[]};
   const last=sc.turns.at(-1),topic=last?last.action.slice(0,25):c.place+'で顔を合わせた。';
   s.met[c.id]={count:old.count+1,last:s.day,topic,nickname:sc.nickname,archive:[...old.archive,...sc.turns].slice(-12)};
   s.yesterday=old.count?afterReunion[c.id]:c.after;
   addLog(s,'帰り道',c.name+'と別れた。');
 }else{s.yesterday='昨日はひとりで、のんびり過ごした。';addLog(s,'休日','今日は誰にも会わなかった。')}
 s.day++;s.phase='morning';s.step=0;s.scene=null;s.candidates=roll(s);s.likes=[];
}
export function morning(s){
 return [s.yesterday||'カーテンの隙間から、朝日が差してる。',s.candidates.length?'スマホが短く震えた。通知に写る見慣れない顔が、少し気になった。':'今朝は新しい通知がない。前に会った人を、また誘ってみようか。','コーヒーをひと口飲んで、アプリを開いた。'];
}
function remember(p){
 if(!p.speaker||p.continued)return p.text;
 const kind=p.kind==='thought'?'の心の声':p.kind==='whisper'?'の小声':'';
 return p.speaker+kind+'：'+p.text;
}
export function bookTurn(s,action,t){
 if(s.phase!=='play'||!s.scene||!t.pages.length||!t.actions.length)throw Error('turn');
 const sc=s.scene;
 const replay=checkpoint(s);
 const m=action.match(/(?:「|^)([ぁ-ゖァ-ヺ一-龯A-Za-z]{1,8})(?:って|と)呼んで/);
 if(m&&!['なん','何','どう'].includes(m[1])) sc.nickname=m[1];
 const pair={action,body:t.pages.map(remember).join('\n')};
 sc.turns=[...sc.turns,pair].slice(-24);sc.visual=t.visual;sc.pages=t.pages;sc.actions=t.actions;sc.cursor=0;addLog(s,'あなた',action,{replay});trimPool(s);
}
// Snapshots retain small references to past turns, not recursively nested saves.
// Never store credentials, drafts, server metadata, or hidden provider data.
// Only the speaker's original public text in contents is part of the history.
function checkpoint(s,current=s.scene){
 const pool=s.replayPool??={};
 const pack=list=>(list||[]).map(row=>{
  for(const id of Object.keys(pool))if(pool[id].action===row.action&&pool[id].body===row.body&&pool[id].contents?.[1]?.parts?.[0]?.text===row.contents?.[1]?.parts?.[0]?.text)return id;
  const id=String(s.replaySeq=(s.replaySeq||0)+1);pool[id]={action:row.action,body:row.body,...(row.contents?{contents:row.contents}:{})};return id
 });
 const met=Object.fromEntries(Object.entries(s.met).map(([k,c])=>[k,{...c,archive:pack(c.archive)}]));
 const scene={...current,pages:current.pages.slice(-3),cursor:Math.min(2,current.pages.length-1),turns:pack(current.turns)};
 return {day:s.day,candidates:s.candidates.slice(),tags:s.tags.slice(),likes:s.likes.slice(),yesterday:s.yesterday,met,scene};
}
function trimPool(s){
 if(!s.replayPool||typeof s.replayPool!=='object'||Array.isArray(s.replayPool))return;
 const used=new Set();
 for(const row of s.log)if(row?.replay){
  const {scene,met}=row.replay;
  if(!met||typeof met!=='object'||Array.isArray(met))return;
  const refs=[scene?.turns,...Object.values(met).map(c=>c?.archive)];
  // Keep the pool intact if an old format cannot be accounted for.
  if(refs.some(ids=>!Array.isArray(ids)||ids.some(id=>typeof id!=='string')))return;
  for(const ids of refs)for(const id of ids)used.add(id)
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
export function syncTurn(s,t,user,model){
 const sc=s.scene;
 sc.pages=t.pages;
 sc.visual=t.visual;
 sc.actions=t.actions.length?t.actions:defaultActions();
 const pair=sc.turns.at(-1);pair.body=t.pages.map(remember).join('\n');
 if(contentText(user,'user')===pair.action&&contentText(model,'model'))pair.contents=[user,model];
}
export const systemPrompt=`現代日本のビジュアルノベルの小説家としてシナリオを執筆してください。地の文が少なめのライトノベル風の文体にしてください。
【分量】1回の応答で、地の文と台詞の本文だけで必ず日本語1000文字以上。`;
export const postMessage='今回の行動の続きをお願いします。';
export const generationOptions=Object.freeze({maxOutputTokens:16384});
const scriptRules=c=>{
 const rules=['【文法】1行＝地の文、台詞、演出命令のいずれか。地の文はタグなし。',
 '台詞の構文：[話者] [main] [表情]: "台詞"。話者＝'+c.name+' または 主人公。台詞種別は main、side、thought、whisper:宛先。',
 '立ち絵は現在の話者ひとり。主人公は左、相手は右。地の文では直前の立ち絵を保持。必要なときだけ [chara_show: 話者, expression: 表情] または [chara_hide: 話者]。',
 '全画面の語り：[fullscreen_text] ～ [fullscreen_text_end]。',
 '画面演出：[direction: 演出名, duration: 600ms]。slow_zoom は scale: 1.01〜1.35。演出名＝'+effects.filter(name=>name!=='focus').join(' / ')+'。'];
 if(c.sites.length>1)rules.push('背景：[bg: 背景名]。');
 if(Object.keys(c.art).length)rules.push('CG：[cg: 登録名]、[cg_end]。CG表示中のみ、登録済みの画角に [cg_focus: 画角名]。');
 const videos=Object.keys(c.art).filter(id=>Object.hasOwn(movies,id));
 if(videos.length)rules.push('動画の速度：[cg_rate: 倍率]（0.25～3）。動画CG＝'+videos.join('、')+'。');
 rules.push('末尾の行：[choices: "選択肢A" | "選択肢B"]（異なる2件）。');
 return rules.join('\n');
};
// Store only complete text-only Content turns. Never build history from the
// reading log, which loses cues and formats dialogue for the screen.
const content=(role,text)=>({role,parts:[{text}]});
const contentText=(v,role)=>v?.role===role&&v.parts?.length===1&&typeof v.parts[0]?.text==='string'?v.parts[0].text:'';
function exactContents(pairs=[]){
 const items=[];
 for(const pair of pairs){
  const [u,m]=Array.isArray(pair.contents)?pair.contents:[];
  if(contentText(u,'user')&&contentText(u,'user')===pair.action&&contentText(m,'model')){
   items.push(content('user',contentText(u,'user')),content('model',contentText(m,'model')));
  }
 }
 return items;
}
function authoredSeed(c,sc,originalName){
 const p=encounterPages(c,sc.reunion,originalName);
 // This is source for the authored opening, not reformatted generated history.
 // Use one command or a tagged line at a time, the same language as the model.
 return p.flatMap(x=>x.text.split('\n').map(line=>x.speaker?('['+x.speaker+'] ['+(x.kind||'main')+'] ['+(x.speaker==='主人公'?x.leadEmotion||'neutral':x.emotion)+']: '+JSON.stringify(line)):line)).join('\n')
}
export function makePayload(s,action,custom=systemPrompt,tail=postMessage){
 const sc=s.scene,c=byId[sc.id],now=sc.visual||sc.pages.at(-1),memory=s.met[c.id];
 const sheet={主人公:{設定:'新しい街に越してきた成人男性、32歳。',属性:s.tags,呼び名:sc.nickname||'未指定',表情:leadFaces},相手:{名前:c.name,年齢:c.age,職業:c.job,属性:c.role,人物像:c.bio,話し方:c.voice},会った回数:(memory?.count||0)+1,固定場所:c.place,現在地:now.site,背景:c.sites,表情:c.faces,CGと各フォーカス:c.art};
 const text=[custom,scriptRules(c),'【人物・アセット】'+JSON.stringify(sheet)].join('\n\n');
 const intro=[content('user',c.name+'との対面場面を始める。'),content('model',authoredSeed(c,sc,memory?.nickname||''))];
 const contents=[...exactContents(memory?.archive),...intro,...exactContents(sc.turns),content('user',action),content('user',tail)];
 return {systemInstruction:{parts:[{text}]},contents,generationConfig:{...generationOptions}};
}

// Spoken beats belong to the fixed trial, not the prompt. Use only sites and
// cuts already available to this person. Invoking free input remains optional.
const firstReplies={
 dai:[
  ['歩きだした大輔が、半歩ぶん速度を落とした。並んだところで、こっちを見る。','あの餃子の店、一人じゃ多いって書いてたろ。俺、結構食べるけど。相席、まだ空いてる？','full'],
  ['大輔は片手を上げたまま、俺にしか聞こえないくらい、声を落とした。','このくらい？　俺は、もう半歩くらいでもいいよ。','hand']
 ],
 haru:[
  ['晴人が思いきり頷いた。','はい！　あ、見ます？　今日いちばん心拍数が高いの、走ってたときじゃなくて今です。','face'],
  ['ふたりで肩を回す。一度、手の甲がぶつかった。次はどっちも、ちょっと小さく回した。','……仕事なら、ここで「もっと大きく」って言うんですけどね。','hand']
 ],
 shu:[
  ['修平が自分の襟に触れた。','ほんとに？　じゃあ、これにしてよかった。……実は三回着替えた。','face'],
  ['袋を受け取った修平が、包みの店名を見て吹き出した。','ちょっと待って。冷蔵庫、見てくれる？　まったく同じの、買ってあるから。','full']
 ],
 yu:[
  ['悠人が本を差し出す。見開きの真ん中に、一行だけ、鉛筆で線が引いてあった。','短編集です。誰かが引いた、この線が好きで。……ここ、僕も立ち止まったんです。','book'],
  ['眼鏡の奥の目が、まっすぐこっちを向く。悠人も笑う。しおりを挟まず、本を閉じた。','あ。……いいや。今は、こっちの続きが気になるので。','face']
 ],
 sei:[
  ['誠が声をたてて笑った。','その「お邪魔します」、ええなあ。毎日聞くのは、たいてい「まだ開いてます？」やから。','face'],
  ['カウンターの隣の椅子を引いた。誠は意外そうに俺を見て、ゆっくり腕をほどいた。','ええんか、こっち側に座っても。……この店、こんなふうに見えるんやな。','full']
 ]
};
export function demoTurn(s,action){
 const x=s.scene,c=byId[x.id],n=x.turns.length;
 const nameQuestion=/(呼べば|お名前|なんて呼|名前(を|って|は|、)|自己紹介)/.test(action),close=/(握|近|笑|隣|側|手を|会いた|気にな|目を)/.test(action);
 let lead,reply,options,focus='full',cg='',site=x.pages.at(-1).site,emotion=c.id==='go'?(close?'embarrassed':'smile'):'neutral';
 const shownName=x.nickname?x.nickname+'、':'';
 const start=n===0&&!x.reunion?c.open.indexOf(action):-1;
 const profile=c.id==='dai'&&s.opening===4;
 if(start>=0&&firstReplies[c.id]&&!(c.id==='dai'&&start===0&&!profile)){
   [lead,reply,focus]=firstReplies[c.id][start];
   options=profile&&start===0?['「もちろん。二皿頼もう」','「実は、俺一人で二皿いける」']:['「なんて呼べばいい？」','少しの間、隣に並んでいる']
 }else if(profile&&n===1&&!x.reunion&&x.turns[0].action===c.open[0]&&/二皿/.test(action)){
   lead='大輔はちょっと考えて、指を四本立てた。';
   reply=action.includes('一人で')?'じゃあ四皿だな。俺も二皿いける。……あんた、誘い方うまいな。':'いや、四皿にしよう。最後の一個、あんたに譲れる気がしない。';
   options=['「最後の一個は、半分ずつで」','一緒に店まで歩く'];focus='face'
 }else if(profile&&n===2&&!x.reunion&&x.turns[0].action===c.open[0]&&/二皿/.test(x.turns[1].action)&&['「最後の一個は、半分ずつで」','一緒に店まで歩く'].includes(action)){
   // The protagonist imagines the seat next to him. This authored insert
   // does not move the two men away from the promenade in the model's state.
   const share=action==='「最後の一個は、半分ずつで」';
   const words=share?'あの赤い席に、俺と大輔が並んでる。……なんだ。けっこう、しっくりくるな。':'ふと、あの店にいる二人を想像した。隣で笑ってるのは大輔で、笑わせたのは、俺だ。';
   const answer=share?'じゃ、俺が分ける。あんたに任せたら、大きいほう、こっちにくれそうだから。':'なに笑ってんの？　……いや、俺もちょっと想像してた。二人で食ってるとこ。';
   return {pages:[
    page(c,words,'主人公','neutral',{shot:'daydream',kind:'thought',leadEmotion:'smile'}),
    page(c,answer,c.name,'neutral',{cg:'wave',focus:'face'})
   ],actions:[share?'「じゃあ、小さい方をもらう」':'「あんたも、いい顔してたよ」','「なんて呼べばいい？」']}
 }else if(nameQuestion){lead=c.name+'はひと呼吸おいて笑った。';reply=c.name+'、でいいよ。そっちは？\nなんて呼ばれたい？';options=['自分も下の名前を伝える','「ケンって呼んで」'];focus='face'}
 else if(/って呼んで|と呼んで|下の名前/.test(action)){lead='自分の呼び名を、ゆっくりと伝えた。';reply='いいね。じゃあ、次に会ったときもそう呼んでいい？';options=['「うん、約束」','今度はこっちから誘うと伝える'];focus='face'}
 else if(c.id==='go'&&/橋|仕事|職人|革|現場/.test(action)){
   lead='剛志は革エプロンに浮いた金色の印を、親指でなぞった。';reply=c.detail;options=['「あの印、仕事場の？」','隣のベンチに誘う'];focus='full';emotion='smile';
   if(/あの印/.test(action)){reply='親父の代から使うとる工場の印。……こういうとこ、よう見てくれるんやな。';options=['「その目印で、すぐ分かった」','笑ってベンチを指さす'];focus='full'}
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
 const shot=cg||(focus!=='full'?(Object.keys(c.art).find(id=>Object.hasOwn(stills,id))||''):'');
 if(!shot)focus='full';
 return {pages:[page(c,asLead?utterance:lead,voice,emotion,{site,cg:shot,focus,leadEmotion:expression,...(shot==='riverside'?{rate:1,fx:[{name:'fade_to_black',ms:420,power:1},{name:'fade_from_black',ms:520,power:1}]}:{})}),page(c,reply,c.name,emotion,{site,cg:shot==='riverside'?'':shot,focus:shot==='riverside'?'full':['mark','book','hand'].includes(focus)?'face':focus})],actions:options}
}
