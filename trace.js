'use strict';
const rowCount=g=>(g.clipped?'≥ ':'')+g.rows.length+' '+plural(g.rows.length,'строка','строки','строк');
const colCount=g=>g.cols.length+' '+plural(g.cols.length,'столбец','столбца','столбцов');
const schemaOf=name=>tables.find(t=>t.name===name);
function lessonIO(l){
 const {sources,shape,sort}=l.io,g=work.expected;
 const inputs=Object.entries(sources).map(([name,fields])=>{
   const t=schemaOf(name);
   return btn('ioTable',`<span><b>${esc(name)}</b><small>${rowCount(t.sample)}</small>${icon('right',13)}</span><code>${fields.map(esc).join(', ')}</code>`,'ioSource','Показать исходные данные '+name,name);
 }).join('');
 const output=l.verify?(l.access==='products'?'Проверяется состояние products после скрипта.':'Проверяется структура объекта. Добавлять SELECT не нужно.'):(l.names?'Сохраните названия и порядок столбцов.':'Сохраните порядок столбцов. Заголовки могут отличаться.');
 const rules=[output,...l.verify?[]:[sort?'Порядок строк обязателен. '+sort+'.':'Порядок строк свободный.']];
 return `<section class="ioCard"><div class="ioBlock"><h4>${icon('db',15)} Ввод</h4>
 ${inputs||'<div class="ioShape">Таблицы notes в базе ещё нет. Все параметры новой таблицы указаны в задании.</div>'}</div>
 <div class="ioBlock"><h4>${icon('table',15)} Вывод</h4>
 <div class="ioShape">${esc(shape)}</div>
 ${g?`<div class="ioFields">${g.cols.map(c=>`<code>${esc(c)}</code>`).join('')}</div>`:''}
 <div class="ioRules">${rules.map(r=>`<div>${esc(r)}</div>`).join('')}
 ${l.need?.length?`<div>Используйте ${l.need.map(n=>`<code>${esc(n)}</code>`).join(', ')}.</div>`:''}</div>
 ${g?btn('ioTable','Образец вывода · '+rowCount(g)+icon('arrow',14),'textBtn','Показать результат на учебных данных','out'):''}
 </div></section>`;
}
function ioTable(value){
 const {l,expected}=work, {sources,shape,sort}=l.io;
 const output=value==='out',t=schemaOf(value);
 const fields=output?[]:sources[value], indices=fields.map(c=>t.sample.cols.indexOf(c));
 const grid=output?expected:{cols:fields,rows:t.sample.rows.map(r=>indices.map(i=>r[i]))};
 if(!grid)return;
 const modes=Object.keys(sources).map(v=>[v,v]).concat([['out','Вывод']]);
 const title=output?'Образец вывода':'Ввод · '+names[value];
 const desc=output?`<p>${esc(shape)} ${sort?'Сортировка по условию. '+esc(sort)+'.':''}</p>`:
   `<div class="ioLegend">${indices.map(i=>`<span><code>${esc(t.fields[i][1])}</code> <small>${esc(t.fields[i][2])}</small> ${esc(explainFields[value][i])}</span>`).join('')}</div>`;
 modal('Ввод и вывод · '+l.title,`<div class="ioViewer">
 <div class="ioSwitch">${modes.map(([v,label])=>btn('ioTable',label,v===value?'selected':'','',v)).join('')}</div>
 <div class="ioBar"><strong>${esc(title)}</strong><small>${rowCount(grid)} · ${colCount(grid)}</small></div>
 ${desc}${dataGrid(grid)}
 <small class="ioNote">${output?'Это образец для текущих данных. При проверке используется и второй набор строк.':'Показаны нужные для задания поля. Все столбцы доступны во вкладке «Таблицы».'}</small>
 </div>`,true);
}

