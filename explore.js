'use strict';
const lessonMarker=()=>work.l.debug?'Отладка':work.l.extra?'Практикум':'Урок';
function bookmarkButton(){
 const saved=state.savedLessons.includes(current);
 return btn('bookmark',icon('bookmark',17),'iconBtn bookmarkBtn '+(saved?'kept':''),saved?'Убрать из избранного':'Сохранить в избранное');
}
function recordMistake(){
 if(!state.mistakes.includes(current)){state.mistakes.unshift(current);save()}
}
function gridDiff(g,ref,l){
 if(g.cols.length!==ref.cols.length||l.names&&g.cols.some((c,i)=>l.exactNames?c!==ref.cols[i]:c.toLowerCase()!==ref.cols[i].toLowerCase()))return {headers:true};
 const rowKey=row=>JSON.stringify(row.map(v=>typeof v==='number'?Number(v.toPrecision(13)):v));
 const subtract=(a,b)=>{
    const bag=new Map();
    for(const r of b){const k=rowKey(r);bag.set(k,(bag.get(k)||0)+1)}
    return a.filter(r=>{const k=rowKey(r);if(bag.get(k)){bag.set(k,bag.get(k)-1);return false}return true})
 };
 const extra=subtract(g.rows,ref.rows),absent=subtract(ref.rows,g.rows);
 if(extra.length||absent.length)return {extra,absent};
 const mis=g.rows.findIndex((r,i)=>rowKey(r)!==rowKey(ref.rows[i]));
 if(l.order&&mis!==-1)return {mis};
 return null;
}
function showDifference(source=work){
 const {diff:d,expected:ref,grid:g}=source;
 if(!d||!ref||!g)return;
 const pair=(title,cls,cols,rows)=>`<section class="compare ${cls}"><h3>${title}</h3>${rows.length?dataGrid({cols,rows}):'<small>Нет таких строк</small>'}</section>`;
 let tip='',content='';
 if(d.headers){
    const labels=grid=>grid.cols.map((c,i)=>[i+1,c]);
    tip=page==='unit'?'Сверьте порядок полей и регистр букв. Для переименования используйте rename(columns=…). Если ключ группы стал индексом, верните его через reset_index().':'Сравните количество полей и их порядок. Если в задании указан заголовок, задайте его с помощью AS.';
    content=pair('Ваши столбцы','bad',['№','Имя'],labels(g))+pair('Нужные столбцы','good',['№','Имя'],labels(ref));
 }else if(d.mis!==undefined){
    tip=page==='unit'?'Первое расхождение в порядке строк на позиции '+(d.mis+1)+'. Проверьте sort_values, направления ascending и второй ключ при равенстве.':'Значения совпали. Первое расхождение в порядке строк на позиции '+(d.mis+1)+'. Проверьте ORDER BY, направления сортировки и дополнительные ключи.';
    content=pair('На этой позиции','bad',g.cols,[g.rows[d.mis]])+pair('Ожидается','good',ref.cols,[ref.rows[d.mis]]);
 }else{
    tip='Сопоставили строки по значениям во всех столбцах. Одинаковые строки учитываются столько раз, сколько встречаются. Совпадения скрыты.';
    content=pair('Лишние строки · '+d.extra.length,'bad',g.cols,d.extra)+pair('Не хватает · '+d.absent.length,'good',ref.cols,d.absent);
 }
 modal('Сравнение с образцом',`<div class="inspect"><p>${tip}</p>${content}</div>`,true);
}
let exampleData=null;
async function runExample(){
 const l=work.l;
 modal('Результат примера','<div class="blank">Выполняем SQL…</div>',true);
 const active=$('#dialog .modalBody');
 try{
   const res=await call('example',{id:l.id});
   if(!active.isConnected||!$('#dialog').open)return;
   exampleData=res;exampleView();
 } catch(e){if(active.isConnected)active.textContent=e.message}
}
function exampleView(){
 const {grid,changes}=exampleData;
 const result=changes?'Таблица products после выполнения примера':'Результат';
 modal('Результат примера',`<div class="inspect">${snippet(work.l.example)}
 <div class="sampleTitle"><b>${result} · ${grid.rows.length}</b>${btn('traceSample',icon('flow',16)+'По шагам','secondary traceBtn')}${chartable(grid)?btn('sampleGraph',icon('chart',17)+'График','secondary'):''}</div>
 <div class="exTable">${dataGrid(grid)}</div><p class="sampleNote">Пример выполнен на отдельной копии магазина. Ваш запрос остался в редакторе.</p></div>`,true);
}
const chartable=g=>!!(g?.cols.length&&g.rows.length);
let graph=null;
function graphView(grid,example){
 const numeric=grid.cols.map((c,i)=>i).filter(i=>grid.rows.some(r=>typeof r[i]==='number')&&grid.rows.every(r=>r[i]===null||typeof r[i]==='number'));
 const value=numeric.find(i=>!/(^id$|_id$)/i.test(grid.cols[i]))??numeric.at(-1)??-1;
 const label=grid.cols.findIndex((c,i)=>i!==value&&grid.rows.some(r=>typeof r[i]==='string'));
 graph={grid,example,numeric,value,label:label>=0?label:grid.cols.findIndex((_,i)=>i!==value)};
 if(value===-1&&graph.label===-1)graph.label=0;
 modal('График результата','<div class="inspect"><div class="graphControls"></div><div id="bars"></div><div class="sampleTitle graphFoot"></div></div>',true);
 plotGraph();
}
function plotGraph(){
 const {grid,example,numeric,value,label}=graph;
 const opt=(i,name,cur)=>`<option value="${i}" ${cur===i?'selected':''}>${esc(name)}</option>`;
 $('.graphControls').innerHTML=`<label>Подписи<select id="groupCol">${opt(-1,'Номер строки',label)}${grid.cols.map((name,i)=>opt(i,name,label)).join('')}</select></label>
 <label>Величина<select id="valueCol">${opt(-1,'Количество строк по подписи',value)}${numeric.map(i=>opt(i,grid.cols[i],value)).join('')}</select></label>`;
 $('#groupCol').onchange=e=>{graph.label=+e.target.value;plotGraph()};
 $('#valueCol').onchange=e=>{graph.value=+e.target.value;plotGraph()};
 const asText=v=>v===null?'NULL':v===''?"''":String(v);
 let values=grid.rows.map((r,i)=>[label<0?i+1:r[label],r[value]]);
 if(value===-1){
    const groups=new Map();
    values.forEach(([x])=>groups.set(x,(groups.get(x)||0)+1));
    values=Array.from(groups);
 }
 const hi=Math.max(0,...values.map(([x,y])=>y||0)),lo=Math.min(0,...values.map(([x,y])=>y||0));
 const factor=100/(hi-lo||1),zero=-lo*factor;
 $('#bars').innerHTML=values.map(([x,y])=>{
   const start=zero+Math.min(0,y||0)*factor;
   return `<div class="barLine"><span title="${esc(asText(x))}">${esc(asText(x))}</span><div><em style="left:${zero}%"></em><i class="${y<0?'negative':''}" style="left:${start}%;width:${Math.abs(y||0)*factor}%"></i></div><b>${y===null?'NULL':esc(y.toLocaleString('ru-RU',{maximumFractionDigits:6}))}</b></div>`;
 }).join('');
 $('.graphFoot').innerHTML=`<small>${grid.clipped?'По первым 400 строкам':value===-1?'Количество строк для каждого значения':'Каждая полоса соответствует одной строке из запроса'}</small>${btn(example?'backExample':'close',icon('table',16)+'К таблице','secondary')}`;
}
function exploreAction(a,v){
 if(a==='demo'){
   work.demo=+v;
   $('#output').innerHTML=lessonPreview();
   return true;
 }
 if(a==='bookmark'){
   if(state.savedLessons.includes(current)){state.savedLessons=state.savedLessons.filter(i=>i!==current);toast('Убрано из избранного')}
   else{state.savedLessons.unshift(current);toast('Сохранено в «Тренажёры → Избранное»')}
   save();$('.bookmarkBtn').outerHTML=bookmarkButton();return true;
 }
 if(a==='insertName'){
   const el=$('#sql');el.focus();
   if(!document.execCommand('insertText',false,v)){el.setRangeText(v,el.selectionStart,el.selectionEnd,'end');el.dispatchEvent(new Event('input'))}
   return true;
 }
 if(a==='runExample'){runExample();return true}
 if(a==='diff'){showDifference();return true}
 if(a==='graph'){graphView(work.result==='sample'?work.expected:work.grid,false);return true}
 if(a==='sampleGraph'){graphView(exampleData.grid,true);return true}
 if(a==='backExample'){exampleView();return true}
 return false;
}


