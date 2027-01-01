importScripts('sql-wasm.js');
const ready = (async () => {
  const SQL = await initSqlJs({ locateFile: (f) => new URL(f, location.href).href });
  const files = {};
  await Promise.all(
    [
      'course.json',
      'quiz.json',
      'puzzles.json',
      'practice.json',
      'sqlbank.json',
      'pandas.json',
      'shop.sql',
      'experiment.sql',
      'extra.sql',
      'edges.sql',
    ].map(async (name) => {
      const r = await fetch(name);
      if (!r.ok) throw Error('Не загружен ' + name);
      files[name.split('.')[0]] = name.endsWith('.json') ? await r.json() : await r.text();
    }),
  );
  const { course, practice, shop, extra, experiment } = files;
  const lessons = [...course.flatMap((s) => s.lessons), ...practice.flat(), ...files.sqlbank.flat()];
  const seeds = [shop, shop + '\n' + extra, experiment, shop + '\n' + files.edges].map((text) => {
    const db = new SQL.Database();
    try {
      db.run(text);
      return db.export();
    } finally {
      db.close();
    }
  });
  return { SQL, files, lessons, seeds };
})();
const fail = (m) => {
  throw Error(m);
};
function run(db, sql, mode = 'internal', steps, audit) {
  if (!sql.trim() || sql.length > 64000 || sql.includes('\x00')) fail('Введите SQL-запрос длиной до 64 000 символов.');
  let grid,
    count = 0,
    size = 0,
    offset = 0;
  const initial = db.exec('SELECT total_changes()')[0].values[0][0];
  for (const st of db.iterateStatements(sql)) {
    if (++count > 40) fail('Допускается до 40 команд.');
    const code = st.getSQL(),
      tokens = words(code);
    // Only unquote the known table and index names in the command prefix.
    // Keep string literals and comments out of all grading checks.
    const command = ['products', 'notes', 'index'].includes(mode)
      ? words(code.replace(/"(products|notes|orders|idx_customer_date)"|\[(products|notes|orders|idx_customer_date)\]|`(products|notes|orders|idx_customer_date)`/gi, ' $1$2$3 '))
      : tokens;
    if (mode !== 'internal') {
      if (/\b(ATTACH|DETACH|VACUUM|PRAGMA|LOAD_EXTENSION|WRITEFILE|READFILE|ZEROBLOB|RANDOMBLOB)\b/.test(tokens))
        fail('Команда недоступна в учебной базе.');
      if (mode === 'read' && (count > 1 || !/^ (SELECT|WITH) /.test(tokens))) fail('Используйте один SELECT или WITH.');
      if (
        mode === 'products' &&
        !/^ ((INSERT INTO|UPDATE|DELETE FROM) PRODUCTS |BEGIN |ROLLBACK |COMMIT |SAVEPOINT |RELEASE |SELECT )/.test(command)
      )
        fail('Изменяйте только таблицу products.');
      if (mode === 'notes' && !/^ CREATE TABLE (IF NOT EXISTS )?NOTES /.test(command)) fail('Создайте таблицу notes.');
      if (mode === 'index' && !/^ CREATE INDEX (IF NOT EXISTS )?IDX_CUSTOMER_DATE ON ORDERS /.test(command))
        fail('Нужен обычный индекс idx_customer_date для orders.');
    }
    const rows = [],
      cols = st.getColumnNames();
    let clipped = false;
    while (st.step()) {
      if (rows.length >= 600) {
        clipped = true;
        break;
      }
      const row = st.get().map((v) => (v instanceof Uint8Array ? 'BLOB · ' + v.length + ' Б' : v));
      size += JSON.stringify(row).length;
      if (size > 1500000) fail('Ограничьте результат с помощью LIMIT.');
      rows.push(row);
    }
    grid = { rows, cols, clipped, changes: 0 };
    if (audit) {
      audit.commands.push(words(code.replace(/"trial"|\[trial\]|`trial`/gi, ' trial ')));
      if (audit.trial)
        audit.trial.push(db.exec('SELECT price,stock FROM products WHERE id=3')[0]?.values[0] || []);
    }
    if (steps) trace(db, code, offset, grid, steps, tokens);
    offset += code.length;
  }
  if (!grid) fail('Введите SQL-запрос.');
  // SQLite does not allow BEGIN within an open transaction. Probe without
  // committing an unfinished learner script or changing the result.
  if (mode === 'products') {
    try { db.run('BEGIN'); }
    catch { fail('Транзакция осталась открытой. Добавьте COMMIT или ROLLBACK в конце скрипта.'); }
    db.run('ROLLBACK');
  }
  grid.changes = db.exec('SELECT total_changes()')[0].values[0][0] - initial;
  return grid;
}
const mask = (s) =>
  s.replace(/'(?:[^']|'')*'|"(?:[^"]|"")*"|\x60[^\x60]*\x60|\[[^\]]*\]|--[^\r\n]*|\/\*[\s\S]*?\*\//g, (m) =>
    ' '.repeat(m.length),
  );
