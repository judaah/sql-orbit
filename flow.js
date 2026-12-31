'use strict';
// Phone lessons use the original answer controls, so drafts, checking and XP
// have a single source of truth even when the user rotates the device.
const dock = document.createElement('div');
dock.id = 'lessonDock';
dock.hidden = true;
mobileView.after(dock);
let flow = null;
const flowBtn = (action, label, style = 'secondary', title = '') =>
  `<button type="button" data-flow="${action}" class="${style}" ${title ? 'aria-label="' + esc(title) + '"' : ''}>${label}</button>`;

function mountLessonFlow(workspace) {
  flow?.observer.disconnect();
  flow = null;
  dock.hidden = true;
  delete mobileView.dataset.pane;
  if (!workspace) return;
  mobileView.dataset.pane = 'flow';
  const sql = page === 'lesson', model = sql ? work : unit, l = model.l;
  const ab = !sql && !model.py;
  const mission = workspace.querySelector('.mission');
  if(!mission)return;
  const answer = workspace.querySelector('.editor, .abRight');
  const result = workspace.querySelector('.result');
  const observer = new MutationObserver(refreshDock);
  flow = { workspace, model, l, sql, ab, mission, answer, result, observer, mode: '' };
  const intro = workspace.querySelector('.lessonTitle');
  intro.insertAdjacentHTML('beforeend', '<div class="flowProgress" aria-hidden="true"></div>');
  const siblings = sql ? group(stage, l.extra) : mList(l.topic);
  intro.querySelector('.flowProgress').innerHTML = siblings.map(item =>
    '<i class="' + (item === l ? 'here' : (sql ? done(item.id) : study.p.done[item.id]) ? 'solved' : '') + '"></i>').join('');
  // Keep requirements available even when the long input/output cards are collapsed.
  const topLinks = ab ? btn('abReference', icon('book',16)+'Формулы','textBtn') :
    flowBtn('data',icon('db',16)+'Таблицы','textBtn') +
    flowBtn('sample',icon('table',16)+'Образец','textBtn');
  if (ab) {
    const fields = mission.querySelector('.abInputs');
    if (fields) mission.insertAdjacentHTML('beforeend','<div class="flowInputs">'+fields.innerHTML+'</div>');
  } else {
    const rules=sql ? [
      l.names && 'Сохраните заголовки столбцов.',
      l.order && ('Порядок строк важен. '+(l.io.sort||'')),
      l.need?.length && 'Используйте '+l.need.join(', ')+'.',
      l.verify && 'Проверяется состояние базы после выполнения скрипта.'
    ].filter(Boolean).join(' ') :
      'Поля по порядку · '+l.expected.cols.join(', ')+'. '+(l.order?'Сохраните порядок строк.':'Порядок строк свободный.');
    if(rules)mission.insertAdjacentHTML('beforeend','<small class="flowRules">'+esc(rules)+'</small>');
  }
  mission.insertAdjacentHTML('beforeend', '<div class="taskLinks">'+topLinks+'</div>');
  if (!ab) {
    const area = $('#sql');
    area.wrap = phone.matches ? 'soft' : 'off';
    const header = answer.querySelector('.editorHeader');
    header.insertAdjacentHTML('beforeend',btn('trace',icon('flow',16)+'По шагам','textBtn flowTrace'));
    answer.append(buildKeypad(area, l, sql));
    area.addEventListener('focus', () => {
      if (!phone.matches) return;
      refreshDock();
      keepEditorVisible();
    });
    area.addEventListener('input', refreshDock);
    observer.observe(result, {subtree:true, childList:true});
    observer.observe(answer.parentElement, {attributes:true,attributeFilter:['class']});
  } else {
    observer.observe(answer, {subtree:true, childList:true});
  }
  dock.hidden = false;
  mobileView.scrollTop = 0;
  const context = flow;
  requestAnimationFrame(() => {
    if (context !== flow || !phone.matches) return;
    const draft = sql ? state.drafts[l.id] : study.p.drafts[l.id];
    const solved = sql ? done(l.id) : study.p.done[l.id];
    const inProgress = ab ? draft && Object.keys(draft).length : draft?.trim() && draft !== l.starter;
    if (!solved && (inProgress || (l.kind==='project' && study.p.plan))) scrollFlow(mission);
    refreshDock();
  });
}