// Small experiments use the first rows of the same shop database. They never touch the draft.
function lessonPreview(){
 if(stage!==0||work.l.bank){
    return `<div class="previewFit"><div class="preExplore">${btn('visual',vizArt(stage)+`<span><b>${vizNames[stage]}</b><small>${vizDesc[stage]}</small></span>${icon('arrow',18,'lav') }`,'preExploreCard',visualTitles[stage],stage)}
    <small>Нажмите ⌘ Enter, чтобы увидеть результат своего запроса.</small></div></div>`;
 }
 const mode=work.demo||0,k=work.l.extra?[1,2,3,4,5,6][work.l.position]:work.l.position;
 const options=arr=>`<div class="demoOptions">${arr.map((t,i)=>btn('demo',t,i===mode?'picked':'','',i)).join('')}</div>`;
 const customers=tables.find(t=>t.name==='customers').sample.rows.slice(0,6);
 const products=tables.find(t=>t.name==='products').sample.rows.slice(0,6);
 let title,switcher,sql,art,tip;
 const tags=(values,colors)=>`<div class="demoTags">${values.map((v,i)=>`<span class="tag${colors[i]}">${esc(v)}</span>`).join('')}</div>`;
 const cards=(labels,rows)=>`<div class="demoGrid" style="--cols:${labels.length}">${labels.map(label=>`<b>${esc(label)}</b>`).join('')}${rows.flat().map(v=>`<span>${esc(v)}</span>`).join('')}</div>`;
 if(k===3){
   title='Что делает DISTINCT';switcher=options(['Все строки','DISTINCT']);
   const cities=customers.map(r=>r[2]).sort(),unique=[...new Set(cities)],result=mode?unique:cities;
   sql='SELECT '+(mode?'DISTINCT ':'')+'city FROM customers WHERE id <= 6 ORDER BY city;';
   art=tags(result,result.map(v=>unique.indexOf(v)));
   tip=mode?'Было 6 строк, осталось 4 города. Повторяющиеся значения объединились.':'Выбраны первые 6 клиентов. Нажмите DISTINCT и проследите за повторами.';
 }else if(k===4){
   title='Порядок цен';switcher=options(['ASC','DESC']);
   const list=products.map(r=>r[3]).sort((a,b)=>mode?b-a:a-b);
   sql='SELECT price FROM products WHERE id <= 6 ORDER BY price '+(mode?'DESC':'ASC')+';';
   art=tags(list.map(v=>v.toLocaleString('ru-RU')),list.map(v=>v===600?1:v===21900?2:0));
   tip=mode?'DESC ставит самые дорогие товары в начало.':'ASC сортирует по возрастанию. Нажмите DESC, чтобы поменять порядок.';
 }else if(k===5){
   title='Страницы каталога';switcher=options(['1','2','3']);
   sql='SELECT id FROM products ORDER BY id LIMIT 2 OFFSET '+mode*2+';';
   art=tags(products.map(r=>'№ '+r[0]),products.map((r,i)=>Math.floor(i/2)===mode?1:'Off'));
   tip='Пропускаем '+mode*2+' '+plural(mode*2,'строку','строки','строк')+' и берём 2 следующие. Меняйте страницу и следите за OFFSET.';
 }else if(k===6){
   title='Что меняет запятая';switcher=options(['Без запятой','С запятой']);
   sql='SELECT name'+(mode?',':'')+' city FROM customers ORDER BY id LIMIT 2;';
   art=cards(mode?['name','city']:['city'],customers.slice(0,2).map(r=>mode?[r[1],r[2]]:[r[1]]));
   tip=mode?'Два поля разделены запятой.':'Слово city стало заголовком столбца name. Добавьте запятую.';
 }else{
   const alias=k===2,rev=k===1;
   title=alias?'Псевдоним столбца':rev?'Порядок полей':'Что покажет SELECT';
   switcher=options(alias?['Без AS','С AS']:rev?['Имя первым','Город первым']:['Имя','Имя и город']);
   const fields=alias?mode?'name AS client':'name':mode?(rev?'city, name':'name, city'):(rev?'name, city':'name');
   sql='SELECT '+fields+' FROM customers ORDER BY id LIMIT 2;';
   art=cards(alias&&mode?['client']:fields.split(', '),customers.slice(0,2).map(r=>alias||(!mode&&!rev)?[r[1]]:rev&&mode?[r[2],r[1]]:[r[1],r[2]]));
   tip=alias?'AS меняет заголовок. Сами значения в строках сохраняются.':rev?'Столбцы идут в том же порядке, что и в списке SELECT.':'Нажмите на вариант справа, чтобы показать ещё один столбец.';
 }
 return `<div class="previewFit"><div class="miniDemo"><div class="demoTop"><strong>${title}</strong>${switcher}</div>
 <div class="demoSql">${paint(sql)}</div>${art}<p>${tip}</p></div></div>`;
}