const words = (s) =>
  ' ' +
  mask(s)
    .toUpperCase()
    .replace(/[^A-Z0-9_]+/g, ' ')
    .trim()
    .replaceAll('LEFT OUTER JOIN', 'LEFT JOIN') +
  ' ';
function mismatch(a, b, l) {
  if (a.clipped || a.rows.length !== b.rows.length)
    return 'Проверьте число строк. Ожидалось ' + b.rows.length + ', получено ' + a.rows.length + '.';
  if (a.cols.length !== b.cols.length) return 'Ожидается столбцов — ' + b.cols.length;
  if (l.names && a.cols.some((v, i) => l.exactNames ? v !== b.cols[i] : v.toLowerCase() !== b.cols[i].toLowerCase()))
    return 'Проверьте имена столбцов. Нужны ' + b.cols.join(', ');
  const keys = (g) =>
    g.rows.map((r) => JSON.stringify(r.map((x) => (typeof x === 'number' ? Number(x.toPrecision(13)) : x))));
  const x = keys(a),
    y = keys(b);
  if (x.every((k, i) => y[i] === k)) return '';
  x.sort();
  y.sort();
  return x.some((k, i) => y[i] !== k)
    ? 'Значения отличаются. Проверьте условия, расчёты и порядок столбцов.'
    : l.order
      ? 'Значения верны. Проверьте порядок строк.'
      : '';
}
function checkScript(l, tokens, audit) {
  if (l.singleGlob && tokens.trim().split(' ').filter(x => x === 'GLOB').length !== 1)
    return 'Объедините начальные буквы в одном шаблоне GLOB.';
  if (!audit) return '';
  const { commands, trial } = audit;
  if (l.repeatUpdate && commands.filter(x => x.startsWith(' UPDATE ')).length < 2)
    return 'Выполните UPDATE дважды в одном скрипте, чтобы проверить повторный запуск.';
  if (l.need?.includes('COMMIT') &&
      (!commands[0].startsWith(' BEGIN ') || !commands.at(-1).startsWith(' COMMIT ') ||
        commands.slice(1, -1).some(x => /^ (BEGIN|COMMIT) |^ ROLLBACK (?!TO |TRANSACTION TO )/.test(x))))
    return 'Выполните все изменения в одной транзакции от BEGIN до COMMIT.';
  if (l.trial) {
    const begin = commands.findIndex(x => x.startsWith(' SAVEPOINT TRIAL '));
    const undo = commands.findIndex(x => /^ ROLLBACK (TRANSACTION )?TO (SAVEPOINT )?TRIAL /.test(x));
    const end = commands.findIndex(x => /^ RELEASE (SAVEPOINT )?TRIAL /.test(x));
    const [price, stock] = trial[0];
    const restored = row => row?.[0] === price && row?.[1] === stock + 5;
    if (!restored(trial[begin]))
      return 'До SAVEPOINT trial увеличьте остаток товара 3 на 5, оставив исходную цену.';
    if (!(begin < undo && undo < end && restored(trial[undo]) &&
          trial.slice(begin + 1, undo).some(([p, s]) => p === 1 && s === stock + 5)))
      return 'После SAVEPOINT trial установите цену товара 3 в 1 рубль, затем выполните ROLLBACK TO trial и RELEASE trial.';
  }
  return '';
}
async function handle({ action, id, sql, order, example }) {
  const { SQL, files, lessons, seeds } = await ready;
  function withDB(index, fn) {
    const db = new SQL.Database(seeds[index]);
    try {
      db.run('PRAGMA foreign_keys=ON');
      return fn(db);
    } finally {
      db.close();
    }
  }
  const schema = (idx, names) =>
    withDB(idx, (db) =>
      names.map((name) => ({
        name,
        fields: run(db, 'PRAGMA table_info(' + name + ')').rows,
        sample: run(db, 'SELECT * FROM ' + name),
      })),
    );
  const { course, quiz, puzzles, practice, pandas } = files;
  if (action === 'boot')
    return {
      course,
      quiz,
      puzzles,
      practice,
      sqlbank: files.sqlbank,
      pandas,
      tables: schema(0, ['products', 'customers', 'orders', 'order_items']),
      experiment: schema(2, ['assignments', 'events']),
      engine: withDB(0, (db) => run(db, 'SELECT sqlite_version()').rows[0][0]),
    };
  if (action === 'puzzle') {
    const pieces = puzzles.flat()[id].pieces;
    const prefix = order.findIndex((n, i) => n !== i);
    if (order.length !== pieces.length || prefix >= 0) return { ok: false, prefix: prefix < 0 ? order.length : prefix };
    return { ok: true, grid: withDB(0, (db) => run(db, pieces.join('\n'), 'lab')) };
  }
  const start = performance.now(),
    l = lessons[id] || {},
    sample = action === 'example' || example,
    steps = [];
  const mode = sample || action === 'lab' || id === -1 ? 'lab' : l.access || 'read';
  function evaluate(text, idx = 0, audit) {
    return withDB(idx, (db) => {
      if (mode === 'read') db.run('PRAGMA query_only=ON');
      const g = run(db, text, mode, action === 'trace' ? steps : null, audit);
      if (sample && !g.cols.length)
        return run(
          db,
          /^\s*CREATE/i.test(text)
            ? "SELECT type,name,sql FROM sqlite_master WHERE name IN ('tags','idx_status_date')"
            : 'SELECT * FROM products ORDER BY id',
        );
      if (l.verify && !sample) {
        if (mode === 'index' && !run(db, "PRAGMA index_list('orders')").rows.some(
          r => r[1].toLowerCase() === 'idx_customer_date' && !r[2] && !r[4]))
          fail('Нужен обычный полный индекс для таблицы orders.');
        if (mode === 'notes' && run(db, 'SELECT * FROM notes LIMIT 1').rows.length)
          fail('Оставьте таблицу notes пустой.');
        const v = run(db, l.verify);
        v.changes = g.changes;
        return v;
      }
      return g;
    });
  }
  const startAudit = () => action === 'check' && mode === 'products'
    ? { commands: [], trial: l.trial ? [] : null } : null;
  const audit = startAudit();
  const grid = evaluate(
    sample ? l.example : action === 'expected' ? l.solution : sql,
    id === -2 || action === 'experiment' ? 2 : 0, audit,
  );
  const result = { grid, ms: Math.round(performance.now() - start) };
  if (action === 'trace') {
    if (!steps.length || steps.at(-1).grid !== grid)
      steps.push({ label: 'Итог', code: l.verify || sql, explain: 'Результат выполнения запроса.', grid });
    return { ...result, steps, notes: [] };
  }
  if (action === 'check') {
    const expected = evaluate(l.solution),
      tokens = words(sql).replaceAll('ROLLBACK TRANSACTION TO ', 'ROLLBACK TO '),
      missing = l.need?.find((w) => !tokens.includes(' ' + w + ' '));
    let feedback = missing ? 'Используйте ' + missing + ' в решении.' : mismatch(grid, expected, l);
    if (!feedback) feedback = checkScript(l, tokens, audit);
    for (const idx of [1, 3]) {
      if (feedback) break;
      const other = startAudit();
      try {
        if (mismatch(evaluate(sql, idx, other), evaluate(l.solution, idx), l))
          feedback = 'На другом наборе результат отличается. Проверьте границы, равные значения и повторы.';
        else feedback = checkScript(l, tokens, other);
      } catch {
        feedback = 'На другом наборе запрос не выполнился. Проверьте граничные случаи.';
      }
    }
    Object.assign(result, { expected, ok: !feedback, feedback });
  }
  return result;
}
onmessage = async ({ data: { job, id } }) => {
  try {
    postMessage({ id, result: await handle(job) });
  } catch (e) {
    const message=e.message||String(e);
    const tips=[
      [/no such column/i,'Сверьте имя столбца во вкладке «Таблицы». Для текста используйте одинарные кавычки.'],
      [/no such table/i,'Проверьте имя таблицы после FROM или JOIN.'],
      [/no such function/i,'Проверьте название функции и её доступность в SQLite.'],
      [/ambiguous column/i,'Укажите таблицу перед именем столбца, например orders.id.'],
      [/incomplete input/i,'Запрос не закончен. Проверьте скобки и последнюю часть выражения.'],
      [/misuse of aggregate/i,'Для фильтрации групп по итогам используйте HAVING.'],
      [/unique constraint/i,'Такой ключ уже есть. Проверьте уникальность номера.'],
      [/syntax error/i,'Проверьте запятые, кавычки и порядок команд рядом с указанным фрагментом.']
    ];
    const hint=tips.find(([pattern])=>pattern.test(message));
    postMessage({ id, error: hint ? hint[1]+' '+message : message });
  }
};