function scrollFlow(el) {
  if (!el) return;
  mobileView.scrollTop += el.getBoundingClientRect().top - mobileView.getBoundingClientRect().top - 5;
}
function keepEditorVisible() {
  if (!flow || !phone.matches || document.activeElement !== $('#sql')) return;
  const code = $('.editspace'), rect = code.getBoundingClientRect(), view = mobileView.getBoundingClientRect();
  const gap = flow.answer.querySelector('.flowKeys').offsetHeight + 8;
  if (rect.top < view.top || rect.bottom > view.bottom-gap)
    mobileView.scrollTop += rect.top - view.top - Math.max(4, view.height - rect.height - gap);
}
function refreshDock() {
  if (!flow || !phone.matches) return;
  const {model, workspace, answer, result, ab} = flow;
  const hasResult = !!(model.grid || model.feedback || model.error);
  if (result) result.classList.toggle('hasOutput', hasResult && !model.busy);
  if (model.success) workspace.querySelector('.flowProgress .here')?.classList.add('passed');
  const inLesson = answer.getBoundingClientRect().top > mobileView.getBoundingClientRect().bottom - 75;
  const mode = model.busy ? 'busy' : model.success ? 'passed' :
    model.feedback || model.error ? 'retry' : model.grid ? 'preview' :
    inLesson ? 'read' : workspace.querySelector('.planForm') ? 'plan' : ab ? 'answer' : 'code';
  if (flow.mode === mode) return;
  flow.mode = mode;
  const hint = flowBtn('hint',icon('bulb',20,'gold'),'dockIcon','Подсказка');
  const check = flowBtn('check',icon('check',18)+'Проверить','primary');
  const back = icon('back',16);
  const edit = flowBtn('edit',back+(ab?'К ответу':'К коду'));
  const forward = icon('arrow',17);
  const ref = ab ? btn('abReference', icon('book',16)+'Формулы','secondary') :
    flowBtn('data', icon('db',16)+'Таблицы');
  let html;
  switch(mode) {
    case 'busy': html = '<span role="status">Проверяем…</span>'; break;
    case 'read': html = ref+flowBtn('task','К заданию'+icon('down',16),'primary'); break;
    case 'plan': html = btn('abPlan','Открыть данные'+forward,'primary');break;
    case 'passed': {
      const next = workspace.querySelector('.success .mini');
      html = edit + flowBtn('next',(next?.textContent.trim() || 'Дальше')+forward,'primary');
      break;
    }
    case 'retry': html = hint + flowBtn('edit',back+'Исправить','primary'); break;
    case 'preview': html = edit + check; break;
    case 'answer': html = flowBtn('hint', icon('bulb',17,'gold')+'Подсказка')+check; break;
    default: html = hint + flowBtn('run', icon('play',14)+'Запуск') + check;
  }
  dock.innerHTML = html;
}
function flowReference() {
  const {l,sql} = flow;
  const inputs = [...new Set([...l.tables, ...tables.map(t=>t.name)])];
  const rows = inputs.map(name=>{
    const t=schemaOf(name);
    return btn('sample', '<span><b>'+esc(name)+'</b>'+icon('right',15)+'</span><code>'+
      t.sample.cols.map(esc).join(', ')+'</code>','ioSource','Открыть '+name,name);
  });
  modal('Таблицы магазина','<div class="flowTables">'+(sql ? rows.join('') :
    inputs.map(n=>pyInput(schemaOf(n))).join(''))+'</div>');
}
function flowHints(level) {
  const {l,sql,ab}=flow;
  const seen=sql?state.seenHints:study.p.hints;
  const n=level || Math.max(1,Math.min(2,seen[l.id]||0));
  seen[l.id]=n;
  if (sql) drawHints(); else mHints();
  save();
  const html=l.hints.slice(0,n).map((h,i)=>'<div class="hint"><b>Подсказка '+(i+1)+'</b>'+fmt(h)+'</div>').join('');
  const solution=n===3 ? '<div class="answer">'+(sql?snippet(l.solution):ab?abSolution(l):pySnippet(l.solution))+'</div>' : '';
  const more=n===3?'':flowBtn('help'+(n+1), n===1?'Ещё подсказка':'Показать решение');
  modal('Подсказки',html+solution+'<div class="actions">'+more+btn('close','К заданию','primary')+'</div>');
}
async function submitFlow(action) {
  const context=flow, {model,sql,ab,answer,result}=flow;
  if (model.busy) return;
  const input=$('#sql');
  if (input && !input.value.trim()) {
    input.focus();
    toast(sql?'Введите запрос или соберите его кнопками.':'Введите код или соберите его кнопками.');
    return;
  }
  document.activeElement?.blur();
  if (ab) abCheck();
  else if (sql) await runQuery(action==='check');
  else await pyRun(action);
  if (context !== flow || !phone.matches) return;
  refreshDock();
  requestAnimationFrame(()=>{
    if (context !== flow) return;
    scrollFlow(ab ? answer.querySelector('#abFeedback') : result);
  });
}
function onFlowAction(action) {
  const {mission,answer,model,ab,sql,l,workspace}=flow;
  switch(action) {
    case 'data':return flowReference();
    case 'sample':
      if(sql && !model.expected)return toast('Загружаем образец…');
      return sql?ioTable('out'):modal('Образец вывода',dataGrid(l.expected),true);
    case 'task':scrollFlow(mission);refreshDock();break;

    case 'run':case 'check':return submitFlow(action);
    case 'next':workspace.querySelector('.success .mini')?.click();break;
    case 'edit': {
      const field=answer.querySelector('.abField.invalid');
      scrollFlow(field||mission);
      if (!field && !ab && answer.getBoundingClientRect().top > mobileView.getBoundingClientRect().bottom-160)scrollFlow(answer);
      break;
    }
    case 'hint':flowHints();break;
    case 'help2':flowHints(2);break;
    case 'help3':flowHints(3);break;
  }
}
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-flow]');
  if (el && flow && phone.matches) onFlowAction(el.dataset.flow);
});
mobileView.addEventListener('scroll',refreshDock,{passive:true});
phone.addEventListener('change',()=>{
  if (flow) {
    if (!flow.ab) $('#sql').wrap = phone.matches ? 'soft' : 'off';
    if (phone.matches && !flow.ab && !flow.mission.isConnected) {
      if (flow.sql) studyTab('theory'); else pyRead(false);
      // On desktop the study tab can be replaced independently of the editor.
      flow.answer.querySelector('.flowTrace')?.remove();
      flow.answer.querySelector('.flowKeys')?.remove();
      mountLessonFlow($('.workspace'));
    }
    refreshDock();
  }
});
window.visualViewport?.addEventListener('resize',()=>requestAnimationFrame(keepEditorVisible));

