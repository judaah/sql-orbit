
const projectSQL=`SELECT a.user_id, a.variant,
  MAX(CASE WHEN e.event = 'pay' THEN 1 ELSE 0 END) AS paid,
  MAX(CASE WHEN e.event = 'refund' THEN 1 ELSE 0 END) AS refunded
FROM assignments a
LEFT JOIN events e ON a.user_id = e.user_id
  AND e.occurred_at >= a.assigned_at
  AND e.occurred_at < datetime(a.assigned_at, '+7 days')
GROUP BY a.user_id, a.variant
ORDER BY a.user_id`;
const projectPD=`df = events.merge(assignments, on='user_id')
start = pd.to_datetime(df['assigned_at'])
at = pd.to_datetime(df['occurred_at'])
df = df[(at >= start) & (at < start + pd.Timedelta(days=7))].copy()
df['paid'] = (df['event'] == 'pay').astype('int')
df['refunded'] = (df['event'] == 'refund').astype('int')
g = df.groupby('user_id', as_index=False).agg(paid=('paid','max'), refunded=('refunded','max'))
assignments[['user_id','variant']].merge(g,on='user_id',how='left').fillna(0)`;
function abBuilder(lang){
 const py=lang==='pandas',p=study.p;
 unit.builder=lang;
 modal('Витрина эксперимента · '+(py?'pandas':'SQL'),`<div class="modelBody abBuilder">
 <p>Соберите по строке на каждого участника. Нужны user_id, variant, paid, refunded. Берите события с момента assigned_at включительно до assigned_at + 7 суток исключительно. Флаги равны 1, если в окне была хотя бы одна оплата (pay) или возврат (refund), иначе 0. Порядок строк свободный.</p>
 <small>assignments(user_id, variant, assigned_at) · events(user_id, occurred_at, event, amount)</small>
 <textarea id="buildCode" aria-label="Код витрины" maxlength="12000" spellcheck="false" autocorrect="off" autocapitalize="off"></textarea>
 <div class="abHeader">${btn('abBuildExample','Пример решения','textBtn')}${btn('abBuildTrace',icon('flow',16)+'По шагам','secondary traceBtn')}${btn('abBuildCheck','Проверить витрину','primary')}</div>
 <div id="buildOut"></div></div>`,true);
 const el=$('#buildCode');
 el.value=p.drafts[lang]??(py?"df = assignments.copy()\ndf.head(5)":"SELECT * FROM assignments LIMIT 5");
 el.oninput=()=>{p.drafts[lang]=el.value;save();$('#buildOut').innerHTML=''};
}
async function runBuilder(trace=false,example=false){
 const lang=unit.builder,py=lang==='pandas',box=$('#buildCode'),el=$('#buildOut');
 const code=example?(py?projectPD:projectSQL):box.value;
 const mark=box.value;
 el.textContent='Вычисляем…';
 try{
   const data=await call(py?'pandas':trace?'trace':'experiment',{id:-2,code,sql:code,trace});
   if(!el.isConnected||!$('#dialog').open||box.value!==mark)return;
   if(trace){beginReplay(code,data.steps,[],example,lang);return}
   const ref=projectSummary(7).matrix,g=data.grid;
   const mismatch=gridDiff(g,ref,{names:true,order:false});
   const ok=!mismatch&&!g.clipped;
   if(ok&&!example){
     study.p.matrixVerified=lang;
     save();
   }
   el.innerHTML=(example?(py?pySnippet(code):snippet(code)):'')+`<div class="feedback ${ok?'success':'tryagain'}">${example?'Вариант решения на данных проекта. Черновик сохранён.':ok?'Все 200 строк совпали со сводкой. Вернитесь к выводам проекта.':mismatch?.headers?'Проверьте названия и порядок четырёх полей.':'Расхождения с витриной. Проверьте границы окна, повторы и участников без событий.'}</div>${dataGrid(g)}`;
 }catch(e){if(el.isConnected)el.textContent=e.message}
}
function abEvents(id=1){
 const [user,variant,at]=experimentTables[0].sample.rows[id-1];
 const events=experimentTables[1].sample.rows.filter(r=>r[0]===user);
 const hrs=s=>(Date.parse(s.replace(' ','T')+'Z')-Date.parse(at.replace(' ','T')+'Z'))/3600000;
 modal('Журнал участника',`<div class="modelBody">
 <div class="abHeader"><strong>Группа ${variant} · № ${user}</strong>${btn('abEvents',icon('left',14)+'Назад','secondary','',user===1?200:user-1)}${btn('abEvents','Дальше'+icon('right',14),'secondary','',user===200?1:user+1)}</div>
 <p>Назначение ${at} UTC · окно 168 часов</p>${dataGrid(abGrid(['Время UTC','Событие','Час','В окне'],events.sort((a,b)=>a[1].localeCompare(b[1])).map(r=>[r[1],r[2],hrs(r[1]),hrs(r[1])>=0&&hrs(r[1])<168?'да':'нет'])))}
 <small>Участник без событий остаётся в знаменателе.</small>
 </div>`,true);
}
function abAction(a,v){
 if(a==='abSimTopic')return abSim(+v);
 if(a==='abRestore')return abSim(sim.topic,sim.initial,sim.caution);
 if(a==='abResplit'){sim.d.seed++;simOutput();return}
 if(a==='abSimTrace')return abTrace(sim.kind,sim.d,sim.caution);
 if(a==='abRepeat')return repeatTrial(sim.d);
 if(a==='abRepeatAgain')return repeatTrial(sim.repeat,sim.aa);
 if(page!=='unit')return;
 const {l}=unit,p=study.p;
 if(a==='abReference')return modal('Памятка по A/B-тестам',`<div class="explain"><h3>Кого считаем</h3><p>Вариант A — контроль, B — новая версия. В каждой группе n обозначает число назначенных участников, x — число людей хотя бы с одной оплатой за полное окно. Для вычислений запишите доли <code>a = xA / nA</code> и <code>b = xB / nB</code> числами от 0 до 1.</p>
 <h3>Проценты и пункты</h3><p>Разница в пунктах равна <code>100 × (b − a)</code>, относительное изменение при a &gt; 0 равно <code>100 × (b − a) / a</code> процентов. При переходе с 10 до 12 % получим +2 пункта и +20 % к базе. Промежуточные значения сохраняйте без округления.</p>
 <h3>Проверка распределения · SRM</h3><p>Умножьте общее число людей на плановую долю каждой группы. Для каждой группы посчитайте <code>(факт − ожидание)² / ожидание</code> и сложите вклады. Это χ². Для двух групп с известными долями одна степень свободы. В курсе p ниже 0,001 служит поводом проверить назначения и потери событий до оценки эффекта.</p>
 <h3>Сколько участников нужно</h3><p>Планируем один анализ и две равные независимые группы. Задайте базовую долю a, прибавьте MDE в долях и получите цель b. Например, для базы 10 % и MDE 2 пункта берём a = 0,10 и b = 0,12.</p>
 <p>Пусть m = (a + b) / 2. Вычислите <code>s₀ = √(2m(1−m))</code> и <code>s₁ = √(a(1−a)+b(1−b))</code>. Коэффициент z₁ — квантиль стандартного нормального распределения для 1 − α/2, z₂ — для мощности 1 − β. При α = 5 % и мощности 80 % это примерно 1,96 и 0,842. Точные значения использует калькулятор.</p>
 <p>Размер на вариант ≈ <code>((z₁s₀ + z₂s₁) / (b−a))²</code>. Округлите вверх. В примере нужно 3 841 на вариант, всего 7 682. Для срока поделите общее число на дневной поток новых участников и округлите вверх. Для готовности отчёта учтите последнее окно наблюдения.</p>
 <h3>Двусторонний z-тест</h3><p>Проверяем гипотезу о равенстве конверсий. Для приближения курса проверьте, что в каждой группе есть хотя бы 10 плательщиков и 10 остальных участников. Общая доля <code>m = (xA + xB) / (nA + nB)</code>.</p>
 <p><code>SE₀ = √(m(1−m)(1/nA + 1/nB))</code>. Затем <code>z = (b − a) / SE₀</code>. Вероятность по обоим хвостам <code>p = 2 × (1 − Φ(|z|))</code>, где Φ — функция распределения стандартной нормальной величины. При z ≈ 1,96 получаем p ≈ 0,05. Вводите p в долях.</p>
 <h3>Интервал разности</h3><p>Для приближённого интервала Вальда используйте отдельные доли. Стандартная ошибка <code>SE = √(a(1−a)/nA + b(1−b)/nB)</code>. Границы в пунктах равны <code>100 × ((b − a) ± z₁ × SE)</code>. Для 95 % используйте z₁ ≈ 1,96, для 99 % — 2,576. Если ошибка и разница уже в пунктах, повторное умножение на 100 не нужно.</p>
 <h3>Как принять решение</h3><p>Проверьте срок, качество данных и применимость метода. При поправке Бонферрони разделите общий уровень α на число проверок. Для пяти метрик и α = 5 % это 1 % на каждую, то есть сравниваем p с 0,01. Сверьте величину роста и возвраты с порогами плана до округления и только затем сформулируйте вывод.</p></div>`);
 if(a==='abPlan'){
   const items=[...document.querySelectorAll('[data-plan]')];
   if(!items.every((e,i)=>e.value===['1','0','0','1'][i])){$('#planFeedback').textContent='Сверьте правила с описанием плана. Данные пока закрыты.';return}
   p.plan=true;save();abWorkspace();return;
 }
 if(l.kind==='project'&&!p.plan)return toast('Сначала зафиксируйте план.');
 switch(a){
 case 'abSign':{
   const field=document.querySelector('.abNumber input[data-k="'+v+'"]');
   if(!field)return;
   const value=field.value.trim();
   field.value=/^[-−]/.test(value)?value.slice(1):'-'+value.replace(/^\+/,'');
   abSet(+v,field.value);field.focus();break
 }
 case 'abPick':{
   const [i,k]=v.split('-').map(Number);abSet(i,k);
   document.querySelectorAll('.abField')[i].querySelectorAll('button').forEach((b,j)=>b.classList.toggle('picked',j===k));break
 }
 case 'abLog':return modal('Проверка назначений · пример',`<div class="modelBody">${dataGrid(abGrid(['user_id','Группа','Время'],[[16,'A','10:04'],[17,'A','10:08'],[17,'A','10:15'],[17,'B','11:02'],[18,'B','12:15']]))}<p>Проверьте, остаётся ли назначение постоянным у одного и того же пользователя.</p></div>`,true);
 case 'abAA':return repeatTrial(l.opts,l.kind==='log');
 case 'abTry':return abSim(l.topic,l.opts,l.caution);
 case 'abEvents':return abEvents(+v||1);
 case 'abSQL':return abBuilder('sql');
 case 'abPD':return abBuilder('pandas');
 case 'abBuildCheck':return runBuilder();
 case 'abBuildExample':return runBuilder(false,true);
 case 'abBuildTrace':return runBuilder(true);
 case 'run':case 'trace':return abTrace(l.kind,l.opts,l.caution);
 case 'check':return abCheck();
 }
}
