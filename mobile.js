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
  navStrip.hidden = !w;
  if (!w) return;
  const ab = w.classList.contains('abSpace');
  const tabs = ab
    ? [
        ['read', 'Урок'],
        ['code', 'Мой ответ'],
      ]
    : [
        ['read', 'Урок'],
        ['code', 'Редактор'],
        ['out', 'Результат'],
      ];
  navStrip.innerHTML = tabs.map(([k, t]) => '<button data-pane="' + k + '">' + t + '</button>').join('');
  selectPane(w.classList.contains('practice') || (unit?.lab && page === 'unit') ? 'code' : 'read');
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
if ('serviceWorker' in navigator) {
  navigator.serviceWorker
    .register('./sw.js')
    .then(() => navigator.serviceWorker.ready)
    .then(() => {
      window.orbitOffline = true;
      const label = document.querySelector('#offlineStatus');
      if (label) label.textContent = 'Курсы доступны без интернета';
    })
    .catch(() => {
      window.orbitOffline = false;
    });
}
new MutationObserver(() => {
  const area = document.querySelector('#sql');
  if (!area || !area.closest('.editor')) return;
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
    document.body.style.height = phone.matches && viewport.scale === 1 ? viewport.height + 'px' : '';
  }
  window.visualViewport.addEventListener('resize', fitKeyboard);
  fitKeyboard();
}
