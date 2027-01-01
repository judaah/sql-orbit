'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const fmt=s=>esc(s).replace(/`([^`]+)`/g,'<code>$1</code>').split('\n\n').map(p=>'<p>'+p+'</p>').join('');
const pad=n=>String(n).padStart(2,'0');
const plural=(n,a,b,c)=>n%100>=11&&n%100<=14?c:n%10===1?a:n%10>=2&&n%10<=4?b:c;
const views={home:['cap','Обучение'],train:['orbitGame','Тренажёры'],lab:['terminal','Песочница'],guide:['guide','Справочник'],awards:['trophy','Достижения']};
const names={products:'Товары',customers:'Покупатели',orders:'Заказы',order_items:'Позиции заказов'};
const initial=()=>({completed:{},drafts:{},seenHints:{},history:[],stage:0,last:-1,font:15,days:[],compact:false,tracks:{},quizWins:{},puzzleWins:{},review:[],daily:null,savedLessons:[],mistakes:[],charts:false});
const call=async(action,options={})=>orbitRequest({action,...options});
let state=initial(), stages=[],lessons=[],tables=[],engine='',page='home',current=-1,stage=0,compact=false,epoch=0;
let toastID,guideFilter=-1,lastFocus=null;
const done=id=>!!state.completed[id];
let quizBank=[],puzzleBank=[];
const stageList=i=>[...stages[i].lessons,...stages[i].extra];
const count=i=>stageList(i).filter(l=>done(l.id)).length;
const group=(i,extra)=>extra?stages[i].extra:stages[i].lessons;
const solvedGroup=(i,extra)=>group(i,extra).filter(x=>done(x.id)).length;
const onPractice=i=>state.tracks[i]===true;
const bonusXP=()=>Object.keys(state.quizWins).length*5+Object.keys(state.puzzleWins).length*10;
const coreDone=()=>lessons.filter(l=>!l.extra&&done(l.id)).length;
const threshold=i=>(i===stages.length-1?6:5);
const earned=i=>count(i)*stages[i].xp;
const unlocked=i=>i===0||count(i-1)>=threshold(i-1);
const totalXP=()=>stages.reduce((s,_,i)=>s+earned(i),0)+bonusXP();
const completed=()=>lessons.filter(l=>done(l.id)).length;
const dateKey=(d=new Date())=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
function streak(){
 const d=new Date();let n=0;
 if(!state.days.includes(dateKey(d)))d.setDate(d.getDate()-1);
 while(state.days.includes(dateKey(d))){n++;d.setDate(d.getDate()-1)}
 return n;
}
function save(){
 call('save',{state:JSON.stringify(state)}).catch(()=>toast('Не удалось сохранить изменения. Проверьте свободное место.'));
}
function toast(text){
 const t=$('#toast');t.textContent=text;t.classList.add('visible');
 clearTimeout(toastID);toastID=setTimeout(()=>t.classList.remove('visible'),2900);
}
function btn(a,body,cls='',title='',value=''){
 return `<button type="button" class="${cls}" data-a="${a}" data-v="${esc(value)}" ${title?'title="'+esc(title)+'" aria-label="'+esc(title)+'"':''}>${body}</button>`;
}
const ib=(a,i,title,value='')=>btn(a,icon(i,19),'iconBtn',title,value);
function xp(n,sign=true){return `<span class="xp">${icon('bolt',15)}${sign?'+':''}${n} XP</span>`}
function nextLesson(i){
 const list=group(i,onPractice(i)), resume=list.find(l=>l.id===state.last&&!done(l.id));
 return (resume||list.find(l=>!done(l.id))||list[0]).id;
}
function renderNav(){
 if(inAcademy())return academyNav();
 const active=page==='lesson'?'home':page;
 const small=(page==='lesson'||page==='lab')?compact:state.compact;
 $('#shell').classList.toggle('collapsed',small);
 const pct=Math.floor(100*coreDone()/54);
 $('#side').innerHTML=`<div class="brand">${logo}<span>SQL <b>Orbit</b></span></div>
 <nav>${Object.entries(views).map(([v,[i,title]])=>btn(v,icon(i,20)+title,'navitem '+(v===active?'active':''))).join('')}</nav>
 <div class="sideRule"></div><div class="label sideTitle">Этапы курса</div>
 <div class="stages">${stages.map((s,i)=>btn('stage',`<span class="counter">${i+1}</span><span>${s.title}</span>${!unlocked(i)?icon('lock',15):count(i)>=threshold(i)?icon('check',16,'green'):''}`,'stage '+(active==='home'&&i===stage?'chosen ':'')+(!unlocked(i)?'locked':'')+(count(i)===stageList(i).length?' allDone':''),'',i)).join('')}</div>
 <div class="overall"><div><strong>Основной курс</strong><span>${pct}%</span></div><div class="track"><div style="width:${pct}%"></div></div><small>${coreDone()} / 54 · Практикум ${completed()-coreDone()} / ${lessons.length-54}</small></div>`;
 let title=page==='lesson'?`${btn('home',icon('back',17)+stages[stage].title,'crumb')}${icon('right',14)}<span>${lessons[current].extra?'Практикум':'Урок'} ${lessons[current].position+1} из ${group(stage,onPractice(stage)).length}</span>`:`<h1>${page==='home'?'Мой курс':views[page][1]}</h1>`;
 if(page==='lab')title=btn('home',icon('back',17)+'К урокам','crumb')+icon('right',14)+title;
 const d=streak();
 $('#bar').innerHTML=`<div class="titlebar">${ib('sidebar','panel',small?'Показать боковую панель (⌘B)':'Скрыть боковую панель (⌘B)')}<div class="vline"></div>${title}</div>
 ${page==='home'?moduleTabs('sql'):''}
 <div class="tools">${btn('awards',icon('flame',19,'orange')+d+' '+plural(d,'день','дня','дней'),'stat','Серия дней с решёнными заданиями')}
 ${btn('awards',xp(totalXP(),false),'stat','Ваши баллы и достижения')}<div class="vline"></div>${ib('settings','gear','Настройки (⌘,)')}</div>`;
 if(!small){const el=$('.stage.chosen');if(el)el.scrollIntoView({block:'nearest'})}
}
function switchPage(v,idx=stage){
 if($('#dialog').open) closeModal();
 epoch++;page=v;stage=idx;state.stage=idx;
 current=-1;compact=true;
 if(v==='home')state.lastCourse='sql';
 renderNav();save();
 const view=$('#view');
 view.className=v;view.scrollTop=0;view.innerHTML='';
 if(v==='home') home();
 if(v==='train') training();
 if(v==='guide') guide();
 if(v==='awards') achievements();
 if(v==='lab') workspace(true);
}
function setStage(i){
 if(unlocked(i))return switchPage('home',i);
 const prior=stages[i-1];
 const at=stages.findIndex((_,j)=>!unlocked(j));
 modal('Этап '+(i+1)+' · '+stages[i].title,`<div class="notice">${icon('lock',19)}<span>Для доступа наберите ${threshold(i-1)*prior.xp} XP на этапе «${prior.title}». Сейчас у вас ${earned(i-1)} XP на этом этапе.</span></div>
 <p>${stages[i].desc}</p><div class="previewList">${stages[i].lessons.map((l,j)=>`<div><span>${pad(j+1)}</span>${l.title}</div>`).join('')}</div>
 <div class="actions">${btn('stage','К открытым урокам '+icon('arrow'),'primary','',at-1)}</div>`);
}
function goalCard(){
 const s=stages[stage],last=stage===stages.length-1, n=count(stage),target=threshold(stage),met=n>=target,goal=s.xp*target,left=goal-earned(stage);
 const next=last?'':stages[stage+1].title;
 const arc=Array.from({length:target},(_,i)=>{
 const length=100/target;
 return `<circle cx="78" cy="78" r="67" pathLength="100" stroke="${n>i?'url(#gauge)':'#333544'}" stroke-linecap="round" stroke-width="9" stroke-dasharray="${length-2.85} ${100-length+2.85}" transform="rotate(${-90+5.13+i*360/target} 78 78)"/>`;
 }).join('');
 return `<section class="goal card"><div class="goalHeader">${icon('target',20,'lav')}<h3>Цель этапа</h3>${ib('help','help','Как получить баллы')}</div>
 <div class="meter"><svg viewBox="0 0 156 156" fill="none"><defs><linearGradient id="gauge"><stop stop-color="#795bff"/><stop offset="1" stop-color="#be96ff"/></linearGradient></defs>${arc}</svg>
 <div>${icon(met?'check':'bolt',23,met?'green':'gold')}<b>${earned(stage)}<small> XP</small></b><span>цель ${goal} XP</span></div></div>
 <p>${met?(last?'Финальный этап пройден!':'Новый этап открыт!'):(last?'Решите 6 задач финала, чтобы завершить курс.':`Ещё <b>${left} XP</b> до открытия следующего этапа`)}</p>
 ${last?btn('awards',icon('trophy',18)+'Мои достижения','secondary full'):btn('stage',`<span class="nextIcon">${icon(met?'unlock':'lock',18)}</span><span><small>Этап ${stage+2}</small><strong>${next}</strong></span>${icon('right',16)}`,'goalNext '+(met?'met':''),'',stage+1)}
 </section>`;
}
function bankHeading(list,k,isDone){
 if(!list[k].bank||list[k-1]?.bank)return '';
 const extra=list.filter(l=>l.bank);
 return `<div class="bankHeading"><span>${icon('layers',16)} Дополнительная практика</span><small>${extra.filter(l=>isDone(l.id)).length} / ${extra.length}</small></div>`;
}
function home(){
 const s=stages[stage],extra=onPractice(stage),list=group(stage,extra),n=solvedGroup(stage,extra),id=nextLesson(stage),started=n>0||list.some(l=>state.drafts[l.id]!=null||state.last===l.id),complete=n===list.length;
 const advance=complete&&stage<stages.length-1;
 const action=advance?'Следующий этап':complete?'Повторить':started?'Продолжить':extra?'К практике':stage===0?'Начать обучение':'Начать этап';
 $('#view').innerHTML=`<div class="container">
 <section class="hero"><div class="spaceArt" style="background-image:url('${['orbit','filter','filter','analysis','links','links','analysis','links','analysis'][stage]}.png')"></div><div class="heroText">
 <div class="phase">${icon('flag',14)} Этап ${stage+1} из ${stages.length}</div>
 <h2>${s.title}</h2><p>${s.desc}</p>
 <div class="heroActions">${btn(advance?'stage':'lesson',action+icon('arrow',18),'primary heroBtn','',advance?stage+1:id)}
 ${btn('visual',icon('layers',17)+'На схеме','secondary heroViz','Интерактивная схема этапа',stage)}</div>
 </div></section>
 <div class="homegrid"><section class="lessonBlock"><div class="learnTabs">${[false,true].map((t)=>btn('track',(t?'Практикум':'Уроки')+`<span>${solvedGroup(stage,t)}/${group(stage,t).length}</span>`,'trackTab '+(extra===t?'selected':''),'',Number(t))).join('')}
 ${btn('blitz',icon('bolt',15,'gold')+'Блиц <span>'+quizScore(stage)+'/5</span>','blitzLink','Пройти блиц этапа',stage)}</div>
 <div class="lessonList">${list.map((l,k)=>{
 const current=id===l.id&&!complete,checked=done(l.id);
 return bankHeading(list,k,done)+btn('lesson',`<span class="node">${checked?icon('check',18):current?icon('play',15):k+1}</span><span class="rowText"><strong>${esc(l.title)}</strong><small>${l.debug?'Отладка · ':''}${esc(l.topic)}</small></span>${checked?'<span class="finished">Пройдено</span>':xp(s.xp)}${icon('right',18)}`,'lessonRow '+(current?'focus':checked?'passed':''),'',l.id)
 }).join('')}</div></section>${goalCard()}</div></div>`;
}
function achievements(){
 const wins=stages.filter((s,i)=>count(i)>=threshold(i)).length,hits=completed(),xpTotal=totalXP();
 const trophies=[
 ['rocket','Первый запуск','Решите первое задание',hits,1],
 ['star','Чистая работа','Завершите все 6 уроков одного этапа',stages.some((s,i)=>solvedGroup(i,false)===6)?1:0,1],
 ['flame','В ритме','Занимайтесь 3 дня подряд',bestStreak(),3],
 ['bolt','Знаток SQL','Наберите 500 XP',xpTotal,500],
 ['db','Связи найдены','Пройдите этап по соединениям таблиц',count(4),5],
 ['code','Мастер окон','Завершите этап по оконным функциям',count(6),5],
 ['medal','Аналитик','Пройдите все 9 этапов',wins,9],
 ['trophy','SQL PRO','Решите все задачи основного курса',coreDone(),54],
 ['layers','Практик','Решите 54 задачи практикума',hits-coreDone(),54],
 ['steps','Исследователь','Решите всю дополнительную практику SQL',lessons.filter(l=>l.bank&&done(l.id)).length,lessons.filter(l=>l.bank).length],
 ['orbitGame','Вся мозаика','Соберите все SQL-пазлы',Object.keys(state.puzzleWins).length,puzzleBank.length],
 ['bulb','Точный прогноз','Ответьте на все вопросы блица',Object.keys(state.quizWins).length,quizBank.length],
 ['edit','Отладчик','Исправьте ошибки в 9 запросах',lessons.filter(l=>l.debug&&done(l.id)).length,9]];
 $('#view').innerHTML=`<div class="container awardsPage">
 <div class="metrics">${[[icon('bolt',22,'gold'),'Баллов',xpTotal+' XP'],[icon('cap',23,'lav'),'Задач SQL',hits+' / '+lessons.length],[icon('flag',21,'green'),'Этапов',wins+' / 9'],[icon('flame',21,'orange'),'Лучшая серия',bestStreak()+' '+plural(bestStreak(),'день','дня','дней')]].map(([i,n,v])=>`<div class="card"><span>${i}${n}</span><b>${v}</b></div>`).join('')}</div>
 <div class="sectionHead"><h2>Коллекция наград</h2><span>${trophies.filter(t=>t[3]>=t[4]).length} из ${trophies.length}</span></div>
 <div class="badges">${trophies.map(([i,t,desc,n,max])=>`<div class="badge card ${n>=max?'won':''}"><div class="medal">${icon(i,30)}</div><div><h3>${t}</h3><p>${desc}</p><div class="track"><div style="width:${Math.min(n/max,1)*100}%"></div></div></div>${n>=max?icon('check',20,'green'):icon('lock',17)}</div>`).join('')}</div>
 <div class="actions">${btn('home','К урокам '+icon('arrow'),'primary')}</div></div>`;
}
function bestStreak(){
 let at=0,best=0,prev=-10;
 for(const d of [...state.days].sort()){const n=Date.parse(d)/86400000;at=n-prev===1?at+1:1;best=Math.max(best,at);prev=n}
 return best;
}
function guide(){
 $('#view').innerHTML=`<div class="container">
 <div class="guideTop"><label class="search">${icon('search',20)}<input type="search" id="search" placeholder="Поиск по командам и темам" autocomplete="off"></label>
 <select id="guideFilter" aria-label="Фильтр по темам"><option value="-1">Все темы</option>${stages.map((s,i)=>`<option value="${i}" ${guideFilter===i?'selected':''}>${s.title}</option>`).join('')}</select></div>
 <div id="articles"></div></div>`;
 $('#search').addEventListener('input',articles);
 $('#guideFilter').addEventListener('change',ev=>{guideFilter=+ev.target.value;articles()});
 articles();
}
function articles(){
 const q=$('#search').value.toLowerCase().trim();
 const list=lessons.filter(l=>(guideFilter<0||l.stage===guideFilter)&&[l.title,l.topic,l.example,l.theory,l.walkthrough,stages[l.stage].title].join(' ').toLowerCase().includes(q));
 $('#articles').innerHTML=list.map(l=>`<details class="article card"><summary>${icon('code',18,'lav')}<strong>${esc(l.topic)}</strong><small>${l.title}</small>${icon('down',16)}</summary><div class="articleBody">${fmt(l.theory)}${snippet(l.example)}${exampleGuide(l)}<div class="actions">${unlocked(l.stage)?btn('lesson','К заданию '+icon('arrow',16),'secondary','',l.id):''}${btn('try',icon('terminal',16)+'Открыть в песочнице','primary','',l.id)}</div></div></details>`).join('')||'<div class="blank">Ничего не найдено. Попробуйте другое слово или выберите «Все темы».</div>';
}

