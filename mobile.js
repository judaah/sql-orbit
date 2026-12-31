'use strict';
const saveKey = 'sql-orbit.v3.progress';
function executor(file, timeout) {
  let worker,
    seq = 0;
  const pending = new Map();
  function stop(message) {
    worker?.terminate();
    worker = null;
    pending.forEach((p) => {
      clearTimeout(p.timer);
      p.reject(Error(message));
    });
    pending.clear();
  }
  return (job) =>
    new Promise((resolve, reject) => {
      if (!worker) {
        worker = new Worker(file);
        worker.onerror = (e) => stop(e.message || 'Ошибка запуска. Проверьте загрузку приложения.');
        worker.onmessage = ({ data: { id, result, error } }) => {
          const wait = pending.get(id);
          if (!wait) return;
          pending.delete(id);
          clearTimeout(wait.timer);
          error ? wait.reject(Error(error)) : wait.resolve(result);
        };
      }
      const id = ++seq;
      pending.set(id, {
        resolve,
        reject,
        timer: setTimeout(
          () => stop('Вычисление заняло слишком много времени. Упростите запрос и попробуйте снова.'),
          job.action === 'boot' ? 40000 : timeout,
        ),
      });
      worker.postMessage({ id, job });
    });
}
const sqlWorker = executor('engine.js', 6000),
  pyWorker = executor('python-worker.js', 60000);
async function orbitRequest(job) {
  if (job.action === 'save') {
    localStorage.setItem(saveKey, job.state);
    return {};
  }
  if (job.action === 'pandas') return pyWorker(job);
  const result = await sqlWorker(job);
  if (job.action === 'boot') result.saved = localStorage.getItem(saveKey) || '';
  return result;
}
const phone = matchMedia('(max-width: 960px)');
const shell = document.querySelector('#shell');
const mobileView = document.querySelector('#view');
// The course selector adds a second row on the home screen.
const headerBar = document.querySelector('#bar');
function measureHeader() {
  if (phone.matches) shell.style.setProperty('--bar-height', headerBar.offsetHeight + 'px');
  else shell.style.removeProperty('--bar-height');
}
new ResizeObserver(measureHeader).observe(headerBar, {box: 'border-box'});
phone.addEventListener('change', measureHeader);
measureHeader();
const dim = document.createElement('button');
dim.id = 'shade';
dim.ariaLabel = 'Закрыть меню';
shell.append(dim);
const navStrip = document.createElement('div');
navStrip.id = 'panes';
mobileView.before(navStrip);
function selectPane(pane) {
  mobileView.dataset.pane = pane;
  for (const b of navStrip.children) b.setAttribute('aria-pressed', String(b.dataset.pane === pane));
  mobileView.scrollTop = 0;
  if (pane === 'code') window.dispatchEvent(new Event('resize'));
}
new MutationObserver(() => {
  const w = mobileView.querySelector('.workspace');
  const lesson = w && (page === 'lesson' || (page === 'unit' && !unit.lab));
  navStrip.hidden = !w || !!lesson;
  mountLessonFlow(lesson ? w : null);
  if (!w || lesson) return;
  const tabs = [['read', 'Таблицы'], ['code', 'Редактор'], ['out', 'Результат']];
  navStrip.innerHTML = tabs.map(([k, t]) => '<button data-pane="' + k + '">' + t + '</button>').join('');
  selectPane('code');
}).observe(mobileView, { childList: true });
new MutationObserver(() => {
  const title = document.querySelector('.titlebar');
  if (title && !title.querySelector('[data-a=sidebar]'))
    title.insertAdjacentHTML('afterbegin', ib('sidebar', 'panel', 'Меню'));
}).observe(document.querySelector('#bar'), { childList: true });
document.addEventListener(
  'click',
  (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.id === 'exportFile') return exportProgress();
    if (b.id === 'importFile') return document.getElementById('progressFile').click();
    if (!phone.matches) return;
    if (b.dataset.a === 'sidebar') {
      e.stopImmediatePropagation();
      shell.classList.toggle('drawer');
      return;
    }
    if (b === dim || b.closest('#side')) shell.classList.remove('drawer');
    if (mobileView.dataset.pane === 'flow') return;
    if (['insertName','restore','restoreCode','pyRestore'].includes(b.dataset.a)) selectPane('code');
    if (b.dataset.a === 'pyExpected') selectPane('out');
    if (b.dataset.pane) return selectPane(b.dataset.pane);
    if (b.closest('.editor') && ['run','check'].includes(b.dataset.a) && !document.querySelector('#sql')?.value.trim()) {
      e.stopImmediatePropagation();
      toast(page==='unit'?'Введите код в редакторе.':'Введите SQL-запрос.');
      return;
    }
    if (
      b.closest('.editor') &&
      ['run', 'check', 'mCheck', 'mRun'].includes(b.dataset.a) &&
      document.getElementById('sql')?.value.trim()
    )
      selectPane('out');
    if (b.closest('.editor,.abRight') && ['hint', 'mHint'].includes(b.dataset.a)) selectPane('read');
  },
  true,
);
function exportProgress() {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: 'application/json' }));
  link.download = 'Orbit-' + dateKey() + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