// Taps insert at the caret without forcing the software keyboard to open.
function buildKeypad(area,l,sql) {
  const rows=document.createElement('div');
  rows.className='flowKeys';
  const names=l.tables.flatMap(n=>[n,...(sql ? l.io.sources[n]||[] : schemaOf(n).sample.cols)]);
  const common=['*',',','SELECT','FROM','WHERE','=','(',')','>','<',"'",';','ORDER BY','LIMIT'];
  const topics=[
    ['DISTINCT','AS','DESC','ASC','OFFSET'],['AND','OR','IS NULL','IN','LIKE','BETWEEN'],
    ['CASE','WHEN','THEN','END','ROUND','COALESCE'],['COUNT','SUM','AVG','GROUP BY','HAVING'],
    ['JOIN','ON','LEFT JOIN','AS','.'],['WITH','AS','EXISTS','UNION','.'],
    ['OVER','PARTITION BY','ORDER BY','ROW_NUMBER','LAG','SUM'],
    ['UPDATE','SET','INSERT INTO','VALUES','BEGIN','COMMIT'],['WITH','AS','JOIN','ON','GROUP BY','SUM']
  ];
  const py=["[","]","'",",",".","(",")","=","==","&","|",">","<","  "];
  const pyMethods=['head','iloc','loc','sort_values','groupby','agg','merge','copy','pd','True','False'];
  const tokens=sql ? [...common.slice(0,6),...topics[l.stage],...common.slice(6)] : py;
  const groups=[tokens,sql ? names : [...l.tables,...names.filter(n=>!l.tables.includes(n)).map(n=>"'"+n+"'"),...pyMethods]];
  const undo=[];
  function changed(){
    area.dispatchEvent(new Event('input',{bubbles:true}));
    if(area.selectionEnd===area.value.length)area.scrollTop=area.scrollHeight;
    syncScroll();
  }
  function insert(token) {
    const start=area.selectionStart,end=area.selectionEnd;
    const left=area.value.slice(0,start),right=area.value.slice(end);
    let text=token;
    if(sql){
      if(/^[\w*><=]/.test(token)&&/[\w)*'"]$/.test(left))text=' '+text;
      if(token===',' || (token==='(' && /\b(IN|VALUES)$/i.test(left)))text=token===','?', ':' (';
      if(/^[A-Z ]+$/.test(token)&&!/^\s/.test(right)&&!['AVG','COUNT','ROUND','COALESCE','SUM','ROW_NUMBER','LAG'].includes(token))text+=' ';
      else if(/\w$/.test(token)&&/^\w/.test(right))text+=' ';
    }
    if(area.value.length+text.length-end+start>area.maxLength)return;
    const original=area.value;
    area.setRangeText(text,start,end,'end');
    undo.push({original,after:area.value,start,end});
    if(undo.length>50)undo.shift();
    changed();
  }
  for(const values of groups){
    if(!values.length)continue;
    const row=document.createElement('div');
    for(const token of new Set(values)){
      const b=document.createElement('button');
      b.textContent=token==='  '?'⇥':token;
      b.onmousedown=e=>e.preventDefault();
      b.onclick=()=>insert(token);
      row.append(b);
    }
    rows.append(row);
  }
  const remove=document.createElement('button');
  remove.className='undoKey';
  remove.setAttribute('aria-label','Отменить вставку');
  remove.innerHTML=icon('back',18);
  remove.onmousedown=e=>e.preventDefault();
  remove.onclick=()=>{
    const prev=undo.pop();
    if(!prev||area.value!==prev.after)return;
    area.value=prev.original;
    area.setSelectionRange(prev.start,prev.end);
    changed();
  };
  const sync=()=>{
    if(undo.length&&area.value!==undo.at(-1).after)undo.length=0;
    remove.disabled=!undo.length;
  };
  area.addEventListener('input',sync);
  sync();
  rows.firstElementChild.prepend(remove);
  return rows;
}