let replay=null;
async function showTrace(example=false){
 if(!$('#sql')||work.busy)return;
 const sql=example?work.l.example:$('#sql').value;
 if(!sql.trim()){
   modal('Разбор запроса',`<p>Напишите SQL в редакторе или посмотрите, как работает пример. Ваш черновик сохранится.</p>
   <div class="actions">${btn('close','К редактору','secondary')}${work.lab?btn('traceLabDemo','Разобрать пример','primary'):btn('traceSample','Разобрать пример','primary')}</div>`);
   return;
 }
 await requestTrace(sql,example);
}
async function requestTrace(sql,example=false,demo=false){
 const id=current,mark=epoch;
 stopTrace();
 modal('Запрос по шагам','<div class="blank traceLoading">Получаем таблицы из SQLite…</div>');
 const anchor=$('.traceLoading');
 try{
   const {steps,notes}=await call('trace',{id,sql,example});
   if(mark!==epoch||!anchor.isConnected||!$('#dialog').open)return;
   beginReplay(sql,steps,notes,example||demo);
 }catch(e){
   if(mark!==epoch||!anchor.isConnected||!$('#dialog').open)return;
   traceProblem(e,example);
 }
}
function beginReplay(sql,steps,notes=[],example=false,lang='sql'){
   stopTrace();
   const pandas=lang==='pandas',ab=lang==='ab';
   if(ab){
     sql=steps.map(f=>f.code).join('\n\n');
     let pos=0;
     steps.forEach(f=>{f.focus=[pos,pos+f.code.length];pos+=f.code.length+2});
   }
   replay={sql,steps,notes,example,lang,index:0,compare:false,full:false,only:false,delay:3000,timer:null};
   modal((ab?'Расчёт':pandas?'pandas':example?'Пример':'Запрос')+' по шагам',
     `<section id="replay">
       <div class="traceLayout">
         <aside class="stepRail"><div class="label">${ab?'Этапы расчёта':pandas?'Преобразования':'Логика запроса'}</div><div class="railEntries"></div>
           <small>${notes.map(esc).join(' ')} ${ab?'Расчёты используют выбранные параметры. Округлённые значения показаны для чтения.':pandas?'Слева в таблице показан индекс pandas. Вспомогательные маски и группы показаны отдельно.':'SQLite может выполнять операции в другом порядке.'}</small>
         </aside>
         <div class="traceFrame"><div class="traceInfo" aria-live="polite"></div><div class="traceSheets"></div></div>
       </div>
       <footer class="traceControls">
          ${btn('tracePlay','','secondary autoStep','Автопоказ или пауза (пробел)')}
          <select aria-label="Скорость показа" title="Время на шаг" id="traceSpeed"><option value="6000">6 с</option><option value="3000" selected>3 с</option><option value="1500">1,5 с</option></select>
          <div class="traceProgress"><span></span><i></i></div>
          ${btn('tracePrev',icon('left',16)+'Назад','secondary','Предыдущий шаг (←)')}
          ${btn('traceNext','','primary')}
       </footer>
     </section>`,true);
   $('#dialog').classList.add('traceWindow');
   $('#dialog .modalHead h2').insertAdjacentHTML('beforebegin',`<span class="replayBadge">${icon('flow',21)}</span>`);
   $('#dialog .modalHead h2').insertAdjacentHTML('afterend',btn('traceSQL','','textBtn'));
   $('#traceSpeed').onchange=e=>{replay.delay=+e.target.value;scheduleTrace()};
   drawTrace();
   $('#dialog').addEventListener('close',stopTrace,{once:true});
}
function traceProblem(e,example){
   modal('Не удалось разобрать запрос',`<div class="traceError">${icon('alert',19)}<span>${esc(e.message)}</span></div>
     <p>Проверьте запрос в редакторе и запустите разбор ещё раз. Черновик и баллы сохранены.</p>
     <div class="actions">${!work.lab&&!example?btn('traceSample','Разобрать пример','secondary'):''}${btn('close','К редактору','primary')}</div>`);
}
function stopTrace(){
 if(replay?.timer)clearTimeout(replay.timer);
 replay=null;
}
function scheduleTrace(){
 const r=replay;
 if(!r||!r.timer)return;
 clearTimeout(r.timer);
 r.timer=setTimeout(()=>{
   if(replay!==r||!$('#dialog').open||!$('#replay'))return stopTrace();
   goTrace(r.index+1,true)
 },r.delay);
}
function pauseTrace(){
 if(!replay)return;
 clearTimeout(replay.timer);
 replay.timer=null;
}
function goTrace(index,auto=false){
 const r=replay;
 r.index=Math.max(0,Math.min(index,r.steps.length-1));
 if(!auto||r.index===r.steps.length-1)pauseTrace();
 r.only=false;
 drawTrace();
 scheduleTrace();
}
function playTrace(){
 const r=replay;
 if(r.steps.length<2)return;
 if(r.timer)pauseTrace();
 else{
   if(r.index===r.steps.length-1)goTrace(0);
   r.timer=-1;
   scheduleTrace();
 }
 drawControls();
}
function drawControls(){
 const r=replay,n=r.steps.length,first=r.index===0,end=r.index===n-1;
 $('.traceProgress span').textContent='Шаг '+(r.index+1)+' из '+n;
 $('.traceProgress i').style.setProperty('--pos',((r.index+1)/n*100)+'%');
 $('.autoStep').innerHTML=r.timer?icon('pause',16)+'Пауза':icon('play',13)+(end?'Повторить':'Автопоказ');
 $('.autoStep').disabled=n===1;$('#traceSpeed').disabled=n===1;
 $('[data-a=tracePrev]').disabled=first;
 $('[data-a=traceNext]').innerHTML=end?(r.lang==='ab'?'К заданию':'К редактору')+icon('check',16):'Дальше'+icon('arrow',16);
 $('[data-a=traceSQL]').innerHTML=icon('code',16)+(r.full?'Фрагмент шага':r.lang==='ab'?'Все формулы':r.lang==='pandas'?'Весь код':'Весь запрос');
}
function traceDelta(a,b){
 const empty={before:new Map(),after:new Map(),moved:0,changes:0,added:0,removed:0,compatible:false};
 if(!a||a.grid.clipped||b.grid.clipped)return empty;
 const x=a.grid,y=b.grid;
 if(JSON.stringify(x.cols)!==JSON.stringify(y.cols))return empty;
 const key=x.cols.indexOf('id'),canKey=key>=0&&a.table&&a.table===b.table&&
    [x,y].every(g=>g.rows.every(v=>v[key]!=null)&&new Set(g.rows.map(v=>v[key])).size===g.rows.length);
 const repr=r=>JSON.stringify(canKey?r[key]:r), bag=new Map(),d=empty;
 d.compatible=true;
 x.rows.forEach((v,i)=>{const k=repr(v);if(!bag.has(k))bag.set(k,[]);bag.get(k).push(i)});
 y.rows.forEach((v,j)=>{
   const i=bag.get(repr(v))?.shift();
   if(i===undefined){d.after.set(j,{kind:'added'});d.added++;return}
   const diff=canKey?v.map((z,k)=>x.rows[i][k]===z?-1:k).filter(k=>k>=0):[];
   if(diff.length){
     d.before.set(i,{kind:'oldCell',indices:diff});
     d.after.set(j,{kind:'newCell',indices:diff});d.changes++;
   }else if(i!==j&&(b.label==='ORDER BY'||b.op==='sort_values'||b.op==='sort_index')){
     d.before.set(i,{kind:'moved',pos:j+1});d.after.set(j,{kind:'moved',pos:i+1});d.moved++;
   }
 });
 for(const indices of bag.values())for(const i of indices){d.before.set(i,{kind:'removed'});d.removed++}
 return d;
}
function deltaText(a,b,d){
 if(!a)return 'Исходный шаг';
 if(a.grid.clipped||b.grid.clipped)return 'Показана часть данных';
 if(!d.compatible){
    const from=a.grid.cols.length,to=b.grid.cols.length;
    return from!==to?'Столбцы '+from+' → '+to:'Другой набор полей';
 }
 return [d.added?'Добавлено '+d.added:'',d.removed?'Убрано '+d.removed:'',d.changes?'Изменено '+d.changes:'',d.moved?'Сменили место '+d.moved:''].filter(Boolean).join(' · ')||'Данные совпадают';
}
function traceCode(frame,r){
 const paint=r.lang==='pandas'?pythonPaint:r.lang==='ab'?esc:window.paint;
 const snippet=source=>`<pre class="snippet">${paint(source)}</pre>`;
 if(!r.full)return snippet(frame.code);
 if(!frame.focus)return snippet(r.sql);
 const [start,end]=frame.focus;
 return `<pre class="snippet">${paint(r.sql.slice(0,start))}<mark>${paint(r.sql.slice(start,end))}</mark>${paint(r.sql.slice(end))}</pre>`;
}
function drawTrace(){
 const r=replay,{index:i,steps}=r,cur=steps[i],prev=steps[cur.parent??(i-1)];
 const split=!!prev&&r.compare,d=traceDelta(prev,cur);
 const diffPossible=d.before.size+d.after.size>0;
 const name=frame=>esc(frame.label)+(frame.table?' · '+esc(frame.table):'');
 const rail=$('.railEntries');
 rail.innerHTML=steps.map((f,k)=>{
   const count=f.grid.rows.length;
   return btn('traceJump',`<span class="stepN">${k+1}</span><b>${esc(f.label)}</b><small>${count}${f.grid.clipped?'+':''}</small>`,
      'railItem '+(k===i?'current':k<i?'past':''),f.label+' · '+rowCount(f.grid),k)
 }).join('');
 const selected=$('.railItem.current');selected.setAttribute('aria-current','step');
 selected.scrollIntoView({block:'nearest'});
 const canCompare=i>0;
 const sheet=(f,old)=>{
  const changes=old?d.before:d.after;
  const shown=f.grid.rows.map((row,j)=>j).filter(j=>!r.only||changes.has(j));
  const g={...f.grid,rows:shown.map(j=>f.grid.rows[j]),index:f.grid.index?shown.map(j=>f.grid.index[j]):undefined};
  const head=split?(old?'До · ':'После · ')+name(f):i===steps.length-1?'Итог':'Результат шага';
  return `<div class="traceSheet ${old?'beforeSheet':'afterSheet'}">
    <div class="sheetCaption"><b>${head}</b><small>${r.only?`Показано ${shown.length} из ${f.grid.rows.length}`:rowCount(f.grid)+' · '+colCount(f.grid)}</small></div>
    ${!shown.length&&r.only?'<div class="blank">Нет изменённых строк</div>':dataGrid(g)}
    </div>`;
 };
 const info=$('.traceInfo');
 const mapExplain={FROM:'Источник',SELECT:'Выбор столбцов',DISTINCT:'Без повторов',WHERE:'Отбор строк',HAVING:'Отбор групп','GROUP BY':'Группировка','ORDER BY':'Сортировка',LIMIT:'Ограничение',OFFSET:'Пропуск строк',JOIN:'Соединение','LEFT JOIN':'Левое соединение','SELECT · OVER':'Оконная функция',UPDATE:'Изменение данных',ROLLBACK:'Откат изменений',INSERT:'Добавление строк',DELETE:'Удаление строк'};
 let subtitle=cur.table?cur.table:(mapExplain[cur.label]||'');
 info.innerHTML=`<div class="traceTop"><h3>${esc(cur.label)}${subtitle?`<span>${esc(subtitle)}</span>`:''}</h3>
   ${canCompare?btn('traceCompare',icon('split',15)+(split?'Одна таблица':'Сравнить'),'secondary '+(split?'chosen':''),'Сопоставить таблицы до и после шага'):''}</div>
   <p>${esc(cur.explain)}</p>
   <div class="traceCode ${r.full?'allSQL':''}">${traceCode(cur,r)}</div>
   <div class="traceStats">
     <strong>${prev?prev.grid.rows.length+(prev.grid.clipped?'+':'')+icon('arrow',15):''}${rowCount(cur.grid)}</strong>
     <span>${esc(deltaText(prev,cur,d))}</span>
     ${diffPossible?btn('traceOnly',r.only?'Все строки':'Только изменения','textBtn'):''}
   </div>`;
 const codeBox=$('.traceCode pre'),focus=codeBox.querySelector('mark');
 if(focus){
   const off=focus.getBoundingClientRect().top-codeBox.getBoundingClientRect().top;
   codeBox.scrollTop=Math.max(0,off-codeBox.clientHeight/3);
 }
 const view=$('.traceSheets');
 view.classList.toggle('split',split);
 view.innerHTML=(split?sheet(prev,true):'')+sheet(cur,false);
 const decorate=(selector,frame,old,changes)=>{
    const grid=$(selector+' .tableScroll');
    if(!grid)return;
    if(prev&&!d.compatible&&!prev.grid.clipped&&!cur.grid.clipped){
       const other=old?cur.grid:prev.grid;
       const pool=other.cols.map(c=>c.toLowerCase());
       grid.querySelectorAll('th:not(.index)').forEach(th=>{
          const idx=pool.indexOf(th.textContent.toLowerCase());
          if(idx<0)th.classList.add(old?'lostCol':'freshCol');else pool.splice(idx,1);
       });
    }
    const visible=frame.grid.rows.map((row,j)=>j).filter(j=>!r.only||changes.has(j));
    const rows=grid.querySelectorAll('tbody tr');
    rows.forEach((el,k)=>{
       const j=visible[k],style=changes.get(j);
       el.cells[0].textContent=frame.grid.index?.[j]??j+1;
       if(!style)return;
       if(style.pos&&frame.grid.index)el.cells[0].title='Позиция в другой таблице — '+style.pos;
       el.classList.add(style.kind);
       if(style.indices)style.indices.forEach(c=>el.cells[c+1].classList.add('changed'));
       if(style.pos && !frame.grid.index){
          el.cells[0].textContent=old?`${j+1} → ${style.pos}`:`${style.pos} → ${j+1}`;
          el.cells[0].title='Позиция до и после сортировки';
       }
    });
    const first=grid.querySelector('tr.added, tr.removed, tr.oldCell, tr.newCell');
    if(first&&first.offsetTop+first.offsetHeight>grid.clientHeight)grid.scrollTop=first.offsetTop-grid.clientHeight/2;
    const cell=grid.querySelector('td.changed');
    if(cell&&cell.offsetLeft+cell.offsetWidth>grid.clientWidth)grid.scrollLeft=cell.offsetLeft-grid.clientWidth/2;
 };
 if(split)decorate('.beforeSheet',prev,true,d.before);
 decorate('.afterSheet',cur,false,d.after);
 drawControls();
}
function traceAction(a,v){
 if(a==='traceLabDemo'){requestTrace(startLab,false,true);return true}
 if(!replay||!$('#replay'))return false;
 const r=replay;
 switch(a){
 case 'traceJump':goTrace(+v);break;
 case 'tracePrev':goTrace(r.index-1);break;
 case 'traceNext':if(r.index===r.steps.length-1)closeModal();else goTrace(r.index+1);break;
 case 'tracePlay':playTrace();break;
 case 'traceCompare':pauseTrace();r.compare=!r.compare;r.only=false;drawTrace();break;
 case 'traceOnly':pauseTrace();r.only=!r.only;if(r.only)r.compare=true;drawTrace();break;
 case 'traceSQL':pauseTrace();r.full=!r.full;drawTrace();break;
 default:return false;
 }
 return true;
}
document.addEventListener('keydown',ev=>{
 if(!replay||!$('#dialog').open||!$('#replay')||ev.target.tagName==='SELECT'||ev.ctrlKey||ev.altKey||ev.metaKey)return;
 if(ev.key==='ArrowRight'||ev.key==='ArrowLeft'){ev.preventDefault();goTrace(replay.index+(ev.key==='ArrowRight'?1:-1))}
 if(ev.code==='Space'){ev.preventDefault();if(!ev.repeat)playTrace()}
});