function modal(title,content,wide=false){
 const el=$('#dialog');
 if(!el.open)lastFocus=document.activeElement;
 el.className=wide?'wide':'';
 el.innerHTML=`<div class="modalHead"><h2>${esc(title)}</h2>${ib('close','close','Закрыть')}</div><div class="modalBody">${content}</div>`;
 if(!el.open)el.showModal();
}
function closeModal(){ $('#dialog').close();if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true}); }
function help(){
 modal('Как заниматься',`<div class="explain"><h3>Три курса</h3><p>Переключайте SQL, pandas и A/B-тесты вверху страницы обучения. Баллы считаются отдельно. В новых модулях для перехода нужно решить 4 задания темы.</p><h3>Уроки и задания SQL</h3><p>Прочитайте объяснение и изучите пример. На телефоне нажмите «К заданию». Соберите запрос кнопками под редактором или введите его с клавиатуры. Проведите по ряду кнопок вбок, чтобы увидеть другие команды и поля. Нажмите «Проверить». Результат появится под кодом, а кнопка внизу поможет исправить ответ или перейти дальше. В разделе «Таблицы» есть структура и данные магазина. Результат можно сравнить с образцом.</p>
 <h3>Проверьте себя</h3><p>Под примером SQL или pandas откройте короткий вопрос. Выберите ответ, прочитайте разбор и попробуйте снова. Самопроверка не влияет на баллы.</p><h3>Ввод и вывод</h3><p>Нажмите «К заданию». Откройте «Таблицы», чтобы посмотреть исходные данные. Нажмите «Образец», чтобы сверить столбцы и порядок строк. Вводить строки магазина вручную не нужно.</p>
 <h3>По шагам</h3><p>Запишите SQL в редакторе и нажмите «По шагам». Нажимайте стрелки для перехода между шагами. Кнопка воспроизведения запускает автоматический показ. Нажмите «Сравнить», чтобы увидеть предыдущую и текущую таблицу рядом. Разбор показывает логику запроса. SQLite может выполнять операции в другом порядке.</p>
 <h3>Проверка</h3><p>Кнопка «Запуск» на телефоне и «Выполнить» на компьютере показывают результат. «Проверить» сверяет решение SQL на трёх наборах данных, а решение pandas на двух. Синтаксис решения может отличаться. Подсказки бесплатны.</p>
 <h3>Баллы и этапы</h3><p>Каждый урок приносит XP один раз. Чтобы перейти дальше, решите любые 5 из 16 задач на SQL текущего этапа. Можно сочетать уроки и практикум. В финале нужно решить 6 задач. Блиц и пазлы дают дополнительные XP только в общий счёт.</p>
 <h3>Тренажёры</h3><p>В «Блице дня» попробуйте предсказать результат пяти запросов. Коснитесь подходящего ответа. В пазлах соберите запрос из фрагментов. Чтобы повторить трудные задания, откройте «Мои ошибки».</p>
 <h3>Интерактивные схемы</h3><p>Нажмите «На схеме» на странице этапа или «Схема» в уроке. Измените условия и проследите, как меняются запрос и результат.</p>
 <h3>Песочница</h3><p>Пробуйте любые запросы к учебному магазину. Каждый запуск получает новую копию базы, поэтому изменения можно безопасно повторять.</p></div>`);
}
function settings(){
 modal('Настройки',`<div class="setting"><span>Шрифт редактора</span><div>${ib('smaller','minus','Уменьшить')}<b id="fontSize">${state.font} пт</b>${ib('bigger','plus','Увеличить')}</div></div>
 <div class="keyList">${[['Выполнить запрос','⌘ ↵'],['По шагам','⌥ ⌘ ↵'],['Проверить решение','⇧ ⌘ ↵'],['Боковая панель','⌘ B'],['Курс, песочница, справочник, награды','⌘ 1–4'],['Тренажёры','⌘ 5'],['pandas и A/B-тесты','⌘ 6–7']].map(([n,k])=>`<div>${n}<kbd>${k}</kbd></div>`).join('')}</div>
 <p class="muted">Прогресс сохраняется на этом устройстве. Для переноса используйте файл SQL Orbit.</p>
 <div class="actions spaced"><button class="secondary" id="exportFile">Сохранить файл</button><button class="secondary" id="importFile">Загрузить файл</button><input type="file" id="progressFile" hidden accept=".json,application/json"></div>
 <p class="muted">SQL Orbit 3.4 · ${btn('about','О приложении','textBtn')}</p>
 <div class="orbitSettings"><button id="orbitCheck" class="secondary">Проверить обновления</button><span role="status" id="orbitStatus"></span></div>
 <p class="muted" id="offlineStatus">${window.orbitOffline?'Курсы доступны без интернета':'Загрузка для работы без сети…'}</p><div class="actions spaced">${btn('resetProgress','Сбросить прогресс','textBtn danger')}${btn('help','Как заниматься','secondary')}</div>`)
 renderUpdate();
}
function fontChange(v){
 state.font=Math.min(22,Math.max(12,v));document.documentElement.style.setProperty('--fontsize',state.font+'px');
 if($('#fontSize'))$('#fontSize').textContent=state.font+' пт';save()
}
function handler(a,v){
 if(a==='pandas'||a==='ab')return academy(a);
 if(inAcademy()&&academyAction(a,v))return;
 const num=Number(v);
 if(['lab','awards','guide','home','train'].includes(a))return switchPage(a);
 switch(a){
 case 'lesson': return openLesson(num);
 case 'track':state.tracks[stage]=!!num;save();return home();
 case 'visual':return showVisual(num);
 case 'train':return training();
 case 'stage': return setStage(num);
 case 'close': return closeModal();
 case 'settings':return settings();
 case 'help':return help();
 case 'about':return modal('SQL Orbit',`<p>Интерактивный курс аналитики для телефона · 3.4</p><p>144 задачи SQL, 60 упражнений pandas, 54 задания A/B и два проекта. 45 вопросов блица и 18 пазлов. Открывайте интерактивные схемы в разделе «Тренажёры». Учебная база магазина работает локально на SQLite ${esc(engine)}.</p>`);
 case 'resetProgress':return modal('Сбросить прогресс?',`<p>Будут удалены баллы, решения, черновики и история для SQL, pandas и A/B-тестов на этом устройстве. Отменить удаление нельзя.</p><div class="actions">${btn('close','Отмена','secondary')}${btn('confirmReset','Сбросить всё','primary redButton')}</div>`);
 case 'confirmReset':state=initial();fontChange(15);switchPage('home',0);return;
 case 'sidebar':if(page==='lesson'||page==='lab')compact=!compact;else{state.compact=!state.compact;save()}return renderNav();
 case 'bigger':return fontChange(state.font+1);
 case 'smaller':return fontChange(state.font-1);
 case 'original':return fontChange(15);
 case 'try':return insertExample(num);
 default: if(traceAction(a,v))return; if(trainAction(a,v))return; if(exploreAction(a,v))return;return editorAction(a,v);
 }
}
window.orbitAction=(a)=>{if(!$('#dialog').open||['bigger','smaller','original'].includes(a))handler(a,'')};
document.addEventListener('click',ev=>{
 const el=ev.target.closest('[data-a]');
 if(el&&!el.disabled)handler(el.dataset.a,el.dataset.v);
 else if(ev.target===$('#dialog')){
   const r=ev.target.getBoundingClientRect();if(ev.clientX<r.x||ev.clientX>r.right||ev.clientY<r.y||ev.clientY>r.bottom)closeModal();
 }
});
window.addEventListener('DOMContentLoaded',async()=>{
 try {
   const boot=await call('boot');
   pandasTasks=boot.pandas;experimentTables=boot.experiment;
   for(const l of pandasTasks)l.bank=!!l.checkpoint;
   for(const l of abTasks)l.bank=!!l.example;
   stages=boot.course;tables=boot.tables;engine=boot.engine;
   stages.forEach((s,i)=>s.lessons.forEach(l=>{l.stage=i;l.id=lessons.length;lessons.push(l)}));
   stages.forEach((s,i)=>{
     s.extra=boot.practice[i];
     s.extra.forEach(l=>{l.stage=i;l.extra=true;l.id=lessons.length;lessons.push(l)});
     for(const q of boot.quiz[i])quizBank.push({...q,stage:i,id:quizBank.length});
     for(const p of boot.puzzles[i])puzzleBank.push({...p,stage:i,id:puzzleBank.length});
   });
   // Keep all existing IDs stable. The two engines use the same append-only order.
   stages.forEach((s,i)=>{
     for(const l of boot.sqlbank[i]){
       Object.assign(l,{id:lessons.length,stage:i,extra:true,bank:true});
       lessons.push(l);s.extra.push(l);
     }
     for(const list of [s.lessons,s.extra])list.forEach((l,k)=>l.position=k);
   });
   if(boot.saved){try{Object.assign(state,JSON.parse(boot.saved))}catch{}}
   stage=stages[state.stage]&&unlocked(state.stage)?state.stage:0;
   fontChange(state.font);
   const resume=state.lastCourse;
   if(phone.matches&&['pandas','ab'].includes(resume)&&state.modules?.[resume])academy(resume);
   else switchPage('home');
   document.body.dataset.ready='true';
 }catch(e){$('#view').textContent='Ошибка запуска. '+e.message}
});

