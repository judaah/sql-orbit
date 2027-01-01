'use strict';
const quizScore=i=>quizBank.filter(q=>q.stage===i&&state.quizWins[q.id]).length;
const puzzleScore=i=>puzzleBank.filter(q=>q.stage===i&&state.puzzleWins[q.id]).length;
function markDay(){
 const day=dateKey();
 if(!state.days.includes(day))state.days.push(day);
}
function refreshTotals(){
 save();renderNav();
 if(page==='home')home();
 if(page==='train')training();
}
const vizNames=['Столбцы SELECT','Фильтр WHERE','Ветвление CASE','Группы GROUP BY','Соединение JOIN','Цепочка WITH','Окно OVER','Транзакция','Когорты'];
const vizDesc=['Выберите поля таблицы','Передвиньте границу цены','Поменяйте порядок условий','Сравните сумму и максимум','Проследите связи по ключу','Пройдите запрос по шагам','Измените размер окна','Сравните COMMIT и ROLLBACK','Изучите возвраты по месяцам'];
// Compact illustrations for the nine live models. Geometry echoes each interaction.
function vizArt(id){
 const purple='#ad91ff',teal='#60e4c3',peach='#ffb377',blue='#78b6ff',dim='#ffffff26';
 const accent=[purple,teal,peach,blue,purple,teal,blue,peach,purple][id];
 const rect=(x,y,w,h,c,r=4,o=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" opacity="${o}"/>`;
 const line=(d,c=accent,w=2)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
 const dot=(x,y,c=accent,r=4)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
 const times=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
 const grid=(x,y,cols,rows,w,h,color)=>times(rows,i=>times(cols,j=>rect(x+j*w,y+i*h,w-4,h-4,color(i,j),3)));
 const tx=(x,y,t,c='#e2defd',size=11)=>`<text x="${x}" y="${y}" fill="${c}" font-family="Menlo, monospace" font-size="${size}" font-weight="600" text-anchor="middle">${t}</text>`;
 const arrow=(x,y)=>line(`M${x} ${y}h27m-6-6 6 6-6 6`,'#9696ba');
 let drawing='';
 switch(id){
 case 0:case 1:{
   const field=(i,j)=>id===0?j===1||j===3:i===1||i===3;
   drawing=grid(23,14,4,4,25,18,(i,j)=>field(i,j)?accent:dim)+arrow(134,48)+
      (id===0?grid(181,14,2,4,28,18,()=>accent):grid(177,32,4,2,21,18,()=>accent));break
 }
 case 2: drawing=rect(16,30,68,36,'#43384a',9)+tx(50,52,'stock')+
  times(3,i=>{let y=19+29*i,c=[peach,purple,teal][i];return line(`M84 48 C115 48,111 ${y},145 ${y}`,c)+dot(145,y,c)+rect(156,y-11,85,22,c,6,.16)+tx(198,y+4,['нет','мало','есть'][i],c)});break;
 case 3: drawing=times(6,i=>{const j=[1,0,1,2,0,2][i],y=13+i*14,dy=18+30*j,c=[purple,teal,blue][j];return rect(39,y-5,48,10,c,3)+line(`M87 ${y}C130 ${y},129 ${dy},174 ${dy}`,c,1.3)})+times(3,j=>rect(172,8+30*j,52,20,[purple,teal,blue][j],5)+tx(198,22+j*30,['120','240','85'][j],'#1f1934'));break;
 case 4:drawing=grid(25,20,2,3,36,20,(i,j)=>i===1&&j?peach:dim)+grid(170,10,2,4,36,20,(i,j)=>(i===0||i===2)&&!j?teal:dim)
   +line('M91 48 C138 48 135 18 172 18',peach)+line('M91 48 C132 48 130 58 172 58',peach)+dot(91,48,'white')+dot(172,18,'white')+dot(172,58,'white');break;
 case 5:drawing=times(3,i=>{const x=12+i*89;return grid(x,18+6*i,2,4-i,31,16,(j,k)=>[teal,purple,blue][i]+(j===0?'ff':'88'))+(i!==2?arrow(x+59,47):'')});break;
 case 6:drawing=times(7,i=>rect(41+27*i,81-[28,53,36,66,46,29,52][i],17,[28,53,36,66,46,29,52][i],i>=2&&i<=4?blue:dim,4))+rect(89,7,84,81,blue,7,.14)+line('M89 12v72m84-72v72',blue);break;
 case 7:drawing=dot(36,48,peach,12)+line('M49 48H96Q110 48 110 34T124 20H152',teal)+line('M49 48H96Q110 48 110 62T124 76H152',peach)+tx(185,24,'COMMIT',teal)+tx(194,80,'ROLLBACK',peach)+dot(94,48,'white');break;
 case 8:drawing=times(4,i=>times(4,j=>rect(49+j*42,8+i*21,37,17,i>j?'#ffffff0a':purple,4,i>j?1:[.98,.68,.4,.2][j-i])))+tx(109,21,'50%','#f9f7ff',10);break;
 }
 return `<svg viewBox="0 0 265 96" aria-hidden="true" class="vizArt" style="--accent:${accent}">${drawing}</svg>`;
}
function dailySet(){
 const day=dateKey();
 if(state.daily?.day!==day){
   const pool=quizBank.filter(q=>unlocked(q.stage)).map(q=>q.id);
   const seed=Math.round(Date.parse(day)/86400000);
   let n=seed;const rand=()=>((n=(1664525*n+1013904223)>>>0)/4294967296);
   for(let k=pool.length-1;k>0;k--){const j=Math.floor(rand()*(k+1));[pool[k],pool[j]]=[pool[j],pool[k]]}
   state.daily={day,ids:pool.slice(0,5),answers:{}};save();
 }
 return state.daily;
}
function training(){
 const today=dailySet(),taken=Object.keys(today.answers).length,bad=state.review.length+state.mistakes.length;
 const tile=(action,name,i,desc)=>btn(action,`<span class="quickIcon">${icon(i,21)}</span><span><b>${name}</b><small>${desc}</small></span>${icon('right',16)}`,'tile card');
 $('#view').innerHTML=`<div class="container">
 <div class="quickRow">${tile('daily','Блиц дня','bolt',taken===5?'Готово · повторить':taken+' / 5 вопросов')}${tile('review','Мои ошибки','reset',bad?bad+' '+plural(bad,'задание','задания','заданий'):'Пока нет ошибок')}${tile('bookmarks','Избранное','bookmark',state.savedLessons.length+' '+plural(state.savedLessons.length,'задача','задачи','задач'))}</div>
 <div class="sectionHead"><h2>Интерактивные схемы</h2><span>${Object.keys(state.quizWins).length}/45 в блице &nbsp; · &nbsp; ${Object.keys(state.puzzleWins).length}/18 пазлов</span></div>
 <div class="visualCards">${stages.map((s,i)=>`<section class="card trainCard">
 ${btn('visual',vizArt(i)+`<span class="vizTitle"><b>${vizNames[i]}</b>${icon('arrow',16)}</span><small>${vizDesc[i]}</small>`,'vizOpen',visualTitles[i],i)}
 <div class="minor">${btn('blitz',icon('bolt',15,'gold')+'Блиц '+quizScore(i)+'/5','','Блиц по теме «'+s.title+'»',i)}${btn('pieceList',icon('puzzle',16,'lav')+'Пазлы '+puzzleScore(i)+'/2','','Пазлы по теме «'+s.title+'»',i)}</div></section>`).join('')}</div></div>`;
}
function reviewShelf(saved){
 const ids=saved?state.savedLessons:state.mistakes;
 const blitz=(!saved&&state.review.length)?btn('retryBlitz',icon('bolt',16,'gold')+'Повторить вопросы блица · '+state.review.length,'secondary full'):'';
 const contents=ids.map(i=>{
   const l=lessons[i];return btn('lesson',`<span><b>${esc(l.title)}</b><small>${stages[l.stage].title} · ${l.extra?'Практикум':'Уроки'}</small></span>${icon('right',16)}`,'shelfItem','',i)
 }).join('');
 modal(saved?'Избранное':'Работа над ошибками',`<div class="shelf">${blitz}${contents|| (blitz?'':`<div class="emptyShelf">${icon(saved?'bookmark':'check',32,'lav')}<p>${saved?'Нажмите на закладку рядом с названием задачи, чтобы сохранить её здесь.':'Здесь появятся задачи SQL и вопросы блица, в которых вы ошиблись. После верного ответа они исчезнут.'}</p></div>`)}</div>`);
}
function shuffle(a){
 const result=[...a];
 for(let k=result.length-1;k>0;k--){let j=Math.floor(Math.random()*(k+1));[result[k],result[j]]=[result[j],result[k]]}
 if(a.length>1&&a.every((x,i)=>result[i]===x))result.push(result.shift());
 return result;
}
let round=null;
function blitz(topic){
 let ids,title;
 if(topic==='daily'){
   const day=dailySet();
   ids=day.ids.filter(i=>!Object.hasOwn(day.answers,i));if(!ids.length)ids=day.ids.slice();
   title='Блиц дня';
 }else if(topic==='review'){
   ids=shuffle(state.review);title='Работа над ошибками';
 }else{
   ids=quizBank.filter(q=>q.stage===topic).map(q=>q.id);
   ids=shuffle(ids).sort((a,b)=>Number(!!state.quizWins[a])-Number(!!state.quizWins[b]));
   title='Блиц · '+stages[topic].title;
 }
 if(!ids.length)return reviewShelf(false);
 round={title,topic,ids,index:0,earned:0,correct:0,miss:[],picked:null};
 quizScreen();
}
function quizScreen(){
 const {title,topic,ids,index,correct,earned,picked,miss}=round;
 if(index===ids.length){
   const daily=topic==='daily',results=daily?Object.values(dailySet().answers):[];
   const full=daily&&ids.length<5;
   const hits=full?results.filter(Boolean).length:correct;
   const total=full?results.length:ids.length;
   modal(title,`<div class="quizGood"><div class="medal">${icon(hits===total?'trophy':'star',38,'gold')}</div><h2>${hits} из ${total} верно</h2><p>${hits===total?'Отлично! Вы справились со всеми вопросами.':'Ошибки можно разобрать и попробовать ещё раз.'}</p><b>${earned?'За этот раунд +'+earned+' XP':'За первый верный ответ на каждый вопрос даётся 5 XP.'}</b></div>
   <div class="actions">${miss.length?btn('missed','Повторить ошибки · '+miss.length,'secondary'):btn('again','Ещё раз','secondary')}${btn('close','Готово','primary')}</div>`);
   return;
 }
 const q=quizBank[ids[index]],answered=picked!==null,ok=picked===q.answer;
 const matrix=q.grid?`<div class="tinyGrid"><div class="label">Данные для вопроса</div>${dataGrid(q.grid)}</div>`:'';
 const steps=ids.map((id,j)=>`<i class="${j===index&&!answered?'now':j>index?'':miss.includes(id)?'bad':'ok'}"></i>`).join('');
 modal(title,`<div class="qBox">
 <div class="qProgress"><span>${index+1} / ${ids.length}</span><div>${steps}</div>${answered&&!ok?'<small>В повторение</small>':answered&&round.added?xp(5):state.quizWins[q.id]?'<small class="green">Решено</small>':xp(5)}</div>
 <h3>${esc(q.question)}</h3>
 <div class="qAssets ${matrix?'duo':''}"><div><div class="label">Запрос</div>${snippet(q.sql)}</div>${matrix}</div>
 <div class="qOptions">${q.options.map((text,i)=>btn('pick',`<kbd>${i+1}</kbd><span>${esc(text)}</span>${answered&&(i===q.answer||i===picked)?icon(i===q.answer?'check':'close',16):''}`,'qOption '+(!answered?'':i===q.answer?'correct':i===picked?'wrong':'other'),'',i)).join('')}</div>
 ${answered?`<div class="whyBox ${ok?'ok':''}"><strong>${ok?'Верно!':'Разберём ответ'}</strong>${fmt(q.why)}</div><div class="actions">${btn('nextQuestion',(index+1===ids.length?'Итоги':'Дальше')+icon('arrow',16),'primary')}</div>`:'<small class="keytip">Выберите ответ мышью или клавишами 1, 2, 3.</small>'}
 </div>`,true);
 if(answered){document.querySelectorAll('.qOption').forEach(b=>b.disabled=true);$('#dialog .modalBody').scrollTop=9999}
}
function answerQuiz(i){
 if(!round||round.picked!==null||!$('.qBox'))return;
 const id=round.ids[round.index],q=quizBank[id];round.picked=i;
 const right=i===q.answer;
 round.added=false;
 if(right){
   round.correct++;markDay();state.review=state.review.filter(k=>k!==id);
   if(!state.quizWins[id]){round.earned+=5;round.added=true;state.quizWins[id]=dateKey()}
 }else{
   round.miss.push(id);if(!state.review.includes(id))state.review.push(id)
 }
 if(round.topic==='daily'&&state.daily?.day===dateKey()&&!Object.hasOwn(state.daily.answers,id))state.daily.answers[id]=right;
 refreshTotals();quizScreen();
}
document.addEventListener('keydown',ev=>{
 if(!$('#dialog').open||!$('.qBox')||ev.repeat||ev.metaKey||ev.ctrlKey||ev.altKey)return;
 if(['1','2','3'].includes(ev.key)){ev.preventDefault();answerQuiz(+ev.key-1)}
 else if(ev.key==='Enter'&&round.picked!==null){ev.preventDefault();trainAction('nextQuestion','')}
});
let puzzleRound=null;
function pieceList(i){
 const list=puzzleBank.filter(p=>p.stage===i);
 modal('SQL-пазлы · '+stages[i].title,`<p>Соберите запрос из готовых фрагментов. За каждый впервые собранный пазл вы получите 10 XP.</p><div class="shelf">${list.map(p=>btn('puzzle',`<span><b>${p.title}</b><small>${esc(p.task)}</small></span>${state.puzzleWins[p.id]?icon('check',17,'green'):icon('right',16)}`,'shelfItem','',p.id)).join('')}</div>`)
}
function startPuzzle(id){
 const p=puzzleBank[id];
 puzzleRound={p,pool:shuffle(p.pieces.map((s,i)=>i)),chosen:[],prefix:null,busy:false};
 puzzleScreen();
}
function puzzleScreen(){
 const {p,pool,chosen,prefix,result,added,error}=puzzleRound;
 const other=puzzleBank.find(x=>x.stage===p.stage&&x.id!==p.id);
 if(result){
   modal(p.title,`<div class="pBody"><div class="whyBox ok"><strong>Запрос собран! ${added?'+10 XP':''}</strong>${fmt(p.why)}</div>${snippet(p.pieces.join('\n'))}
   <div class="pResult">${dataGrid(result)}</div>
   <div class="actions">${btn('close','Завершить','secondary')}${btn('puzzle','Другой пазл '+icon('arrow',16),'primary','',other.id)}</div></div>`,true);
   return;
 }
 const ready=chosen.length===p.pieces.length;
 const previous=$('.pBody .studyNote');
 const showHint=prefix!==null || (chosen.length>0 && !!previous?.open);
 const place=(i,k)=>btn('unpiece',`<small>${k+1}</small><span>${paint(p.pieces[i])}</span>${icon('close',14)}`,'inPiece '+(prefix===null?'':k===prefix?'wrong':k<prefix?'correct':''),'Убрать строку '+(k+1),k);
 modal('Пазл · '+p.title,`<div class="pBody"><h3>${esc(p.task)}</h3><p class="muted">Выбирайте фрагменты по порядку. Нажмите на собранную строку, чтобы вернуть её в список.</p>
 ${studyNote('Подсказка к пазлу',p.hint,showHint)}
 <div class="pBoard"><div><div class="label">Фрагменты</div>${pool.filter(i=>!chosen.includes(i)).map(i=>btn('piece',`<span>${paint(p.pieces[i])}</span>${icon('plus',15)}`,'piece','',i)).join('')||'<small>Все фрагменты выбраны. Проверьте порядок.</small>'}</div>
 <div><div class="label">Ваш запрос · ${chosen.length} / ${pool.length}</div>${chosen.map(place).join('')}${!ready?`<div class="pNext">${chosen.length+1} &nbsp; Выберите фрагмент</div>`:''}</div></div>
 ${prefix!==null?`<p class="danger">Первое расхождение в строке ${prefix+1}. Нажмите на выделенную строку и выберите другой фрагмент.</p>`:''}
 ${error?`<p class="danger">${esc(error)}</p>`:''}
 <div class="actions">${btn('pieceList',icon('back',16)+'К пазлам','textBtn','',p.stage)}${btn('pieceReset',icon('reset',16)+'Заново','secondary')}${btn('pieceCheck',icon('check',16)+'Проверить','primary')}</div></div>`,true);
 $('[data-a=pieceCheck]').disabled=!ready;
}
async function checkPuzzle(){
 const r=puzzleRound;
 if(!r||r.busy||r.chosen.length!==r.pool.length||r.result)return;
 r.busy=true;
 try{
  const data=await call('puzzle',{id:r.p.id,order:r.chosen});
  if(puzzleRound!==r||!$('#dialog').open||!$('.pBoard'))return;
  if(data.ok){
    r.added=!state.puzzleWins[r.p.id];state.puzzleWins[r.p.id]=dateKey();markDay();r.result=data.grid;refreshTotals()
  }else r.prefix=data.prefix;
 }catch(e){r.error=e.message}
 finally{r.busy=false}
 puzzleScreen();
}
function trainAction(a,v){
 const n=+v;
 switch(a){
 case 'daily':blitz('daily');break;
 case 'blitz':blitz(n);break;
 case 'retryBlitz':blitz('review');break;
 case 'review':reviewShelf(false);break;
 case 'bookmarks':reviewShelf(true);break;
 case 'pick':answerQuiz(n);break;
 case 'again':blitz(['review','repeat'].includes(round.topic)?quizBank[round.ids[0]].stage:round.topic);break;
 case 'missed':round={title:'Повторение',topic:'repeat',ids:[...round.miss],correct:0,miss:[],index:0,picked:null,earned:0};quizScreen();break;
 case 'nextQuestion':if(round&&round.picked!==null){round.index++;round.picked=null;quizScreen()}break;
 case 'pieceList':pieceList(n);break;
 case 'puzzle':startPuzzle(n);break;
 case 'pieceCheck':checkPuzzle();break;
 case 'pieceReset':startPuzzle(puzzleRound.p.id);break;
 case 'piece':
 case 'unpiece':{
   const r=puzzleRound;
   if(!r||r.busy||r.result)break;
   if(a==='piece'&&!r.chosen.includes(n))r.chosen.push(n);
   if(a==='unpiece')r.chosen.splice(n,1);
   r.prefix=null;puzzleScreen();break
 }
 default:return false;
 }
 return true;
}

