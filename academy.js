'use strict';
let pandasTasks=[],experimentTables=[],study=null,unit=null;
const academyNames={pandas:'pandas',ab:'A/B-тесты'};
const lessonTitles={
 pandas:['Первые таблицы','Фильтры и порядок','Пропуски и повторы','Группировки','Связи таблиц','Время и отчёты','Итоговый проект'],
 ab:['План эксперимента','Проверка групп','Конверсия','Размер выборки','Неопределённость','Принятие решений','Итоговый проект']
};
const descriptions={
 pandas:['Освойте DataFrame, индексы и первый код на Python. Сравнивайте результат с привычным SQL.','Соберите маску, отсортируйте подходящие строки и найдите лидеров.','Найдите пустые поля, исключите повторы и научитесь работать с датами.','Разделите таблицу на группы и рассчитайте показатели магазина.','Соедините товары и заказы, проверьте ключи и найдите задвоенные суммы.','Соберите динамику продаж, изучите окна и сводные таблицы.','Постройте отчёт по месяцам и категориям. Сверьте выручку с оплатами.'],
 ab:['Определите метрику, единицу рандомизации и правила эксперимента до просмотра результатов.','Проверьте разбиение, исследуйте события и воспроизведите назначение вариантов.','Отличите уникальных пользователей от оплат, а проценты — от процентных пунктов.','Узнайте, сколько участников нужно для обнаружения заданного эффекта.','Проверьте гипотезу о долях и оцените диапазон возможных значений эффекта.','Сопоставьте результат с целью и рисками. Обоснуйте решение о запуске.','Оцените новую форму заказа на данных 200 участников. Работайте со сводкой, SQL или pandas.']
};
const inAcademy=()=>page==='academy'||page==='unit';
const moduleTabs=key=>`<div class="moduleTabs" aria-label="Курсы">${[['home','SQL'],['pandas','pandas'],['ab','A/B-тесты']].map(([act,title])=>btn(act,title,'moduleTab '+(key===(act==='home'?'sql':act)?'active':''),'Открыть курс '+title)).join('')}</div>`;
const newProgress=()=>({done:{},drafts:{},saved:[],errors:[],hints:{},topic:0,last:-1,days:[],plan:false});
const mList=i=>study.tasks.filter(l=>l.topic===i);
const mCount=i=>study.tasks.filter(l=>l.topic===i&&study.p.done[l.id]).length;
const mOpen=i=>i===0||Array.from({length:i},(_,j)=>mCount(j)>=4).every(Boolean);
const mPoints=l=>l.topic===6?100:20+l.topic*5;
const mXP=()=>study.tasks.reduce((sum,l)=>sum+(study.p.done[l.id]?mPoints(l):0),0);
function academy(key){
 if($('#dialog').open)closeModal();
 state.lastCourse=key;
 if(!state.modules)state.modules={};
 const p=state.modules[key]??=newProgress();
 study={key,p,py:key==='pandas',tasks:key==='pandas'?pandasTasks:abTasks,topics:lessonTitles[key]};
 academyHome(p.topic);
}
function academyNav(){
 const {key,p,tasks,topics,py}=study,inside=page==='unit';
 const done=Object.keys(p.done).length;
 $('#shell').classList.toggle('collapsed',inside?compact:false);
 $('#side').innerHTML=`<div class="brand">${logo}<span>SQL <b>Orbit</b></span></div>
 <nav>${btn('moduleHome',icon('cap',19)+academyNames[key],'navitem active')}
 ${btn('mLab',icon(py?'terminal':'chart',19)+(py?'Песочница':'Симулятор'),'navitem')}
 ${btn('shelf',icon('bookmark',19)+'Избранное','navitem','','saved')}
 ${btn('shelf',icon('reset',19)+'Мои ошибки','navitem','','errors')}
 ${btn('home',icon('back',19)+'К курсу SQL','navitem')}</nav>
 <div class="sideRule"></div><div class="label sideTitle">Темы модуля</div><div class="stages">
 ${topics.map((t,i)=>btn('mTopic',`<span class="counter">${i===6?icon('flag',14):i+1}</span><span>${t}</span>${!mOpen(i)?icon('lock',15):mCount(i)>=(i===6?1:4)?icon('check',16,'green'):''}`,'stage '+(i===p.topic?'chosen ':'')+(!mOpen(i)?'locked':''),'',i)).join('')}</div>
 <div class="overall"><div><strong>${academyNames[key]}</strong><span>${Math.floor(100*done/tasks.length)}%</span></div>
 <div class="track"><div style="width:${100*done/tasks.length}%"></div></div><small>${done} из ${tasks.length} · ${mXP()} XP</small></div>`;
 const title=inside?ib('sidebar','panel','Боковая панель')+'<div class="vline"></div>'+btn('moduleHome',icon('back',17)+academyNames[key],'crumb')+icon('right',15)+`<span>${unit.lab?'Песочница':topics[p.topic]}</span>`:`<h1>Мой курс</h1>`;
 $('#bar').innerHTML=`<div class="titlebar">${title}</div>${inside?'':moduleTabs(key)}<div class="tools">${btn('mScores',xp(mXP(),false),'stat','Прогресс модуля')}<div class="vline"></div>${ib('settings','gear','Настройки')}</div>`;
}
function orbitArt(py){
 const line=(x,y,w,c)=>`<rect x="${x}" y="${y}" width="${w}" height="9" rx="4.5" fill="${c}"/>`;
 const orb=(x,y,t,color)=>`<circle cx="${x}" cy="${y}" r="42" fill="url(#glass)" stroke="${color}" stroke-width="2"/><circle cx="${x}" cy="${y}" r="33" fill="${color}" opacity=".12"/><text x="${x}" y="${y+12}" fill="${color}" text-anchor="middle" font-size="34" font-weight="700">${t}</text>`;
 const stars=Array.from({length:37},(_,i)=>`<circle cx="${(i*73)%420}" cy="${(i*i*13)%235}" r="${i%4===0?1.6:.8}" fill="#d5ddff" opacity=".55"/>`).join('');
 const table=`<g transform="translate(107 51) rotate(-9 112 76)">
 <rect x="-19" y="22" width="220" height="153" rx="20" fill="#272856" stroke="#7374dc"/><rect x="-9" y="11" width="220" height="153" rx="20" fill="#353274" stroke="#9583ff"/>
 <rect width="220" height="153" rx="20" fill="url(#glass)" stroke="#b6c8ff" stroke-width="2"/>
 ${Array.from({length:5},(_,i)=>[0,1,2].map(j=>line(17+65*j,21+25*i,42+((i+j)*19)%15,i===0?'#6ff1ce':j===1?'#b19aff':'#728bc7')).join('')).join('')}</g>${orb(323,159,'Σ','#74eccb')}`;
 const ab=`<path d="M60 121 C153 121 134 60 201 60 S279 121 364 121" stroke="#85c3ff" stroke-width="4" fill="none"/><path d="M60 121 C153 121 134 182 201 182 S279 121 364 121" stroke="#f1a27c" stroke-width="4" fill="none"/>
 ${orb(205,60,'A','#94caff')}${orb(205,182,'B','#ffbc85')}<circle cx="61" cy="121" r="13" fill="#c0a6ff"/><circle cx="360" cy="121" r="20" fill="#8466ef"/><path d="M351 121l6 6 12-13" stroke="white" stroke-width="3" fill="none"/>`;
 return `<svg class="orbitArt" viewBox="0 0 420 240" aria-hidden="true"><defs><linearGradient id="glass" x2="1" y2="1"><stop stop-color="#514998"/><stop offset="1" stop-color="#181934"/></linearGradient></defs>${stars}<ellipse cx="208" cy="121" rx="197" ry="75" transform="rotate(-16 208 121)" stroke="#9283f0" opacity=".45" fill="none"/>${py?table:ab}</svg>`;
}
function academyHome(i=study.p.topic){
 if(!mOpen(i))return toast('Решите 4 задания в каждой предыдущей теме.');
 if($('#dialog').open)closeModal();
 page='academy';epoch++;current=-1;unit=null;
 const {key,p,py,tasks,topics}=study;
 p.topic=i;academyNav();save();
 const list=mList(i),n=mCount(i),target=i===6?1:4;
 const next=list.find(l=>l.id===p.last&&!p.done[l.id])||list.find(l=>!p.done[l.id]);
 const v=$('#view');v.className='academy '+key;v.scrollTop=0;
 v.innerHTML=`<div class="container"><section class="hero academyHero">${orbitArt(py)}<div class="heroText">
 <div class="phase">${icon('flag',14)} ${academyNames[key]} · ${i===6?'Проект':'Тема '+(i+1)+' из 6'}</div>
 <h2>${topics[i]}</h2><p>${descriptions[key][i]}</p>
 <div class="heroActions">${btn(next?'mLesson':i===6?'mScores':'mTopic',(next?n||p.last===next.id?'Продолжить':'Начать':i===6?'Итоги':'Следующая тема')+icon('arrow',17),'primary heroBtn','',next?.id??i+1)}
 ${btn('mPlay',icon('flow',17)+(py?'На примере':'Что если'),'secondary heroViz')}</div></div></section>
 <div class="homegrid"><section class="lessonBlock"><div class="learnTabs"><strong>${i===6?'Итоговый проект':'Задания темы'}</strong><small>${n} из ${list.length}</small></div><div class="lessonList">
 ${list.map((l,j)=>bankHeading(list,j,id=>!!p.done[id])+btn('mLesson',`<span class="node">${p.done[l.id]?icon('check',17):l===next?icon('play',14):j+1}</span><span class="rowText"><strong>${esc(l.title)}</strong></span>${p.saved.includes(l.id)?icon('bookmark',15,'lav'):''}${p.done[l.id]?'<span class="finished">Пройдено</span>':xp(mPoints(l))}${icon('right',17)}`,'lessonRow '+(p.done[l.id]?'passed':next===l?'focus':''),'',l.id)).join('')}
 </div></section><section class="goal card mGoal"><div class="goalHeader">${icon('target',20,'lav')}<h3>Цель темы</h3></div>
 <div class="moduleRing" style="--paid:${100*Math.min(1,n/target)}%"><div>${icon(n>=target?'check':'bolt',24,n>=target?'green':'gold')}<b>${Math.min(n,target)} / ${target}</b><small>${i===6?'проект':'задания'}</small></div></div>
 <p>${n>=target?i===6?'Проект завершён!':'Следующая тема открыта':i===6?'Примените навыки курса':'Решите любые 4 задания'}</p>
 ${i===6?btn('mScores','Мой прогресс','secondary full'):btn('mTopic',icon(n>=4?'unlock':'lock',16)+topics[i+1]+icon('right',14),'secondary full','',i+1)}</section></div></div>`;
}
function moduleLesson(id,lab=false){
 const {key,p,tasks,py}=study,l=lab?null:tasks[id];
 if(!lab&&(!l||!mOpen(l.topic)))return;
 if($('#dialog').open)closeModal();
 epoch++;page='unit';current=-1;compact=true;
 if(l){p.last=id;p.topic=l.topic}
 unit={l,id,lab,py,busy:false,version:0,feedback:'',success:false,grid:null,tab:'actual'};
 $('#view').className='unit '+key;$('#view').scrollTop=0;
 academyNav();save();
 if(py)pandasWorkspace();else abWorkspace();
}
function mTitle(){
 const {l,id}=unit,{p,py}=study;
 return `<div class="lessonTitle"><div class="eyebrow"><span>${l.topic===6?'Проект':'Задача '+(l.topic+1)+'.'+(mList(l.topic).indexOf(l)+1)}</span><span class="mCredit">${p.done[id]?'<span class="finished">Пройдено</span>':xp(mPoints(l))}</span>${btn('mBookmark',icon('bookmark',17),'iconBtn bookmarkBtn '+(p.saved.includes(id)?'kept':''),'Избранное')}</div><h2>${esc(l.title)}</h2></div>`;
}
function mHints(){
 const {l,id,py}=unit,p=study.p;
 if(!$('#mHints'))return;
 const n=p.hints[id]||0;
 $('#mHints').innerHTML=l.hints.slice(0,n).map((h,i)=>`<div class="hint"><b>${icon('bulb',16)} Подсказка ${i+1}</b>${fmt(h)}</div>`).join('')+
 (n===3?`<div class="answer"><div class="label">Разбор решения</div>${py?pySnippet(l.solution):abSolution(l)}</div>`:'')+
 btn('mHint',n===3?'Скрыть решение':n===2?'Показать решение':icon('bulb',16,'gold')+'Подсказка '+(n+1)+'/2','secondary full');
}
function mCredit(ok,msg){
 const {l,id}=unit,{p}=study;
 unit.success=ok;unit.feedback=msg;
 if(ok){
    const first=!p.done[id];
    if(first)p.done[id]={date:dateKey(),answer:JSON.parse(JSON.stringify(p.drafts[id]??(l.starter||'')))};
    p.errors=p.errors.filter(k=>k!==id);
    if(!p.days.includes(dateKey()))p.days.push(dateKey());
    unit.feedback=(first?'Верно! +'+mPoints(l)+' XP. ':'Верно! Задание уже пройдено. ')+msg;
    if(first&&mCount(l.topic)===4&&l.topic!==6)unit.feedback+=' Новая тема открыта.';
    if($('.mCredit'))$('.mCredit').innerHTML='<span class="finished">Пройдено</span>';
    academyNav();
 }else if(!p.errors.includes(id))p.errors.unshift(id);
 save();
}
function mBanner(){
 return unit.feedback?`<div class="feedback ${unit.success?'success':'tryagain'}">${icon(unit.success?'check':'alert',17)}<div>${esc(unit.feedback)}${unit.diff?btn('mDiff','Показать различия','textBtn'):''}</div>${unit.success?btn('mNext','Дальше'+icon('arrow',14),'mini'):''}</div>`:'';
}
function mNext(){
 const {l}=unit;
 const list=mList(l.topic);
 const next=list.slice(list.indexOf(l)+1).find(x=>!study.p.done[x.id])||list.find(x=>!study.p.done[x.id]);
 if(next)moduleLesson(next.id);else academyHome(Math.min(6,l.topic+1));
}
function mScores(){
 modal('Прогресс · '+academyNames[study.key],`<div class="notice">${xp(mXP(),false)} ${Object.keys(study.p.done).length} из ${study.tasks.length} заданий · ${study.p.days.length} дн. занятий</div>
 <div class="previewList">${study.topics.map((t,i)=>`<div>${t}<b>${mCount(i)} / ${mList(i).length}</b></div>`).join('')}</div><p class="muted">Баллы начисляются один раз. Для перехода решите четыре задачи темы. Прогресс SQL учитывается отдельно.</p>`);
}
function academyAction(a,v){
 const {p,py}=study;
 switch(a){
 case 'moduleHome':academyHome();break;
 case 'mTopic':academyHome(+v);break;
 case 'mLesson':moduleLesson(+v);break;
 case 'mNext':mNext();break;
 case 'mScores':mScores();break;
 case 'mBookmark':
    if(p.saved.includes(unit.id))p.saved=p.saved.filter(k=>k!==unit.id);else p.saved.unshift(unit.id);
    $('.bookmarkBtn').classList.toggle('kept',p.saved.includes(unit.id));save();break;
 case 'shelf':modal(v==='errors'?'Мои ошибки':'Избранное',`<div class="shelf">${p[v].map(k=>btn('mLesson',esc(study.tasks[k].title)+icon('arrow',16),'shelfItem','',k)).join('')||'<p>Здесь пока нет заданий.</p>'}</div>`);break;
 case 'mLab':py?moduleLesson(-1,true):abSim(p.topic===6?5:p.topic);break;
 case 'mPlay':py?pyModel(p.topic):abSim(p.topic===6?5:p.topic);break;
 case 'mHint':{
   if(unit.lab)return true;
   if(!$('#mHints')&&py)pyRead(false);
   const k=unit.id;p.hints[k]=p.hints[k]===3?2:(p.hints[k]||0)+1;
   mHints();save();$('#mHints').scrollIntoView({block:'end'});break;
 }
 case 'mJump':if(py&&!$('.mission'))pyRead(false);$('.mission')?.scrollIntoView({block:'start'});break;
 case 'sidebar':if(page==='unit'){compact=!compact;academyNav()}else switchPage('home');break;
 default:
   if(a.startsWith('py')||a==='mDiff'||/^ab[A-Z]/.test(a)||['run','check','trace'].includes(a)){
      if(/^ab[A-Z]/.test(a))abAction(a,v);
      else if(py)pyAction(a,v);
      else if(page==='unit')abAction(a,v);
      return true;
   }return false;
 }
 return true;
}