// Locate top-level clauses only. Nested queries and quoted text stay intact.
function trace(db, code, offset, grid, steps, tokens) {
  const clean = mask(code),
    parts = [];
  let depth = 0;
  for (const m of clean.matchAll(
    /\(|\)|\b(?:SELECT|FROM|(?:LEFT(?:\s+OUTER)?\s+|INNER\s+|CROSS\s+)?JOIN|WHERE|GROUP\s+BY|HAVING|ORDER\s+BY|LIMIT|UNION|EXCEPT|INTERSECT)\b/gi,
  )) {
    if (m[0] === '(') {
      depth++;
      continue;
    }
    if (m[0] === ')') {
      depth--;
      continue;
    }
    if (!depth) parts.push({ start: m.index, label: m[0].toUpperCase().replace(/\s+/g, ' ') });
  }
  const add = (label, explain, start, end, g) =>
    steps.push({ label, explain, grid: g, code: code.slice(start, end).trim(), focus: [offset + start, offset + end] });
  const select = parts.find((p) => p.label === 'SELECT'),
    from = parts.find((p) => p.label === 'FROM');
  const simple = select && from && parts.filter((p) => p.label === 'SELECT').length === 1 && /^ (SELECT|WITH) /.test(tokens);
  if (simple) {
    const prefix = code.slice(0, select.start);
    for (let i = parts.indexOf(from); i < parts.length; i++) {
      const { start, label } = parts[i],
        end = parts[i + 1]?.start ?? code.length;
      if (steps.length > 28) break;
      const raw = label === 'FROM' || label.endsWith('JOIN') || label === 'WHERE';
      const query = raw ? prefix + 'SELECT * ' + code.slice(from.start, end) : code.slice(0, end);
      const explain =
        label === 'FROM'
          ? 'Исходные строки таблицы.'
          : label.endsWith('JOIN')
            ? 'Соединяем строки по условию связи.'
            : {
                WHERE: 'Оставляем только строки, для которых условие истинно.',
                'GROUP BY': 'Собираем группы и вычисляем итоговые поля.',
                HAVING: 'Отбираем группы после вычисления агрегатов.',
                'ORDER BY': 'Располагаем строки в заданном порядке.',
                LIMIT: 'Ограничиваем число строк результата.',
              }[label];
      try {
        if (
          (label === 'ORDER BY' || label === 'LIMIT') &&
          ['FROM', 'WHERE', 'JOIN', 'LEFT JOIN'].includes(parts[i - 1].label)
        )
          add('SELECT', 'Вычисляем поля результата.', select.start, from.start, run(db, code.slice(0, start), 'read'));
        if (explain) add(label, explain, start, end, raw || end !== code.length ? run(db, query, 'read') : grid);
      } catch {
        /* An intermediate clause may depend on a later expression. */
      }
    }
  }
  if (steps.at(-1)?.grid === grid) return;
  if (select && grid.cols.length) {
    add('SELECT', 'Итоговые столбцы и строки запроса.', select.start, from?.start ?? code.length, grid);
  } else {
    const label = tokens.trim().split(' ')[0];
    let preview = grid;
    if (/\b(INSERT|UPDATE|DELETE|ROLLBACK)\b/.test(label)) {
      try {
        preview = run(db, 'SELECT * FROM products ORDER BY id');
      } catch {}
    }
    add(label, 'Состояние после выполнения команды.', 0, code.length, preview);
  }
}
