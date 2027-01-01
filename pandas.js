'use strict';
function pythonPaint(code){
 let text='',i=0;
 for(const m of code.matchAll(/#[^\n]*|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|\b[A-Za-z_]\w*|\b\d+(?:\.\d+)?\b/g)){
    const word=m[0],cls=word.startsWith('#')?'comment':/^['"]/.test(word)?'string':/^\d/.test(word)?'digit':/^(True|False|None|pd|import|as)$/.test(word)?'sqlkw':code[m.index-1]==='.'?'func':/^(orders|customers|products|order_items|events|assignments)$/.test(word)?'tbl':'';
    text+=esc(code.slice(i,m.index))+(cls?`<span class="${cls}">${esc(word)}</span>`:esc(word));i=m.index+word.length;
 }
 return text+esc(code.slice(i));
}
const pySnippet=s=>`<pre class="snippet">${pythonPaint(s)}</pre>`;
const pyStart="df = products[products['stock'] > 0]\ndf = df.sort_values(['price', 'id'], ascending=[False, True])\ndf.head(2)[['name', 'price']]";
function pyInput(t){
 return btn('pyTable',`<span><b>${esc(t.name)}</b><small>${rowCount(t.sample)}</small>${icon('right',14)}</span><code>${t.sample.cols.map(esc).join(', ')}</code>`,'ioSource','Открыть '+t.name,t.name);
}
function pySource(t){
 modal(t.name+' · '+rowCount(t.sample),`<div class="ioViewer"><div class="ioLegend">${t.fields.map((f,i)=>`<span><code>${esc(f[1])}</code> ${esc(explainFields[t.name]?.[i]||f[2])}</span>`).join('')}</div>${dataGrid({...t.sample,index:t.sample.rows.map((r,i)=>i)})}</div>`,true)
}
function pyRead(schema){
 const {l,lab}=unit;
 $('#studyTabs').innerHTML=(lab?'':btn('pyLesson',icon('book',16)+'Урок','tab '+(!schema?'active':'')))+btn('pyTables',icon('db',16)+'Таблицы','tab '+(schema?'active':''))+(lab?btn('pyHelp','Памятка','textBtn'):btn('mJump','К заданию'+icon('down',13),'textBtn jumpTo'));
 const box=$('#reading');box.scrollTop=0;
 if(schema){
    box.innerHTML=`<h2 class="dbTitle">Таблицы магазина</h2><p class="muted small">Они уже доступны как DataFrame. pandas загружен под именем pd. Для вывода оставьте нужную переменную последней строкой.</p>${tables.map(pyInput).join('')}<div class="sampleTitle"><b>Быстрый старт</b></div>${pySnippet(pyStart)}${btn('pyQuick','Разобрать пример','textBtn')}`;
    return;
 }
 box.innerHTML=mTitle()+`<div class="theory">${fmt(l.theory)}<div class="sampleTitle"><b>Пример</b>${btn('pyExample',icon('flow',16)+'По шагам','textBtn')}</div>${pySnippet(l.example)}<div id="predict">${prediction(l)}</div>${exampleGuide(l)}${checkpoint('py',l.id)}</div>
 <div class="mission"><h3>${icon('target',18,'lav')} Задание</h3>${fmt(l.task)}
 <div class="ioCard"><div class="ioBlock"><h4>${icon('db',16)} Ввод</h4>${l.tables.map(n=>pyInput(schemaOf(n))).join('')}</div>
 <div class="ioBlock"><h4>${icon('table',16)} Вывод</h4><div class="ioFields">${l.expected.cols.map(c=>`<code>${esc(c)}</code>`).join('')}</div>
 <div class="ioRules">Названия и порядок полей обязательны. Индекс не проверяется. ${l.order?'Соблюдайте порядок строк из условия.':'Порядок строк свободный.'}</div>
 ${btn('pyExpected','Образец вывода · '+rowCount(l.expected)+icon('right',14),'textBtn')}</div></div></div>
 <div id="mHints"></div>${lessonFooter()}`;
 mHints();
}
function lessonFooter(){
 return `<div class="lessonPager">${btn('moduleHome',icon('left',14)+'К теме','textBtn')}${btn('mPlay',icon('layers',15)+'На примере','textBtn')}</div>`;
}
function pandasWorkspace(){
 const {id,l,lab}=unit;
 const initial=lab?pyStart:l.starter,code=study.p.drafts[id]??initial;
 $('#view').innerHTML=`<div class="workspace"><section class="study card"><div class="tabs" id="studyTabs"></div><div id="reading" class="studyScroll"></div></section>
 <div class="ide"><section class="editor card"><div class="editorHeader"><strong>${icon('code',17,'lav')} Python</strong>
 ${btn('pyHelp',icon('book',14)+'Памятка','editorViz')}<span class="dialect"><em></em> pandas 2.2</span>${ib('pyReset','reset','Сбросить код')}</div>
 <div class="editspace"><pre id="numbers"></pre><pre id="syntax"></pre><textarea id="sql" wrap="off" maxlength="12000" aria-label="Код pandas" placeholder="Введите код на Python…" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off"></textarea></div>
 <div class="editActions">${lab?'<span class="soft">Новая копия при каждом запуске</span>':btn('mHint',icon('bulb',16,'gold')+'<span>Подсказка</span>','hintBtn')}
 <div>${btn('trace',icon('flow',16)+'По шагам','secondary traceBtn','Разбор кода (⌥⌘ Enter)')}${btn('run',icon('play',14)+'Выполнить',lab?'primary':'secondary','Запустить (⌘ Enter)')}${lab?'':btn('check',icon('check',16)+'Проверить','primary','Проверить (⇧⌘ Enter)')}</div></div></section>
 <div class="divider" title="Потяните, чтобы изменить высоту"></div><section class="result card"><div class="tabs" id="outputTabs"></div><div id="output"></div></section></div></div>`;
 const box=$('#sql');box.value=code;
 const sync=()=>{$('#numbers').textContent=box.value.split('\n').map((_,i)=>i+1).join('\n');$('#syntax').innerHTML=pythonPaint(box.value)+'\n';syncScroll()};
 box.addEventListener('input',()=>{
    unit.version++;study.p.drafts[id]=box.value;
    Object.assign(unit,{feedback:'',diff:null,grid:null,error:null,success:false});sync();save();pyResult()
 });
 box.addEventListener('scroll',syncScroll);
 box.onkeydown=e=>{
   if(e.key==='Tab'&&!e.shiftKey){e.preventDefault();document.execCommand('insertText',false,'    ')}
   if(e.key==='Enter'&&(e.metaKey||e.ctrlKey)){e.preventDefault();pyRun(e.altKey?'trace':e.shiftKey?'check':'run')}
 };
 const drag=$('.divider');
 drag.onpointerdown=e=>drag.setPointerCapture(e.pointerId);
 drag.onpointermove=e=>{
   if(!drag.hasPointerCapture(e.pointerId))return;
   const r=$('.ide').getBoundingClientRect();
   $('.ide').style.setProperty('--first',Math.max(210,Math.min(e.clientY-r.y-6,r.height-194))+'px')
 };
 sync();pyRead(lab);pyResult();if(!phone.matches)box.focus({preventScroll:true});box.setSelectionRange(code.length,code.length);
}
function pyResult(){
 const {tab,l,lab,grid,busy,feedback,error}=unit;
 const g=tab==='sample'?l.expected:grid;
 $('#outputTabs').innerHTML=btn('pyActual',icon('table',15)+'Результат','tab '+(tab==='actual'?'active':''))+
 (lab?'':btn('pyExpected','Образец','tab '+(tab==='sample'?'active':'')))+
 (chartable(g)?btn('pyGraph',icon('chart',16)+'<span>График</span>','tab chartBtn'):'')+
 (g?`<span class="stats">${rowCount(g)}</span>`:'');
 let empty=`<div class="placeholder">${icon('terminal',28)}<strong>Таблицы уже загружены</strong><span>Оставьте результат в последней строке</span>${btn('pyQuick',icon('flow',15)+'Пример по шагам','textBtn')}</div>`;
 if(!lab)empty=`<div class="pyPreview">${btn('mPlay',vizArt([0,1,2,3,4,6,5][l.topic])+`<div><b>${pyModels[l.topic]}</b><small>Попробовать на данных магазина</small></div>${icon('arrow',16,'lav')}`,'preExploreCard')}<small>pandas уже доступен как pd. Выводится последняя строка кода.</small></div>`;
 if(error&&tab==='actual')empty=`<div class="err">${icon('alert',18)}<div>${esc(error)}</div></div>`;
 $('#output').innerHTML=busy?'<div class="blank">Вычисляем в локальном Python…</div>':mBanner()+(g?dataGrid(g):empty);
}
async function pyRun(mode,example=null){
 const active=unit;
 if(!active||active.busy||!$('#sql'))return;
 const {version,id,lab,l}=active,code=example??$('#sql').value,trace=mode==='trace',check=!lab&&mode==='check';
 if(!code.trim())return trace?pyRun(mode,l?.example||pyStart):toast('Введите код в редакторе.');
 active.busy=true;$('.ide').classList.add('busy');pyResult();
 try{
   const out=await call('pandas',{id,code,check,trace});
   if(unit!==active||page!=='unit'||active.version!==version)return;
   if(trace){if(!$('#dialog').open)beginReplay(code,out.steps,[],!!example,'pandas');return}
   Object.assign(active,{grid:out.grid,feedback:'',diff:null,tab:'actual',error:null,success:false});
   if(check){
     if(!out.ok)active.diff=gridDiff(out.grid,l.expected,{names:true,exactNames:true,order:l.order});
     const note=l.topic===6?'Выручка по позициям совпала с суммой оплат. Повтор суммы заказа для каждой позиции завысил бы итог.':'Проверено на двух наборах.';
     let reason=out.feedback;
     if(id===10&&!out.ok&&code.indexOf('.head(')>=0&&code.indexOf('.sort_values(')>code.indexOf('.head('))reason='Проверьте шаг head. Если взять начало таблицы до сортировки, дорогие товары могут исчезнуть до сравнения цен.';
     mCredit(out.ok,out.ok?note:reason);
   }
 }catch(e){
   if(unit!==active||page!=='unit'||active.version!==version)return;
   Object.assign(active,{grid:null,tab:'actual',error:e.message,feedback:'',diff:null,success:false});
   if(check){active.error=null;mCredit(false,e.message)}
 }finally{
   if(unit===active&&page==='unit'){active.busy=false;$('.ide').classList.remove('busy');pyResult()}
 }
}
function pyAction(a,v){
 if(a==='pyPredict'){unit.prediction=v;$('#predict').innerHTML=prediction(unit.l);return}
 if(a==='pyViewDemo'){modal('Результат примера',dataGrid(unit.l.sample),true);return}
 if(a==='pyTable'){pySource(schemaOf(v));return}
 if(a==='pyModel'){pyModel(study.p.topic,v);return}
 if(page!=='unit')return;
 switch(a){
 case 'run':case 'check':case 'trace':return pyRun(a);
 case 'pyExample':return pyRun('trace',unit.l.example);
 case 'pyQuick':return pyRun('trace',pyStart);
 case 'pyLesson':return pyRead(false);
 case 'pyTables':return pyRead(true);
 case 'pyExpected':case 'pyActual':unit.tab=a==='pyActual'?'actual':'sample';return pyResult();
 case 'pyReset':return modal('Восстановить начало?',`<p>Текущий черновик заменится начальным кодом.</p><div class="actions">${btn('close','Отмена','secondary')}${btn('pyRestore','Восстановить','primary')}</div>`);
 case 'pyRestore':closeModal();return replaceCode(unit.lab?pyStart:unit.l.starter);
 case 'pyGraph':return graphView(unit.tab==='sample'?unit.l.expected:unit.grid,false);
 case 'mDiff':return showDifference({diff:unit.diff,grid:unit.grid,expected:unit.l.expected});
 case 'pyHelp':return modal('Памятка по pandas',`<div class="explain"><p>В учебном Python доступны присваивания, срезы, маски, арифметика и методы pandas. Выводится последняя строка. Циклы, собственные функции, query, eval, файлы, сеть и сторонние импорты недоступны.</p>
 ${[
 ['Столбцы и строки',"products[['name', 'price']].head(3)",'Внутренний список задаёт два поля. Метод head оставит первые три товара.'],
 ['Отбор по условию',"m = products['price'] > 900\nproducts.loc[m, ['name']]",'В m по одному True или False на каждый товар. Перед запятой выбираем строки, после неё — поля.'],
 ['Сортировка',"products.sort_values(['stock', 'id'], ascending=[False, True]).head(3)",'Первым идёт самый большой запас. При равенстве раньше окажется меньший номер.'],
 ['Пропуски',"customers[['name', 'email']].fillna({'email': 'нет адреса'})",'Сохраняем покупателей и заменяем только пропущенные адреса. Пустая строка останется строкой.'],
 ['Группировка',"orders.groupby('status', as_index=False).agg(total=('amount','sum'))",'Одна строка результата соответствует одному статусу. Поле total содержит сумму его чеков.'],
 ['Соединение',"orders.merge(customers, left_on='customer_id', right_on='id', how='left')",'У каждого заказа ищем покупателя. Заказ без совпадения останется, поля покупателя будут пустыми.'],
 ['Даты',"d = pd.to_datetime(orders['ordered_at'])\nd.dt.strftime('%Y-%m')",'Из 3 января 2025 года получится ключ 2025-01. Для номера месяца как числа используйте d.dt.month.'],
 ['Скользящее среднее',"x = orders.sort_values(['ordered_at', 'id'])\nx['amount'].rolling(3, min_periods=1).mean()",'В начале доступен только один чек. С третьей строки усредняются текущий чек и два предыдущих.']
 ].map(([name,s,why])=>'<h3>'+name+'</h3>'+pySnippet(s)+'<p>'+esc(why)+'</p>').join('')}</div>`);
 }
}
const pyModels=['Сравнить с SQL','Порог цены','Уникальные значения','Внутри группы','Как работает merge','Размер окна','Проверка выручки'];
function records(name){const g=schemaOf(name).sample;return g.rows.map(r=>Object.fromEntries(g.cols.map((c,i)=>[c,r[i]])))}
function pyModel(i,mode='0'){
 const source=records('products'),c=records('customers'),orders=records('orders'),other=records('order_items');
 const cats=[...new Set(source.map(r=>r.category))],k=+mode;
 let code,sql,choices,grid,tip;
 const make=(fields,rows)=>abGrid(fields,rows.map(r=>fields.map(f=>r[f])));
 if(i===0){
   const f=[['name','price'],['price','name'],['id','stock']][k];
   choices=['Имя и цена','Цена и имя','ID и остаток'];grid=make(f,source.slice(0,5));code="products[['"+f.join("','")+"']].head(5)";sql='SELECT '+f.join(', ')+' FROM products LIMIT 5;';
   tip='Поменяйте порядок полей. Индекс pandas остаётся слева.';
 }else if(i===1){
   const x=[1000,4000,5000,10000][k];choices=['1 000','4 000','5 000','10 000'];
   grid=abGrid(['name','price','Маска','В результате'],source.map(r=>[r.name,r.price,r.price>=x?'True':'False',r.price>=x?'да':'—']));
   code="products[products['price'] >= "+x+"]";sql='SELECT * FROM products WHERE price >= '+x;
   tip='Маска оставляет '+source.filter(r=>r.price>=x).length+' из 12 товаров.';
 }else if(i===2){
   const f=[['city'],['city','name'],['email']][k];choices=['Город','Город + имя','Почта'];
   const keys=new Set();
   grid=make(f,c.filter(r=>{const key=JSON.stringify(f.map(x=>r[x]));if(keys.has(key))return false;keys.add(key);return true}));
   code="customers[['"+f.join("','")+"']].drop_duplicates()";sql='SELECT DISTINCT '+f.join(', ')+' FROM customers';
   tip='Было 12 строк, осталось '+grid.rows.length+'. При удалении повторов пропуски почты образуют одну группу.';
 }else if(i===3){
   choices=cats;const items=source.filter(r=>r.category===cats[k]);grid=make(['name','category','stock'],items);
   code="products.groupby('category')['stock'].sum()";sql='SELECT category, SUM(stock) FROM products GROUP BY category';
   tip='В группе «'+cats[k]+'» '+items.length+' поз. Сумма остатков — '+items.reduce((s,v)=>s+v.stock,0)+' шт. Нажмите на другую группу.';
 }else if(i===4){
   choices=['inner','left'];const j=choices[k];const rows=c.flatMap(r=>{const match=orders.filter(o=>o.customer_id===r.id);return match.length?match.map(o=>[r.id,r.name,o.id]):k?[[r.id,r.name,null]]:[]});
   grid=abGrid(['id_x','name','id_y'],rows);code="customers.merge(orders, left_on='id', right_on='customer_id', how='"+j+"')[['id_x','name','id_y']]";sql='SELECT c.id, c.name, o.id FROM customers c '+j.toUpperCase()+' JOIN orders o ON c.id=o.customer_id';
   tip='Из '+c.length+' покупателей после соединения получили '+rowCount(grid)+'. '+(k?'В конце остались клиенты без заказов.':'Клиенты без заказов исчезли.');
 }else if(i===5){
   choices=['2 строки','3 строки','5 строк'];const n=[2,3,5][k],a=orders.slice(0,10);
   grid=abGrid(['id','amount','Значения окна','Среднее'],a.map((r,j)=>{const data=a.slice(Math.max(0,j-n+1),j+1).map(o=>o.amount);return [r.id,r.amount,data.join(' + '),roundAB(data.reduce((s,v)=>s+v,0)/data.length)]}));
   code="orders.sort_values('id')['amount'].rolling("+n+", min_periods=1).mean().round(2).head(10)";sql='SELECT id, amount, ROUND(AVG(amount) OVER (ORDER BY id ROWS BETWEEN '+(n-1)+' PRECEDING AND CURRENT ROW), 2) AS avg_amount FROM orders ORDER BY id LIMIT 10';
   tip='Первые 10 заказов. На каждой строке видно, из каких сумм сложилось среднее.';
 }else{
   choices=['По заказам','По позициям','Ошибка двойного счёта'];
   const paid=orders.filter(o=>o.status==='paid');
   grid=abGrid(['order_id','Позиций','Выручка'],paid.map(o=>{const items=other.filter(v=>v.order_id===o.id);return [o.id,items.length,k===2?o.amount*items.length:k?items.reduce((s,v)=>s+v.unit_price*v.quantity,0):o.amount]}));
   code="paid = orders[orders['status'] == 'paid']\n"+(k?"lines = order_items.merge(paid, left_on='order_id', right_on='id')\n":"")+
     ["paid['amount'].sum()","(lines['quantity'] * lines['unit_price']).sum()","lines['amount'].sum()"][k];
   tip='Итого '+grid.rows.reduce((s,r)=>s+r[2],0).toLocaleString('ru-RU')+' ₽. '+(k===2?'Сумма заказа повторяется для каждой его позиции.':'Сравните два корректных способа подсчёта.');
 }
 modal(pyModels[i],`<div class="modelBody"><div class="ioSwitch">${choices.map((t,j)=>btn('pyModel',esc(t),j===k?'selected':'','',j)).join('')}</div>
 <div class="codePair"><div><small>pandas</small>${pySnippet(code)}</div>${sql?'<div><small>SQL</small>'+snippet(sql)+'</div>':''}</div>
 <p>${esc(tip)}</p>${dataGrid({...grid,index:i===0?grid.rows.map((_,j)=>j):undefined})}</div>`,true);
}


function prediction(l){
 const n=l.sample.rows.length,m=l.sample.cols.length,correct=n+' × '+m;
 const choices=[correct,(n>1?n-1:n+1)+' × '+m,n+' × '+(m+1)];
 const shift=(l.id*5+1)%3;
 const ordered=[...choices.slice(shift),...choices.slice(0,shift)];
 const picked=unit.prediction;
 return `<div class="forecast"><div>Какой размер у таблицы вывода примера?</div><small>Строки × столбцы, без индекса. Число показываем как 1 × 1, Series — одним столбцом.</small>
 <div class="ioSwitch">${ordered.map(v=>btn('pyPredict',v,v===picked?(v===correct?'hit':'miss'):'','',v)).join('')}</div>
 ${picked?`<small>${picked===correct?'Верно. '+rowCount(l.sample)+' · '+colCount(l.sample)+'.':picked.split(' × ')[0]===String(n)?'Число строк верное. Проверьте заголовки. Индекс слева не входит в число столбцов.':'Проверьте число строк после последней операции. В «Разборе примера» есть пояснение.'}</small>
 ${btn('pyViewDemo','Сверить с таблицей '+icon('arrow',13),'textBtn')}`:''}</div>`;
}
