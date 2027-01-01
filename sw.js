const version='sql-orbit-5d5002338fa22a'
const assets=[
  "ab.js",
  "academy.css",
  "academy.js",
  "analysis.png",
  "app.js",
  "apple.png",
  "checkpoints.js",
  "course.json",
  "edges.sql",
  "engine.js",
  "experiment.sql",
  "experiments.js",
  "explore.js",
  "extra.sql",
  "filter.png",
  "flow.css",
  "flow.js",
  "icon-192.png",
  "icon.png",
  "icons.js",
  "index.html",
  "lesson.js",
  "links.png",
  "manifest.webmanifest",
  "mobile.css",
  "mobile.js",
  "orbit.png",
  "pandas.js",
  "pandas.json",
  "practice.json",
  "puzzles.json",
  "py/numpy-2.0.2-cp312-cp312-pyodide_2024_0_wasm32.whl",
  "py/pandas-2.2.3-cp312-cp312-pyodide_2024_0_wasm32.whl",
  "py/pyodide-lock.json",
  "py/pyodide.asm.js",
  "py/pyodide.asm.wasm",
  "py/pyodide.js",
  "py/python_dateutil-2.9.0.post0-py2.py3-none-any.whl",
  "py/python_stdlib.zip",
  "py/pytz-2024.1-py2.py3-none-any.whl",
  "py/six-1.16.0-py2.py3-none-any.whl",
  "py/sqlite3-1.0.0-cp312-cp312-pyodide_2024_0_wasm32.whl",
  "python-worker.js",
  "quiz.json",
  "runner.py",
  "shop.sql",
  "simulator.js",
  "sql-wasm.js",
  "sql-wasm.wasm",
  "sqlbank.json",
  "style.css",
  "touch-31.png",
  "trace.css",
  "trace.js",
  "train.css",
  "train.js",
  "visuals.css",
  "visuals.js"
]
self.addEventListener('message',event=>{
 if(event.data?.type==='ORBIT_ACTIVATE')event.waitUntil(self.skipWaiting())
})
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(version)
 await cache.addAll(assets.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})))
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('sql-orbit-')&&key!==version)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url)
 if(!url.href.startsWith(self.registration.scope)||event.request.method!=='GET')return
 event.respondWith((async()=>{
 const cache=await caches.open(version)
 return await cache.match(event.request.mode==='navigate'?'index.html':event.request,{ignoreSearch:true})||fetch(event.request)
 })())
})
