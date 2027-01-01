'use strict';
let sim=null;
function abSolution(l){
 const {v}=calcAB(l.kind,l.opts);
 return l.fields.map(q=>`<p>${esc(q.name)} — <b>${q.choices?esc(q.choices[q.correct]):fmtAB(v[q.key],q.places)}</b></p>`).join('')+fmt(l.why);
}
function abWorkspace(){
 const {l}=unit,p=study.p,locked=l.topic===6&&!p.plan;
 $('#view').innerHTML=`<div class="workspace abSpace">
 <section class="study card"><div id="studyTabs" class="tabs"><span class="tab active">${icon('book',16)} Урок</span>${btn('abReference','Формулы','tab')}${btn('mJump','К заданию'+icon('down',14),'textBtn jumpTo')}</div>
 <div id="reading" class="studyScroll">${mTitle()}
 <div class="theory">${fmt(l.theory)}<div class="sampleTitle"><b>Пример</b></div><div class="abExample">${esc(l.example??abCases[l.id])}</div>${exampleGuide(l)}</div>
 <div class="mission"><h3>${icon('target',18,'lav')} Задание</h3>${fmt(l.task)}
 <div class="ioCard"><div class="ioBlock"><h4>${icon('db',15)} Ввод</h4><div class="abInputs">${Object.entries(l.opts).filter(([k])=>k!=='seed'||l.id===9).map(([k,v])=>`<span>${k==='repeat'&&l.kind==='rates'?'Повторные оплаты B':controlAB[k][0]} <b>${fmtAB(v)}</b></span>`).join('')}</div></div>
 <div class="ioBlock"><h4>${icon('table',15)} Вывод</h4>${l.fields.map(f=>esc(f.name)).join(' · ')}<div class="ioRules">${l.fields.some(f=>!f.choices)?'Подойдёт дробь с точкой или запятой. ':''}Заполните поля и нажмите «Проверить».</div></div></div></div>
 ${locked?'':'<div id="mHints"></div>'+lessonFooter()}</div></section>
 <div class="abRight">${locked?planForm():abPanel(l)}</div></div>`;
 if(locked)return;
 mHints();
 const initial=p.drafts[l.id]||{};
 document.querySelectorAll('.abField input').forEach(el=>{
   el.value=initial[el.dataset.k]??'';
   el.oninput=()=>abSet(+el.dataset.k,el.value);
 });
}
function planForm(){
 const items=[
 ['Метрика успеха',['Число чеков','Доля участников с оплатой']],
 ['Единица назначения',['Пользователь','Покупка']],
 ['Окно с момента назначения',['До 7 суток, правая граница исключена','До конца календарного месяца']],
 ['Защита',['Не учитывать возвраты','Рост доли с возвратом ≤ 3 п.п.']]
 ];
 return `<section class="card planForm"><div class="eyebrow">Этап 1 из 2 · до открытия данных</div><h2>Зафиксируйте план</h2>
 <p>Проверяем рост доли оплативших за 7 суток. Участник получает один вариант. Группы 1:1, фиксированная выборка. Двусторонний тест с α = 5 %. Цель — рост от 3 п.п., возвраты могут вырасти максимум на 3 п.п.</p>
 ${items.map(([label,opts],i)=>`<label>${label}<select data-plan="${i}"><option value="">Выберите правило</option>${opts.map((o,j)=>`<option value="${j}">${o}</option>`).join('')}</select></label>`).join('')}
 <div id="planFeedback"></div>${btn('abPlan','Зафиксировать и открыть данные '+icon('arrow',15),'primary')}</section>`;
}
function abPanel(l){
 const project=l.kind==='project',d=project?{...l.opts,...projectSummary(7)}:l.opts;
 const duo=['rates','test','decision','project'].includes(l.kind);
 const names=duo?['A','B']:l.kind==='plan'?['Люди','Оплаты']:l.kind==='power'?['План','Поток']:['A','B'];
 const pairs=duo?[[d.nA,'участников',d.xA,'оплатили'],[d.nB,'участников',d.xB,'оплатили']]:
   l.kind==='plan'?[[d.users,'участников',d.pays,'платили'],[d.repeat,'повторов',d.days,'суток']]:
   l.kind==='power'?[[d.base+' %','база',d.mde+' п.п.','MDE'],[d.traffic,'в сутки',d.power+' %','мощность']]:
   [[d.nA,'участников',d.share+' %','план'],[d.nB,'участников',(100-d.share)+' %','план']];
 const picks=study.p.drafts[l.id]||{};
 return `<section class="card abIntro"><div class="abHeader"><strong>${icon('chart',17,'lav')} ${project?'Сводка · окно 7 суток':'Данные задания'}</strong>
 ${btn('abTry',icon('edit',14)+'Что если','secondary')}${btn('trace',icon('flow',16)+'По шагам','secondary traceBtn')}</div>
 <div class="abSamples">${pairs.map(([x,xlabel,y,ylabel],j)=>`<div><span>${names[j]}</span><b>${x}<small>${xlabel}</small></b><b>${y}<small>${ylabel}</small></b>${project?`<b>${j?d.refB:d.refA}<small>с возвратом</small></b>`:''}</div>`).join('')}</div>
 ${project?`<div class="abMore">${btn('abEvents','Журнал','textBtn')}${btn('abSQL','Витрина SQL','textBtn')}${btn('abPD','Витрина pandas','textBtn')}</div>`:l.kind==='log'?`<div class="abMore">${btn('abLog','Журнал назначений','textBtn')}${btn('abAA','Симуляция A/A','textBtn')}</div>`:l.kind==='test'?`<div class="abMore">${btn('abAA','Повторить эксперимент 200 раз','textBtn')}</div>`:''}
 </section>
 <section class="card abAnswer"><div class="abHeader"><strong>${icon('edit',16,'lav')} Ваш ответ</strong><small>${project?'Этап 2 из 2':'Проверка по условию'}</small></div>
 <div class="answerScroll"><div class="abFields">${l.fields.map((q,j)=>q.choices?`<div class="abField pickField"><b>${esc(q.name)}</b>${q.choices.map((s,k)=>btn('abPick',`<span>${k+1}</span>${esc(s)}`,'abChoice '+(picks[j]===k?'picked':''),'',j+'-'+k)).join('')}</div>`:
 `<div class="abField"><b>${esc(q.name)}</b><div class="abNumber"><input aria-label="${esc(q.name)}" data-k="${j}" type="text" inputmode="decimal" maxlength="25" placeholder="${q.places?'До '+q.places+' зн. после запятой':'Целое число'}">${['pp','rel','lo','hi','guard','z'].includes(q.key)?btn('abSign','±','','Изменить знак числа',j):''}</div></div>`).join('')}</div></div>
 <div id="abFeedback"></div><div class="editActions">${btn('mHint',icon('bulb',16,'gold')+'Подсказка','hintBtn')}<div>${btn('check',icon('check',16)+'Проверить','primary')}</div></div></section>`;
}
function abSet(k,v){
 const a=study.p.drafts[unit.id]??={};a[k]=v;save();
 unit.feedback='';unit.success=false;$('#abFeedback').innerHTML='';
 document.querySelectorAll('.abField').forEach(el=>el.classList.remove('invalid','valid'));
}
// Accept decimal commas and conventional thousands separators. Reject
// malformed groups before removing separators or converting the value.
function parseABNumber(raw, places){
 const s=String(raw??'').trim().replace(/^−/,'-');
 if(!/^[+-]?(?:(?:\d+|\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?:[.,]\d*)?|[.,]\d+)$/.test(s))return NaN;
 if(!places&&/[.,]\d*[1-9]/.test(s))return NaN;
 const n=Number(s.replace(/[ \u00a0\u202f]/g,'').replace(',','.'));
 return Number.isFinite(n)?n:NaN;
}
function correctABNumber(raw,answer,places){
 const n=parseABNumber(raw,places);
 if(!Number.isFinite(n)||!Number.isFinite(answer))return false;
 if(places===0)return n===answer;
 // Accept a correctly rounded result as well as a more precise answer.
 return n===roundAB(answer,places)||Math.abs(n-answer)<0.5*10**(-places)-1e-12;
}
function abCheck(){
 const {l}=unit,d=study.p.drafts[l.id]||{},v=calcAB(l.kind,l.opts).v;
 let empty=false;const bad=[];
 l.fields.forEach((q,i)=>{
   const s=d[i];
   const blank=s==null||String(s).trim()==='';
   if(blank)empty=true;
   const ok=!blank&&(q.choices?s===q.correct:correctABNumber(s,v[q.key],q.places));
   const el=document.querySelectorAll('.abField')[i];
   el.classList.remove('valid','invalid');el.classList.add(ok?'valid':'invalid');
   if(!ok)bad.push(q);
 });
 const q=bad[0];
 if(!q)mCredit(true,l.why);
 else if(empty){unit.success=false;unit.feedback='Заполните все поля ответа.'}
 else{
   const invalid=!q.choices&&!Number.isFinite(parseABNumber(d[l.fields.indexOf(q)],q.places));
   const error=invalid?(q.places?'Введите число с запятой или точкой. Пробелом разделяйте только группы по три цифры.':'Введите целое число. Пробелом разделяйте только группы по три цифры.'):q.key==='pp'?'Вычтите две конверсии, выраженные в процентах. Не делите разницу на базу.':q.key==='rel'?'Разделите разницу на A и переведите в проценты.':q.key==='p'?'Введите p как долю, без умножения на 100.':l.hints[0].replaceAll('`','');
   mCredit(false,'Проверьте «'+q.name+'». '+error);
 }
 $('#abFeedback').innerHTML=mBanner();
 if(q)document.querySelector('.abField.invalid')?.scrollIntoView({block:'nearest'});
}
function abTrace(kind,d,caution){
 const r=calcAB(kind,d,caution);
 beginReplay('',r.steps,[],false,'ab');
}
function abSim(topic,opts=null,caution){
 const kind=abKinds[topic];sim={topic,kind,caution,d:{...(opts||baseAB[kind])},initial:{...(opts||baseAB[kind])}};
 const menu=['План','Группы','Конверсия','Выборка','Интервал','Решение'];
 modal('Что если · симулятор',`<div class="simBody">
 ${topic===6?'<p>Меняйте окно и пороги отдельно от зафиксированного плана проекта.</p>':`<div class="ioSwitch">${menu.map((s,i)=>btn('abSimTopic',s,i===topic?'selected':'','',i)).join('')}</div>`}
 <div class="simColumns"><div class="simSliders"></div><div class="simOutput"></div></div><div class="abSimFoot">
 ${btn('abRestore',icon('reset',16)+'Заново','textBtn')}<small>Условие задания останется прежним</small>
 ${btn('abSimTrace',icon('flow',17)+'По шагам','primary')}</div></div>`,true);
 renderSliders();
}
function simMax(k,max){
 const d=sim.d;
 return k==='repeat'&&!(d.pays??d.xB)?0:k==='xA'?d.nA:k==='xB'?d.nB:k==='pays'?d.users:max;
}
function renderSliders(){
 $('.simSliders').innerHTML=Object.keys(sim.d).filter(k=>k!=='seed').map(k=>{
   const [label,min,max,step]=controlAB[k];
   const name=k==='repeat'&&sim.kind==='rates'?'Повторные оплаты B':label;
   return `<label class="simControl"><span>${name}</span><input aria-label="${name}" type="number" value="${sim.d[k]}" data-param="${k}" min="${min}" step="${step}" max="${simMax(k,max)}"><input type="range" aria-label="Изменить ${name}" value="${sim.d[k]}" data-param="${k}" min="${min}" step="${step}" max="${simMax(k,max)}"></label>`;
 }).join('');
 document.querySelectorAll('[data-param]').forEach(el=>{
   el.addEventListener(el.type==='range'?'input':'change',()=>{
     const k=el.dataset.param;
     sim.d[k]=Math.min(+el.max,Math.max(+el.min,Number.isFinite(el.valueAsNumber)?el.valueAsNumber:sim.d[k]));
     if(!['base','mde','min','guard','max'].includes(k))sim.d[k]=Math.round(sim.d[k]);
     for(const key of Object.keys(sim.d))sim.d[key]=Math.min(sim.d[key],simMax(key,controlAB[key][2]));
     document.querySelectorAll('[data-param]').forEach(e=>{
       const j=e.dataset.param;e.max=simMax(j,controlAB[j][2]);e.value=sim.d[j];
     });
     simOutput();
   });
 });
 simOutput();
}
function simOutput(){
 const {kind,d,caution}=sim,{metrics,viz,steps,v}=calcAB(kind,d,caution);
 const hi=Math.max(1,...viz.map(p=>p[1]));
 const extra=kind==='test'&&v.lo!=null?intervalChart(v):kind==='log'?`<div class="notice">Новый сплит при зерне ${d.seed} · A ${v.assigned} / B ${v.n-v.assigned}</div>`:'';
 $('.simOutput').innerHTML=`<div class="label">${lessonTitles.ab[sim.topic]}</div><div class="simBars">${viz.map(([label,x])=>`<div><span>${label}<b>${fmtAB(x,3)}</b></span><i><em style="width:${100*x/hi}%"></em></i></div>`).join('')}</div>
 <div class="simValues">${metrics.map(([k,v])=>`<span>${k}<strong>${v}</strong></span>`).join('')}</div>${extra}
 <p>${esc(steps.at(-1).explain)}</p>${kind==='log'?btn('abResplit','Переразбить группы','secondary'):kind==='test'?btn('abRepeat','Повторить 200 раз','secondary'):''}`;
}
function intervalChart(v){
 const scale=Math.max(Math.abs(v.lo),Math.abs(v.hi),.1)*1.2,at=x=>50+50*x/scale;
 return `<div class="interval"><b style="left:${at(v.lo)}%;width:${at(v.hi)-at(v.lo)}%"></b><i style="left:${at(v.pp)}%"></i><span>0</span></div>`;
}
function repeatTrial(d,aa=false){
 const seed=d.seed??42,r=rng(seed),nA=d.nA,nB=d.nB,pa=aa ? .1:d.xA/nA,pb=aa ? .1:d.xB/nB;
 function draws(n,p){let y=0;for(let i=0;i<n;i++)if(r()<p)y++;return y}
 const points=Array.from({length:200},()=>100*(draws(nB,pb)/nB-draws(nA,pa)/nA));
 const limit=Math.max(1,...points.map(Math.abs)),bins=Array(25).fill(0);
 for(const p of points)bins[Math.round(12+12*p/limit)]++;
 const hi=Math.max(...bins);
 modal(aa?'Симуляция A/A':'200 повторов эксперимента',`<div class="inspect"><p>${aa?'Пусть конверсия в обеих группах 10 %.':'Используем текущие доли как вероятности для новых независимых выборок.'} Столбцы показывают частоты разницы B − A в п.п. Зерно ${seed}.</p>
 <div class="hist">${bins.map((n,j)=>`<i style="height:${100*n/hi}%" title="Около ${fmtAB((j-12)*limit/12)} п.п. · ${n} повторов"></i>`).join('')}</div>
 <div class="sheetCaption"><span>−${fmtAB(limit)}</span><span>0 п.п.</span><span>+${fmtAB(limit)}</span></div>
 <p>Средняя разница ${fmtAB(points.reduce((a,b)=>a+b,0)/points.length)} п.п. В ${points.filter(v=>v>0).length} из 200 повторов B оказался выше. Эта частота не является p-значением.</p>
 <div class="actions">${btn('close','Закрыть','secondary')}${btn('abRepeatAgain','Новое зерно','primary')}</div></div>`,true);
 sim={repeat:{...d,seed:seed+1},aa};
}
