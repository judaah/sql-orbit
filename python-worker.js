importScripts('py/pyodide.js');
const ready = (async () => {
  const py = await loadPyodide({ indexURL: new URL('py/', location.href).href });
  await Promise.all([
    py.loadPackage(['sqlite3', 'pandas']),
    ...['runner.py', 'pandas.json', 'shop.sql', 'extra.sql', 'experiment.sql'].map(async (f) => {
      const res = await fetch(f);
      if (!res.ok) throw Error(f);
      py.FS.writeFile(f, await res.text());
    }),
  ]);
  py.runPython('import runner, json');
  return py;
})();
onmessage = async ({ data: { id, job } }) => {
  try {
    const py = await ready;
    py.globals.set('request_text', JSON.stringify(job));
    const result = JSON.parse(
      py.runPython('json.dumps(runner.handle(json.loads(request_text)),ensure_ascii=False,allow_nan=False)'),
    );
    postMessage({ id, result });
  } catch (e) {
    postMessage({ id, error: e.message.split('\n').filter(Boolean).at(-1).replace('runner.LessonError: ', '') });
  }
};