document.addEventListener('change', async (e) => {
  if (e.target.id !== 'progressFile') return;
  try {
    const f = e.target.files[0];
    if (!f) return;
    const s = JSON.parse(await f.text());
    if (
      !s ||
      !s.completed ||
      !s.drafts ||
      !Array.isArray(s.history) ||
      !Array.isArray(s.days) ||
      !Number.isInteger(s.stage) ||
      !Number.isFinite(s.font)
    )
      throw Error();
    if (!confirm('Заменить прогресс на этом устройстве данными из файла?')) return;
    localStorage.setItem(saveKey, JSON.stringify(s));
    location.reload();
  } catch {
    toast('Проверьте файл прогресса SQL Orbit.');
  }
});
// A new worker is offered only after it has cached the entire offline course.
const updateBar = document.createElement('section');
updateBar.className = 'orbitUpdate';
updateBar.hidden = true;
updateBar.setAttribute('aria-label', 'Обновление SQL Orbit');
updateBar.innerHTML = '<span role="status">Доступна новая версия</span>' +
  '<button id="orbitLater">Позже</button><button class="primary" id="orbitInstall">Обновить</button>';
document.querySelector('#bar').after(updateBar);

let registration, pendingUpdate, dismissedUpdate, installingUpdate, checkingUpdate;
let updateNote = '', lastCheck = 0, updateTimer;
function renderUpdate() {
  updateBar.hidden = !pendingUpdate || dismissedUpdate === pendingUpdate;
  const busy = !!installingUpdate;
  const caption = busy ? 'Обновляем…' : 'Обновить';
  $('#orbitInstall').textContent = caption;
  $('#orbitLater').disabled = $('#orbitInstall').disabled = busy;
  const button = $('#orbitCheck');
  if (!button) return;
  button.disabled = busy || (!pendingUpdate && !!checkingUpdate);
  button.textContent = pendingUpdate ? caption : checkingUpdate ? 'Проверяем…' : 'Проверить обновления';
  $('#orbitStatus').textContent = updateNote || (pendingUpdate ? 'Доступна новая версия' : '');
  $('#offlineStatus').textContent = window.orbitOffline ? 'Курсы доступны без интернета' :
    'serviceWorker' in navigator ? 'Загрузка для работы без сети…' : 'Автономный режим недоступен';
}
function offerUpdate(worker) {
  if (!worker || !registration.active || worker === registration.active) return;
  pendingUpdate = worker;
  updateNote = '';
  renderUpdate();
}
function watchWorker(worker) {
  if (!worker) return;
  const upgrade = !!registration.active;
  function inspect() {
    if (worker.state === 'installed' && upgrade) offerUpdate(worker);
    if (worker.state === 'redundant' && !installingUpdate) {
      if (pendingUpdate === worker) pendingUpdate = null;
      updateNote = 'Загрузка прервалась. Проверьте соединение и повторите попытку.';
      renderUpdate();
    }
  }
  worker.addEventListener('statechange', inspect);
  inspect();
}
async function checkUpdate(manual = false) {
  if (installingUpdate || checkingUpdate) return;
  if (!manual && (document.hidden || Date.now() - lastCheck < 30000)) return;
  if (!navigator.onLine || !registration) {
    if (manual) {
      updateNote = !navigator.onLine ? 'Для проверки нужен интернет.' : 'Проверка пока недоступна. Откройте приложение повторно.';
      renderUpdate();
    }
    return;
  }
  lastCheck = Date.now();
  checkingUpdate = true;
  updateNote = '';
  renderUpdate();
  try {
    await registration.update();
    if (registration.waiting) offerUpdate(registration.waiting);
    if (manual && !pendingUpdate)
      updateNote = registration.installing ? 'Загружаем файлы…' : 'У вас последняя версия.';
  } catch {
    if (manual) updateNote = 'Не удалось проверить версию. Повторите попытку позже.';
  } finally {
    checkingUpdate = false;
    renderUpdate();
  }
}
function applyUpdate() {
  if (!pendingUpdate || installingUpdate) return;
  if (document.body.dataset.ready !== 'true' || (page === 'unit' ? unit?.busy : work?.busy && ['lesson','lab'].includes(page))) {
    toast('Дождитесь окончания загрузки или проверки задания.');
    return;
  }
  const worker = pendingUpdate;
  installingUpdate = worker;
  updateNote = '';
  renderUpdate();
  function retry() {
    installingUpdate = null;
    updateNote = 'Не удалось обновить. Попробуйте ещё раз.';
    renderUpdate();
    toast(updateNote);
  }
  try {
    // All edits are saved on input. Do not overwrite a newer draft from another tab.
    if (navigator.serviceWorker.controller === worker) return location.reload();
    worker.postMessage({type:'ORBIT_ACTIVATE'});
    updateTimer = setTimeout(retry, 15000);
  } catch { retry(); }
}
$('#orbitLater').onclick = () => { dismissedUpdate = pendingUpdate; renderUpdate(); };
$('#orbitInstall').onclick = applyUpdate;
document.addEventListener('click', event => {
  if (event.target.closest('#orbitCheck')) pendingUpdate ? applyUpdate() : checkUpdate(true);
});
if ('serviceWorker' in navigator) {
  const workers = navigator.serviceWorker;
  workers.addEventListener('controllerchange', () => {
    if (installingUpdate) {
      clearTimeout(updateTimer);
      location.reload();
    } else if (pendingUpdate && workers.controller === pendingUpdate) {
      // Another tab installed it. Keep this tab's lesson open until confirmation.
      dismissedUpdate = null;
      renderUpdate();
    }
  });
  workers.register('./sw.js', {updateViaCache:'none'}).then(reg => {
    registration = reg;
    reg.addEventListener('updatefound', () => watchWorker(reg.installing));
    watchWorker(reg.installing);
    offerUpdate(reg.waiting);
    lastCheck = Date.now();
    document.addEventListener('visibilitychange', () => checkUpdate());
    window.addEventListener('pageshow', () => checkUpdate());
    window.addEventListener('online', () => { lastCheck = 0; checkUpdate(); });
    setInterval(() => checkUpdate(), 3600000);
    return workers.ready;
  }).then(() => {
    window.orbitOffline = true;
    renderUpdate();
  }).catch(() => {
    updateNote = 'Не удалось подключить обновления. Проверьте доступ к сети.';
    renderUpdate();
  });
}
new MutationObserver(() => {
  const area = document.querySelector('#sql');
  if (!area || !area.closest('.editor') || mobileView.dataset.pane === 'flow') return;
  const keys = document.createElement('div');
  keys.className = 'codeKeys';
  const words =
    page === 'unit'
      ? ['[', ']', "'", '(', ')', '.', ',', '=', '_', '==', '&', '|', '>', '<', '  ']
      : ['*', ',', '(', ')', "'", '=', ';', 'SELECT ', 'FROM ', 'WHERE ', 'GROUP BY ', 'ORDER BY ', 'JOIN ', '>', '<', '_'];
  for (const word of words) {
    const b = document.createElement('button');
    b.textContent = word === '  ' ? '⇥' : word;
    b.onmousedown = (e) => e.preventDefault();
    b.onclick = () => {
      area.focus();
      area.setRangeText(word, area.selectionStart, area.selectionEnd, 'end');
      area.dispatchEvent(new Event('input', { bubbles: true }));
    };
    keys.append(b);
  }
  area.closest('.editor').querySelector('.editActions').before(keys);
}).observe(mobileView, { childList: true });
if (window.visualViewport) {
  function fitKeyboard() {
    const viewport = window.visualViewport;
    shell.classList.toggle('typing', phone.matches && viewport.height < innerHeight * 0.8 && viewport.scale === 1);
    document.body.style.height = phone.matches && viewport.scale === 1 ? viewport.height + 'px' : '';
  }
  window.visualViewport.addEventListener('resize', fitKeyboard);
  fitKeyboard();
}
