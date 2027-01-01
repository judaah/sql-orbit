'use strict';
const sqlwords=new Set(('SELECT WITH RECURSIVE DISTINCT ALL FROM WHERE AND OR NOT IS BETWEEN IN LIKE GLOB ASC DESC AS ORDER GROUP BY HAVING LIMIT OFFSET JOIN FULL RIGHT CROSS NATURAL ON INNER LEFT OUTER USING UNION EXCEPT INTERSECT VALUES INSERT INTO DELETE UPDATE SET CREATE TABLE PRIMARY KEY INT INTEGER TEXT REAL UNIQUE CASE WHEN THEN ELSE END CAST IF EXISTS DEFAULT CHECK INDEX OVER PARTITION ROWS RANGE UNBOUNDED PRECEDING FOLLOWING CURRENT ROW EXPLAIN QUERY PLAN BEGIN TRANSACTION COMMIT ROLLBACK REFERENCES RETURNING FILTER COLLATE WINDOW ALTER DROP SAVEPOINT TO RELEASE CONFLICT DO NOTHING EXCLUDED EXCEPT FIRST LAST NULLS').split(' '));
const sqlfunc=new Set(('SUM MAX MIN COUNT AVG ROUND COALESCE IFNULL NULLIF SUBSTR LENGTH UPPER LOWER REPLACE GROUP_CONCAT DATE STRFTIME JULIANDAY TIME DATETIME ABS RANK DENSE_RANK ROW_NUMBER LAG LEAD INSTR PERCENT_RANK CUME_DIST NTILE FIRST_VALUE LAST_VALUE TRIM').split(' '));
function paint(sql){
 let html='',pos=0;
 const pattern=/--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)|'(?:''|[^'])*(?:'|$)|"(?:""|[^"])*(?:"|$)|[a-zA-Z_]\w*|\b\d+(?:\.\d+)?\b/g;
 for(const m of sql.matchAll(pattern)){
  const token=m[0],upper=token.toUpperCase();
  const cls=token.startsWith('--')||token.startsWith('/*')?'comment':/^['"]/.test(token)?'string':sqlwords.has(upper)?'sqlkw':sqlfunc.has(upper)?'func':/^\d/.test(token)||upper==='NULL'?'digit':names[token.toLowerCase()]&&Object.hasOwn(names,token.toLowerCase())?'tbl':'';
  html+=esc(sql.slice(pos,m.index))+(cls?`<span class="${cls}">${esc(token)}</span>`:esc(token));pos=m.index+token.length;
 }
 return html+esc(sql.slice(pos));
}
const snippet=sql=>`<pre class="snippet">${paint(sql)}</pre>`;
const explainFields={
 products:['Номер товара','Название','Категория','Цена в рублях','Остаток, шт.'],
 customers:['Номер клиента','Имя','Город','Дата регистрации','Электронная почта','Кто пригласил → customers.id'],
 orders:['Номер заказа','Клиент → customers.id','Дата заказа','paid · pending · cancelled','Сумма в рублях'],
 order_items:['Заказ → orders.id','Товар → products.id','Количество','Цена за штуку при покупке']
};
const startLab='SELECT name, category, price\nFROM products\nORDER BY price DESC\nLIMIT 5;';
let work={};
function openLesson(id){
 const l=lessons[id];if(!l)return;
 if(!unlocked(l.stage))return setStage(l.stage);
 if($('#dialog').open)closeModal();
 epoch++;page='lesson';stage=l.stage;current=id;compact=true;
 state.tracks[stage]=!!l.extra;state.last=id;state.stage=l.stage;save();renderNav();
 $('#view').className=page;$('#view').scrollTop=0;workspace(false);
}
function workspace(lab){
 const l=lessons[current];
 const key=lab?'lab':String(current);
 const initialSQL=lab?startLab:(l.starter||'');
 work={lab,key,l,initialSQL,tab:lab?'schema':'theory',busy:false,grid:null,expected:null,result:'actual',feedback:'',success:false,error:'',ms:0,version:0};
 $('#view').innerHTML=`<div class="workspace ${lab?'practice':''}">
 <section class="study card"><div class="tabs" id="studyTabs"></div><div class="studyScroll" id="reading"></div></section>
 <div class="ide">
 <section class="editor card"><div class="editorHeader"><strong>${icon('code',18,'lav')} <span class="editorLabel">Редактор </span>SQL</strong>
 ${lab?'':btn('visual',icon('layers',15)+'Схема','editorViz',visualTitles[stage],stage)}<span class="dialect"><em></em> SQLite</span>${ib('resetCode','reset','Восстановить начальный запрос')}</div>
 <div class="editspace"><pre id="numbers" aria-hidden="true"></pre><pre id="syntax" aria-hidden="true"></pre><textarea id="sql" aria-label="Редактор SQL" placeholder="Напишите SQL-запрос…" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" wrap="off" maxlength="30000"></textarea></div>
 <div class="editActions">${!lab?btn('hint',icon('bulb',17,'gold')+'<span>Подсказка</span>','hintBtn','Подсказки без потери XP'):`<span class="soft">Каждый запуск — на новой копии базы</span>`}
 <div>${btn('trace',icon('flow',17)+'По шагам','secondary traceBtn','Разобрать запрос из редактора (⌥ ⌘ Enter)')}${btn('run',icon('play',14)+'Выполнить <kbd>⌘ ↵</kbd>',lab?'primary':'secondary','Выполнить запрос (⌘ Enter)')}${lab?'':btn('check',icon('check',17)+'Проверить','primary','Проверить решение (⇧ ⌘ Enter)')}</div></div></section>
 <div class="divider" title="Перетащите, чтобы изменить высоту редактора"></div>
 <section class="result card"><div class="tabs" id="outputTabs"></div><div id="output" aria-live="polite"></div></section>
 </div></div>`;
 const box=$('#sql');
 box.value=state.drafts[key]??initialSQL;
 box.addEventListener('input',()=>{
    work.version++;state.drafts[key]=box.value;work.newStage=false;work.diff=null;
    if(work.feedback||work.error||work.grid){Object.assign(work,{feedback:'',success:false,error:'',grid:null});showOutput()}
    colorize();save()
 });
 box.addEventListener('scroll',syncScroll);
 box.addEventListener('keydown',ev=>{
   if(ev.key==='Tab'&&!ev.shiftKey){ev.preventDefault();document.execCommand('insertText',false,'  ')}
   if(ev.key==='Enter'&&(ev.ctrlKey||ev.metaKey)){ev.preventDefault();if(ev.altKey)showTrace();else runQuery(!lab&&ev.shiftKey)}
 });
 const drag=$('.divider');
 drag.onpointerdown=ev=>{drag.setPointerCapture(ev.pointerId);drag.classList.add('drag')};
 drag.onpointermove=ev=>{
  if(!drag.hasPointerCapture(ev.pointerId))return;
  const r=$('.ide').getBoundingClientRect();
  const size=Math.max(210,Math.min(ev.clientY-r.y-6,r.height-194));
  $('.ide').style.setProperty('--first',size+'px');
 };
 drag.onlostpointercapture=()=>drag.classList.remove('drag');
 colorize();studyTab(work.tab);showOutput();
 if(!lab)fetchExpected();
 if(!phone.matches)box.focus({preventScroll:true});box.setSelectionRange(box.value.length,box.value.length);
}
function syncScroll(){
 const box=$('#sql');
 $('#syntax').style.transform=`translate(${-box.scrollLeft}px,${-box.scrollTop}px)`;
 $('#numbers').style.transform=`translateY(${-box.scrollTop}px)`;
}
function colorize(){
 const box=$('#sql');
 $('#numbers').textContent=box.value.split('\n').map((_,i)=>i+1).join('\n');
 $('#syntax').innerHTML=paint(box.value)+'\n';
 syncScroll();
}
function studyTab(tab){
 work.tab=tab;const {l,lab}=work;
 $('#studyTabs').innerHTML=(lab?[['schema','db','Таблицы'],['history','clock','История']]:[['theory','book','Урок'],['schema','db','Таблицы']]).map(([t,i,title])=>btn('tab',icon(i,16)+title,'tab '+(t===tab?'active':''),'',t)).join('');
 const el=$('#reading');el.scrollTop=0;
 if(!lab)$('#studyTabs').insertAdjacentHTML('beforeend',btn('jump','К заданию'+icon('down',14),'textBtn jumpTo'));
 if(tab==='theory'){
  const siblings=group(stage,l.extra),previous=siblings[l.position-1],next=siblings[l.position+1];
  el.innerHTML=`<div class="lessonTitle"><div class="eyebrow"><span>${lessonMarker()} ${pad(l.position+1)}</span><span id="credit">${done(current)?'<span class="finished">Пройдено</span>':xp(stages[stage].xp)}</span>${bookmarkButton()}</div><h2>${esc(l.title)}</h2></div>
  <div class="theory">${fmt(l.theory)}<div class="sampleLabel"><div class="label">Пример</div>${btn('runExample',icon('play',12)+'Результат примера','textBtn')}</div>${snippet(l.example)}${exampleGuide(l)}${checkpoint('sql',l.id)}</div>
  <div class="mission"><h3>${icon('target',19,'lav')} Задание</h3>${fmt(l.task)}<div id="conditions">${lessonIO(l)}</div></div>
  <div id="hints"></div>
  <div class="lessonPager">${previous?btn('lesson',icon('left',15)+'Назад','textBtn','Предыдущий урок',previous.id):btn('home',icon('list',16)+'К урокам','textBtn')}
  ${next?btn('lesson','Дальше'+icon('right',15),'textBtn','Следующий урок',next.id):btn('home','К этапу'+icon('right',15),'textBtn')}</div>`;
  drawHints();
 } else if(tab==='schema'){
  const first=(lab?[]:l.tables);
  const ts=[...first,...tables.map(x=>x.name).filter(n=>!first.includes(n))];
  el.innerHTML=`<h2 class="dbTitle">Учебный магазин</h2><p class="muted small">${lab?'Выполняйте один запрос или несколько команд через точку с запятой. Внизу появится результат последней команды. Изменения действуют только до конца запуска.':'Откройте таблицу, чтобы посмотреть столбцы и исходные строки. Нажмите на имя столбца, чтобы вставить его в запрос.'}</p>
  ${ts.map((name,i)=>{
    const t=tables.find(x=>x.name===name);
    return `<details class="schema" ${i===0?'open':''}><summary>${icon('table',17,'lav')}<b>${name}</b><small>${names[name]}</small>${icon('down',15)}</summary>
    <div class="fields">${t.fields.map((f,k)=>`<div><div>${btn('insertName',esc(f[1]),'fieldInsert','Вставить имя столбца в запрос',f[1])}${f[5]?'<span class="pk">PK</span>':''}<small>${f[2]}</small></div><small>${explainFields[name][k]}</small></div>`).join('')}</div>
    ${btn('sample',icon('eye',16)+'Смотреть данные · '+t.sample.rows.length,'secondary full','',name)}</details>`;
   }).join('')}<p class="muted small">PK — первичный ключ. Стрелка показывает связь между таблицами.</p>`;
 }else{
   el.innerHTML=`<h2 class="dbTitle">Последние запросы</h2><p class="muted small">Здесь хранятся 20 последних успешных запусков песочницы.</p>`+
    (state.history.map((sql,k)=>btn('restore',snippet(sql),'historyEntry','Открыть в редакторе',k)).join('')||'<div class="blank">Пока нет запросов</div>');
 }
}
function jumpTask(){
 if(work.tab!=='theory')studyTab('theory');
 const box=$('#reading');
 box.scrollTop+=document.querySelector('.mission').getBoundingClientRect().top-box.getBoundingClientRect().top;
}
function drawHints(){
 if(!$('#hints'))return;
 if(done(current)&&!$('#mine')){
   $('.lessonPager').firstElementChild.insertAdjacentHTML('afterend','<div id="mine">'+btn('mine','Мой ответ','textBtn')+'</div>');
 }
 const n=state.seenHints[current]||0;
 $('#hints').innerHTML=work.l.hints.slice(0,n).map((text,j)=>`<div class="hint"><b>${icon('bulb',16)} ${hintLabel(j)}</b>${fmt(text)}</div>`).join('')+
 (n===3?`<div class="answer"><div class="label">Один из вариантов</div>${snippet(work.l.solution)}<small>Попробуйте написать запрос своими словами и проверить его в редакторе.</small></div>`:'')+
 (n<2?btn('hint',icon('bulb',16,'gold')+(n?'Ещё подсказка':'Показать подсказку')+' · '+n+'/2','secondary full'):
  btn(n===2?'answer':'hideAnswer',icon('eye',16)+(n===2?'Показать решение':'Скрыть решение'),'secondary full'));
}
function reveal(answer=false){
 if(work.lab)return;
 if(work.tab!=='theory')studyTab('theory');
 const n=state.seenHints[current]||0;
 state.seenHints[current]=answer?3:Math.min(2,n+1);
 drawHints();save();$('#reading').scrollTop=$('#reading').scrollHeight;
}
function dataGrid(grid){
 if(!grid.cols.length)return `<div class="blank">Скрипт выполнен. Изменено строк — ${grid.changes}.</div>`;
 return `<div class="tableScroll"><table><thead><tr><th class="index">${grid.index?'index':'#'}</th>${grid.cols.map(c=>`<th title="${esc(c)}">${esc(c)}</th>`).join('')}</tr></thead>
 <tbody>${grid.rows.map((r,j)=>`<tr><td class="index">${esc(grid.index?.[j]??j+1)}</td>${r.map(c=>`<td title="${esc(c)}">${c===null?'<i>NULL</i>':c===''?'<i>\'\'</i>':esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>
 ${!grid.rows.length?'<div class="blank">Запрос не вернул строк</div>':''}</div>`;
}
async function fetchExpected(){
 const mark=epoch;
 try{
  const {grid}=await call('expected',{id:current});
  if(epoch!==mark)return;
  work.expected=grid;if($('#conditions'))$('#conditions').innerHTML=lessonIO(work.l);
  if(work.result==='sample')showOutput();
 }catch(e){if(epoch===mark)toast(e.message)}
}
function showOutput(){
 const {lab,result,feedback,error,success,ms}=work;
 const sample=result==='sample';
 const grid=sample?work.expected:work.grid;
 let stats=grid?`<span class="stats">${grid.clipped?'Первые ':''}${grid.rows.length} ${plural(grid.rows.length,'строка','строки','строк')}${sample?'':' · '+(ms||'<1')+' мс'}</span>`:'';
 $('#outputTabs').innerHTML=btn('actual',icon('table',16)+'Результат','tab '+(!sample?'active':''))+
   (lab?'':btn('expected','Образец','tab '+(sample?'active':'')))+(chartable(grid)?btn('graph',icon('chart',16)+'<span>График</span>','tab chartBtn','Построить график'):'')+stats;
 let banner='';
 if(feedback){
  let more='';
  if(success){
    const list=group(stage,onPractice(stage));
    const another=list.slice(work.l.position+1).find(x=>!done(x.id))||list.find(x=>!done(x.id));
    if(another)more=btn('lesson','Дальше'+icon('arrow',15),'mini','Следующий урок',another.id);
    else if(stage+1<stages.length)more=btn('stage','Дальше'+icon('arrow',15),'mini','К следующему этапу',stage+1);
    else more=btn('awards','Награды'+icon('arrow',15),'mini');
  }
  banner=`<div class="feedback ${success?'success':'tryagain'}">${icon(success?'check':'alert',18)}<div>${esc(feedback)}${work.diff?btn('diff','Показать различия '+icon('arrow',14),'textBtn'):''}${work.newStage?btn('stage','Открыть этап «'+stages[stage+1].title+'» '+icon('arrow',14),'textBtn','',stage+1):''}</div>${more}</div>`;
 }
 const empty=error?`<div class="err">${icon('alert',20)}<div>${error.split('\n').map((v,i)=>i?'<small>'+esc(v)+'</small>':esc(v)).join('')}</div></div>`:
  !lab&&!grid&&!sample?lessonPreview():`<div class="placeholder">${icon('table',30)}<strong>Здесь появится результат</strong><span>Выполните запрос или нажмите ⌘ Enter</span></div>`;
 $('#output').innerHTML=banner+(grid?dataGrid(grid):sample?'<div class="blank">Загрузка…</div>':empty);
}
function giveCredit(){
 const first=!done(current),before=unlocked(stage+1);
 const day=dateKey();markDay();state.mistakes=state.mistakes.filter(i=>i!==current);
 if(first)state.completed[current]={day,sql:$('#sql').value};
 work.feedback=first?'Верно! +'+stages[stage].xp+' XP':'Верно! Урок уже пройден.';
 work.newStage=first&&stage<stages.length-1&&!before&&unlocked(stage+1);
 if(completed()===lessons.length)work.feedback='Все '+lessons.length+' задачи решены! '+totalXP()+' XP';
 else if(first&&stage===stages.length-1&&count(stage)===6)work.feedback='Финальный этап пройден!';
 work.success=true;save();renderNav();
 if(work.tab==='theory')drawHints();
 if(work.tab==='theory')$('#credit').innerHTML='<span class="finished">Пройдено</span>';
}
async function runQuery(check){
 if(!$('#sql')||work.busy)return;
 const sql=$('#sql').value, mark=epoch,version=work.version,lab=work.lab;
 work.busy=true;
 $('.ide').classList.add('busy');
 try{
  const data=await call(lab?'lab':check?'check':'run',{id:current,sql});
  if(mark!==epoch||version!==work.version)return;
  Object.assign(work,{grid:data.grid,feedback:data.feedback||'',ms:data.ms,error:'',result:'actual',success:false,newStage:false,diff:null});
  if(data.expected)work.expected=data.expected;
  if(lab){
    state.history=[sql,...state.history.filter(v=>v!==sql)].slice(0,20);
    if(work.tab==='history')studyTab('history');save()
  } else if(check&&data.ok)giveCredit();
  else if(check){
    recordMistake();
    if(data.expected)work.diff=gridDiff(data.grid,data.expected,work.l);
  }
 }catch(e){
   if(mark===epoch&&version===work.version){
     if(check&&!lab)recordMistake();
     Object.assign(work,{error:e.message,feedback:'',result:'actual',grid:null,newStage:false,success:false,diff:null});
   }
 }finally{
  if(mark===epoch){work.busy=false;$('.ide').classList.remove('busy');showOutput()}
 }
}
function replaceCode(value){
 const box=$('#sql');box.focus();box.select();
 if(!document.execCommand('insertText',false,value)||box.value!==value){box.value=value;box.dispatchEvent(new Event('input'))}
 box.scrollTop=0;box.scrollLeft=0;syncScroll();
}
function insertExample(id){
 const old=state.drafts.lab;
 if(old&&old.trim()&&old!==startLab&&old!==lessons[id].example){
  return modal('Открыть пример?',`<p>Запрос заменит текущий черновик песочницы. Выполненные запросы остаются в истории.</p><div class="actions">${btn('close','Отмена','secondary')}${btn('example','Открыть пример','primary','',id)}</div>`);
 }
 editorAction('example',id);
}
function editorAction(a,v){
 if(a==='example'){state.drafts.lab=lessons[+v].example;switchPage('lab');return}
 if(!$('#sql'))return;
 switch(a){
 case 'trace':return showTrace();
 case 'traceSample':return showTrace(true);
 case 'ioTable':return ioTable(v);
 case 'run':return runQuery(false);
 case 'check':return runQuery(true);
 case 'tab':return studyTab(v);
 case 'restore':return replaceCode(state.history[+v]);
 case 'hint':if(!work.lab&&(state.seenHints[current]||0)>=2){
    if(work.tab!=='theory')studyTab('theory');
    $('#reading').scrollTop=$('#reading').scrollHeight;return;
  }return reveal();
 case 'jump':return jumpTask();
 case 'mine':return modal('Моё первое решение',snippet(state.completed[current].sql)+'<div class="actions">'+btn('close','Закрыть','secondary')+'</div>');
 case 'answer':return reveal(true);
 case 'hideAnswer':state.seenHints[current]=2;drawHints();save();return;
 case 'sample':{
  const t=tables.find(x=>x.name===v);
  const legend=t.fields.map((f,i)=>`<span><code>${esc(f[1])}</code> <small>${esc(f[2])}</small> ${esc(explainFields[t.name][i])}</span>`).join('');
  return modal(t.name+' · '+names[t.name],`<div class="ioViewer"><div class="ioLegend">${legend}</div>${dataGrid(t.sample)}</div>`,true);
 }
 case 'expected':work.result='sample';return showOutput();
 case 'actual':work.result='actual';return showOutput();
 case 'resetCode':return modal('Восстановить начало?',`<p>Текст в редакторе вернётся к начальному варианту. Баллы и пройденные уроки сохранятся.</p><div class="actions">${btn('close','Отмена','secondary')}${btn('restoreCode','Восстановить','primary')}</div>`);
 case 'restoreCode':closeModal();return replaceCode(work.initialSQL);
 }
}

