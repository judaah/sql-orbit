'use strict';
// Each illustration works on the same in-memory store as the lesson editor.
(() => {
  const titles = [
    'Какие столбцы оставит SELECT',
    'Как WHERE отбирает строки',
    'Порядок условий в CASE',
    'Как GROUP BY собирает группы',
    'Что соединяет JOIN',
    'Промежуточная таблица в WITH',
    'Границы окна в OVER',
    'Фиксация и откат изменений',
    'Кто вернулся за покупкой'
  ];
  const fresh = () => [
    {fields:[1,3]}, {limit:4900, op:0}, {limit:5, reverse:0},
    {agg:0, whole:0}, {left:1, focus:11}, {step:2},
    {at:4, frame:1}, {step:0}, {row:0, col:1}
  ];
  const subjects = ['SELECT','WHERE','CASE','GROUP BY','JOIN','WITH','OVER','BEGIN','Когорты'];
  let models, index, panel, products, customers, orders;
  const join = rows => rows.join('');
  const money = n => n.toLocaleString('ru-RU').replace(/\s/g,' ');
  const action = (id, value, label, on = null, title = '', disabled = false) =>
    `<button type="button" data-viz="${id}" data-value="${value}" ${on===null?'':`aria-pressed="${on}"`} ${title?`title="${esc(title)}" aria-label="${esc(title)}"`:''} ${disabled?'disabled':''}>${label}</button>`;
  const options = (key, active, labels) => `<div class="vz-options">${join(labels.map((x,i)=>action(key,i,x,i===active)))}</div>`;
  const slider = (value, max, step, title, suffix = '') =>
    `<div class="vz-slider"><input type="range" min="0" max="${max}" step="${step}" value="${value}" aria-label="${title}"><output>${money(value)}${suffix}</output></div>`;
  const group = (rows, key) => [...new Set(rows.map(r=>r[key]))].sort((a,b)=>typeof a==='number'?a-b:(a<b?-1:a>b?1:0))
    .map(k=>[k,rows.filter(row=>row[key]===k)]);
  const total = values => values.reduce((sum,x)=>sum+x,0);
  const arrow = `<div class="vz-arrow">${icon('arrow',20)}</div>`;
  const head = (text, extra='') => `<div class="vz-head"><strong>${text}</strong>${extra?`<span>${extra}</span>`:''}</div>`;
  function selectFields({fields}){
    const keys=['id','name','category','price','stock'], chosen=keys.filter((_,i)=>fields.includes(i));
    const source=products.slice(0,5);
    function parcel(output){
      const cols=output?chosen:keys;
      return `<div class="vz-sheet">${head(output?'Результат':'products',output?`Столбцов · ${chosen.length}`:'Первые 5 строк')}
        <div class="vz-grid" style="grid-template-columns:${cols.map(k=>['name','category'].includes(k)?'minmax(84px,2fr)':k==='id'?'minmax(30px,.7fr)':'minmax(53px,1fr)').join(' ')}">
        ${join(cols.map((k,j)=>`<div class="vz-column ${chosen.includes(k)?'picked':''}">
          ${output?`<b>${k}</b>`:action('field',j,k,chosen.includes(k),'Показать или скрыть '+k,chosen.length===1&&chosen.includes(k))}
          ${join(source.map(row=>`<span>${esc(row[k])}</span>`))}
         </div>`))}</div></div>`;
    }
    return {
      tools:`<strong>Нажимайте на заголовки таблицы слева</strong>${action('all',0,fields.length===5?'Вернуть два столбца':'Выбрать все столбцы') }`,
      art:`<div class="vz-duo">${parcel(false)}${arrow}${parcel(true)}</div>`,
      sql:`SELECT ${chosen.length===keys.length?'*':chosen.join(', ')} FROM products ORDER BY id LIMIT 5;`,
      tip:chosen.length===5?'Звёздочка выбирает сразу все столбцы. Снимите выделение с любого заголовка слева.':'Каждый выбранный столбец переходит в результат целиком. Строки остаются на своих местах.'
    };
  }
  function filterPrice({limit,op}){
    const accept = p=>op===0?p.price>=limit:p.price<=limit;
    const count=products.filter(accept).length;
    return {
      tools:`<strong>Цена товара</strong>${options('op',op,['≥','≤'])}${slider(limit,33000,100,'Граница цены',' ₽')}`,
      art:`${head('Цена по номеру товара',`Прошли фильтр · ${count} из ${products.length}`)}
      <div class="vz-bars">
       <div class="vz-rule" style="bottom:${100*limit/33000}%"></div>
       ${join(products.map(p=>action('limit',p.price,`<span class="vz-stick" style="height:${100*p.price/33000}%"><b>${money(p.price)}</b></span><small>№ ${p.id}</small>`,accept(p),`${p.name} · ${money(p.price)} ₽. Взять эту цену`)))}
      </div>`,
      sql:`SELECT id, price FROM products WHERE price ${op===0?'>=':'<='} ${limit} ORDER BY id;`,
      tip:`В результат попадают зелёные столбики ${op===0?'на линии или выше':'на линии или ниже'}. Нажмите на столбик, чтобы установить порог на его цене.`
    };
  }
  function stockCase({limit,reverse}){
    const low=`WHEN stock <= ${limit} THEN 'мало'`, none="WHEN stock = 0 THEN 'нет'";
    const buckets=products.map(p=>p.stock===0&&!reverse?0:p.stock<=limit?1:2);
    const empty=products.filter(p=>p.stock===0).length;
    return {
      tools:`<strong>Какое условие первое?</strong>${options('reverse',reverse,['stock = 0','stock ≤ '+limit])}${slider(limit,25,1,'Граница малого остатка',' шт.')}`,
      art:`<div class="vz-boxes">${join(products.map((p,i)=>{
        const label=['нет','мало','есть'][buckets[i]];
        return `<div class="vz-box vz-tone${buckets[i]}"><span>${esc(p.name)}</span><b>${p.stock}</b><em>${label}</em></div>`
      }))}</div>`,
      sql:`SELECT name, stock, CASE ${reverse?low:none}\n                         ${reverse?none:low}\n                         ELSE 'есть' END AS availability FROM products ORDER BY id;`,
      tip:reverse?`Ноль тоже удовлетворяет условию stock ≤ ${limit}. Поэтому у ${empty} товаров с пустым складом появилась метка «мало».`:'CASE останавливается на первом совпадении. Поменяйте условия местами и сравните метки товаров «Колонка» и «Чехол».'
    };
  }
  function aggregate({agg,whole}){
    const metric=['SUM(stock)','COUNT(*)','MAX(stock)'][agg];
    const groups=whole?[['Все товары',products]]:group(products,'category');
    const stats=groups.map(([label,list])=>{
      const values=list.map(p=>p.stock);
      return {label,list,score:[total(values),values.length,Math.max(...values)][agg]};
    });
    const max=Math.max(...stats.map(g=>g.score),1);
    return {
      tools:`${options('whole',whole,['По категориям','Без группировки'])}${options('agg',agg,['Сумма','Число строк','Максимум'])}`,
      art:`<div class="vz-buckets ${whole?'vz-all':''}">${head(whole?'Одна группа':'category') }${head('Остатки товаров')}${head(metric)}
       ${join(stats.map(({label,list,score})=>`<span>${esc(label)}</span>
        <div class="vz-values">${join(list.map(p=>`<span title="${esc(p.name)}" class="${agg===2&&p.stock!==score?'faded':''}">${p.stock}</span>`))}${arrow}</div>
        <div class="vz-sum"><div><div style="width:${100*score/max}%"></div></div><b>${score}</b></div>`))}
      </div>`,
      sql:`SELECT ${whole?'':'category, '}${metric} AS result FROM products${whole?'':' GROUP BY category ORDER BY category'};`,
      tip:(whole?'Без GROUP BY все товары дают один итог. ':'Каждая категория даёт одну строку. ')+['SUM складывает остатки всех товаров в группе.','COUNT(*) считает строки, включая товары с нулевым остатком.','MAX выбирает самый большой остаток в каждой группе.'][agg]
    };
  }
  function joins({left,focus}){
    const keys=[1,2,3,11], palette=['#ae93ff','#53dbbc','#85bafc','#f6c27e'];
    const clients=keys.map(id=>customers.find(c=>c.id===id));
    const items=orders.filter(o=>o.id<=104);
    const pairs=clients.flatMap(c=>{
      const matches=items.filter(o=>o.customer_id===c.id);
      return matches.length?matches.map(o=>[c,o.id]):left?[[c,null]]:[];
    });
    const name=clients.find(c=>c.id===focus).name;
    const edges=items.map((o,i)=>{
      const k=keys.indexOf(o.customer_id), a=k*36+18,b=i*36+18;
      return `<g stroke="${palette[k]}" opacity="${focus===o.customer_id?1:.33}"><path d="M4 ${a} C55 ${a} ${i===3?91:45} ${i===3?a:b} 96 ${b}" fill="none" stroke-width="2"/><circle cx="4" cy="${a}" r="3"/><circle cx="96" cy="${b}" r="3"/></g>`;
    });
    const count=pairs.filter(([c])=>c.id===focus).length;
    return {
      tools:`<strong>Выберите покупателя слева</strong>${options('left',left,['INNER JOIN','LEFT JOIN'])}`,
      art:`<div class="vz-links">${head('Покупатели','id')}<i></i>${head('customer_id','Заказы')}<i></i>${head('Результат',`Строк · ${pairs.length}`)}
       <div>${join(clients.map(c=>action('focus',c.id,`<span>${esc(c.name)}</span><b>${c.id}</b>`,focus===c.id)))}</div>
       <svg width="100" height="144" viewBox="0 0 100 144" fill="#191a28">${join(edges)}<path d="M5 126h15" stroke="#f6c27e" stroke-dasharray="4 3"/><text x="24" y="130" fill="#f6c27e" font-size="12">нет пары</text></svg>
       <div>${join(items.map(o=>action('focus',o.customer_id,`<b>${o.customer_id}</b><span>№ ${o.id}</span>`,focus===o.customer_id)))}</div>
       ${arrow}
       <div class="vz-result">${join(pairs.map(([c,id])=>`<div class="${focus===c.id?'match':''}"><span>${esc(c.name)}</span>${id===null?'<i>NULL</i>':'№ '+id}</div>`))}</div>
       </div>`,
      sql:`SELECT c.name, o.id FROM customers c ${left?'LEFT':'INNER'} JOIN orders o\n  ON c.id = o.customer_id AND o.id <= 104\nWHERE c.id IN (1, 2, 3, 11) ORDER BY c.id, o.id;`,
      tip:focus===11?(left?'Среди первых четырёх заказов нет заказа Тимура. LEFT JOIN сохранит его строку и поставит NULL справа.':'У Тимура нет совпадения. INNER JOIN пропускает эту строку. Переключитесь на LEFT JOIN.') : `${name} · ${count===2?'найдены два заказа. Для каждой пары появляется отдельная строка.':'найдена одна пара по номеру покупателя. Выберите Анну и посчитайте пары.'}`
    };
  }

  function cte({step}){
    const raw=orders.filter(o=>o.id<=106);
    const paid=raw.filter(o=>o.status==='paid');
    const byClient=group(paid,'customer_id');
    const flow=(k,title,list)=>`<div class="vz-phase ${k===step?'active':''} ${k>step?'later':''}">${head(title)}${join(list)}</div>`;
    const brief=(left,right,c='')=>`<div class="vz-phase-row ${c}"><span>${left}</span><b>${right}</b></div>`;
    const first="SELECT id, customer_id, amount FROM orders WHERE id <= 106";
    const withStep=`WITH paid AS (\n  ${first} AND status = 'paid'\n)\n`;
    return {
      tools:`<strong>Выберите шаг запроса</strong>${options('step',step,['1. Заказы','2. Только оплаты','3. Итоги по клиентам'])}`,
      art:`<div class="vz-flow">
        ${flow(0,'orders',raw.map(o=>brief('№ '+o.id,o.status==='paid'?'оплачен':'отменён',o.status==='paid'?'':'wrong')))}
        ${arrow}
        ${flow(1,'paid',paid.map(o=>brief('№ '+o.id+' · клиент '+o.customer_id,money(o.amount)+' ₽')))}
        ${arrow}
        ${flow(2,'Итоги',byClient.map(([id,list])=>brief('Клиент '+id,money(total(list.map(o=>o.amount)))+' ₽')))}
      </div>`,
      sql:step===0?first+' ORDER BY id;':withStep+(step===1?'SELECT * FROM paid ORDER BY id;':'SELECT customer_id, SUM(amount) FROM paid GROUP BY customer_id ORDER BY customer_id;'),
      tip:['Начните с шести заказов. Обратите внимание на отменённый заказ № 103.','Внутри WITH создаём выборку paid. Отменённый заказ исключён, осталось пять оплаченных.','Запрос читает paid как обычную таблицу. У клиента 2 два заказа, поэтому итоговых строк четыре.'][step]
    };
  }
  function frame({at,frame}){
    const rows=orders.filter(o=>o.status==='paid'&&o.id<=108);
    const n=[1,2,Infinity][frame];
    const start=i=>Math.max(0,i-n);
    const included=i=>rows.slice(start(i),i+1).map(o=>o.amount);
    const totals=rows.map((_,i)=>total(included(i)));
    return {
      tools:`<strong>Сколько строк брать перед текущей?</strong>${options('frame',frame,['Одну','Две','Все'])}`,
      art:`${head('Нажмите на заказ', 'Сверху сумма заказа, снизу сумма в окне')}
      <div class="vz-window">
       <div style="grid-column:${start(at)+1} / ${at+2}">Окно</div>
       ${join(rows.map((o,i)=>action('at',i,`<small>№ ${o.id}</small><b>${money(o.amount)} ₽</b><span>${money(totals[i])} ₽</span>`,i>=start(at)&&i<=at,i===at?'Текущая строка № '+o.id:'Заказ № '+o.id)))}
      </div>
      <div class="vz-math">№ ${rows[at].id} &nbsp; · &nbsp; ${included(at).map(money).join(' + ')} = <b>${money(totals[at])} ₽</b></div>`,
      sql:`SELECT id, amount, SUM(amount) OVER (\n  ORDER BY id ROWS BETWEEN ${frame===2?'UNBOUNDED':n} PRECEDING AND CURRENT ROW\n) AS total FROM orders WHERE status = 'paid' AND id <= 108 ORDER BY id;`,
      tip:at<n&&frame!==2?'В начале списка не хватает предыдущих строк. Окно включает только те, которые уже есть.':'Окно заканчивается на текущем заказе. Оно меняется от строки к строке, сохраняя каждый заказ в выдаче.'
    };
  }
  function transaction({step}){
    const before=products[0].stock;
    const pack=(label,n,detail)=>`<div class="vz-pack">${head(label,`${n} шт.`)}
      <div>${Array.from({length:before},(_,i)=>`<svg viewBox="0 0 32 34" class="${i>=n?'empty':''}" fill="none" aria-hidden="true"><path d="M3 9 16 2l13 7v16l-13 7-13-7z" fill="currentColor" opacity=".2"/><path d="M3 9 16 2l13 7v16l-13 7-13-7zM3 9l13 7 13-7M16 16v16M10 5l13 7v6" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`).join('')}</div>
      <small>${detail}</small></div>`;
    const commands=['BEGIN;','UPDATE products SET stock = stock - 3 WHERE id = 1;','COMMIT;','ROLLBACK;'];
    const program=step===0?'SELECT stock FROM products WHERE id = 1;':commands.slice(0,Math.min(step,2)).concat(step>2?commands[step-1]:[]).join('\n');
    const ended=step>2;
    return {
      tools:`<strong>Спишите со склада 3 пары наушников</strong><div class="vz-options">
        ${action('step',1,'BEGIN',step===1,'',step!==0)}${action('step',2,'UPDATE',step===2,'',step!==1)}
        ${action('step',3,'COMMIT',step===3,'',step!==2)}${action('step',4,'ROLLBACK',step===4,'',step!==2)}</div>${action('step',0,icon('reset',16),null,'Начать с исходного склада')}`,
      art:`<div class="vz-duo">
        ${pack('Ваша сессия',step===2||step===3?before-3:before,step===0?'Исходный остаток':ended?'Транзакция закрыта':'Идёт транзакция')}
        ${arrow}
        ${pack('Сохранено в базе',step===3?before-3:before,step===3?'Новое значение записано':step===4?'Откат выполнен':'Без изменений')}
        </div>`,
      sql:program,
      tip:['Нажмите BEGIN, чтобы открыть транзакцию. Вы можете проверить оба исхода, вернувшись к исходному складу.','Теперь нажмите UPDATE. Сравните остаток внутри транзакции и сохранённое значение.','Внутри транзакции уже 9 пар. Нажмите COMMIT для фиксации или ROLLBACK для отмены.','COMMIT фиксирует изменения. Теперь обе стороны показывают 9 пар. Запустите схему заново, чтобы проверить откат.','ROLLBACK отменяет незавершённые изменения. В обеих частях снова 12 пар.'][step]
    };
  }
  function cohorts({row,col}){
    const months=['2025-01','2025-02','2025-03','2025-04'];
    const labels=['Январь','Февраль','Март','Апрель'];
    const when=['январе','феврале','марте','апреле'];
    const first=group(orders.filter(o=>o.status==='paid'),'customer_id')
      .map(([id,paid])=>({name:customers.find(c=>c.id===id).name,activity:paid.map(o=>o.ordered_at.slice(0,7)).sort()}));
    const base=months.map(m=>first.filter(c=>c.activity[0]===m));
    const bought=(c,j)=>c.activity.includes(months[j]);
    const pct=(list,j)=>Math.round(100*list.filter(c=>bought(c,j)).length/list.length);
    const count=base[row].filter(c=>bought(c,col)).length;
    return {
      tools:`<strong>Выберите ячейку, чтобы увидеть покупателей</strong><span>Первая оплата ↓ &nbsp; Месяц покупки →</span>`,
      art:`<div class="vz-cohorts"><div class="vz-heat"><small>Когорта</small>${join(labels.map(m=>`<small>${m}</small>`))}
        ${join(base.map((list,i)=>`<strong>${labels[i]}</strong>${join(months.map((_,j)=>{
          if(j<i)return '<i>—</i>';
          const percent=pct(list,j);
          return `<div style="--shade:${.08+percent*.0059}">${action('cell',4*i+j,percent+'%',i===row&&j===col,labels[i]+' → '+labels[j]+', '+percent+'%')}</div>`;
        }))}`))}
        </div><div class="vz-people">${head(labels[row]+' → '+labels[col],count+' из '+base[row].length)}
        ${join(base[row].map(c=>`<div class="${bought(c,col)?'visited':''}">${icon(bought(c,col)?'check':'minus',16)}${esc(c.name)}</div>`))}
        </div></div>`,
      sql:`WITH visits AS (SELECT DISTINCT customer_id, substr(ordered_at, 1, 7) AS m\n  FROM orders WHERE status = 'paid'),\ncohorts AS (SELECT customer_id, MIN(m) AS first_m FROM visits GROUP BY customer_id)\nSELECT COUNT(v.customer_id), COUNT(*) FROM cohorts c LEFT JOIN visits v\n  ON v.customer_id = c.customer_id AND v.m = '${months[col]}' WHERE c.first_m = '${months[row]}';`,
      tip:row===col?'На диагонали всегда 100 %. Все участники когорты совершили первую оплату в этом месяце.':`Повторные покупатели в ${when[col]} — ${count} из ${base[row].length} (${pct(base[row],col)} %). Каждый клиент учитывается один раз за месяц.`
    };
  }

  const renderers=[selectFields,filterPrice,stockCase,aggregate,joins,cte,frame,transaction,cohorts];
  function refresh(preserveRange=false){
    const focused=panel.contains(document.activeElement)?document.activeElement:null;
    const model=models[index];
    const data=renderers[index](model);
    if(preserveRange){
      panel.querySelector('output').textContent=money(model.limit)+(index===1?' ₽':' шт.');
      if(index===2)panel.querySelector('[data-viz="reverse"][data-value="1"]').textContent='stock ≤ '+model.limit;
    }else{
      panel.querySelector('.vz-tools').innerHTML=data.tools;
    }
    panel.querySelector('.vz-art').innerHTML=data.art;
    panel.querySelector('.vz-code').innerHTML=paint(data.sql);
    panel.querySelector('.vz-tip span').textContent=data.tip;
    if(focused&&!focused.isConnected&&focused.dataset.viz){
      panel.querySelector(`[data-viz="${focused.dataset.viz}"][data-value="${focused.dataset.value}"]`)?.focus({preventScroll:true});
    }
  }
  function navigate(i){
    index=i;
    modal(`Схема ${i+1} · ${titles[i]}`,`<div class="vz-shell">
      <div class="vz-tools"></div><div class="vz-art"></div>
      <pre class="vz-code"></pre><div class="vz-tip" aria-live="polite">${icon('bulb',17)}<span></span></div>
      <div class="vz-nav">
        ${action('move',i-1,icon('left',15)+'Назад',null,'Предыдущая схема',i===0)}
        <div>${join(subjects.map((name,k)=>action('move',k,k+1,k===i,name+' · '+titles[k])))}</div>
        ${action('move',i+1,'Дальше'+icon('right',15),null,'Следующая схема',i===8)}
      </div></div>`,true);
    panel=document.querySelector('#dialog .vz-shell');
    panel.addEventListener('input',e=>{
      if(!e.target.matches('input[type=range]'))return;
      models[index].limit=Number(e.target.value);
      refresh(true);
    });
    panel.addEventListener('click',e=>{
      const button=e.target.closest('button[data-viz]');
      if(!button||button.disabled)return;
      const key=button.dataset.viz, value=Number(button.dataset.value), model=models[index];
      if(key==='move')return navigate(value);
      if(key==='field'){
        const f=model.fields;
        model.fields=f.includes(value)?f.filter(k=>k!==value):[...f,value];
      }else if(key==='all')model.fields=model.fields.length===5?[1,3]:[0,1,2,3,4];
      else if(key==='cell'){model.row=Math.floor(value/4);model.col=value%4}
      else if(Object.hasOwn(model,key))model[key]=value;
      refresh();
    });
    refresh();
    panel.parentElement.scrollTop=0;
  }
  window.visualTitles=Object.freeze(titles);
  window.showVisual=(i=0)=>{
    function read(name){
      const {cols,rows}=tables.find(t=>t.name===name).sample;
      return rows.map(r=>Object.fromEntries(cols.map((field,k)=>[field,r[k]]))).sort((a,b)=>a.id-b.id);
    }
    products=read('products');customers=read('customers');orders=read('orders');
    models=fresh();
    navigate(Number.isInteger(Number(i))&&titles[Number(i)]?Number(i):0);
  };
})();

