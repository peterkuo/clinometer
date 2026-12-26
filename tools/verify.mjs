import './history.test.mjs';
import { homeFiles } from './home.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import './level.test.mjs';
import { offlineHTML } from './offline.mjs';

const { messages, detectLanguage } = createRequire(import.meta.url)('../locales.js');
const read = file => readFileSync(file,'utf8').replaceAll('\r\n','\n');

test('18 languages, complete labels and primary language fallback', () => {
  assert.equal(Object.keys(messages).length,18);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]),lang);
    for (const field of Object.keys(messages.en)) assert.ok(t[field]?.trim(),lang+' '+field);
    for (const [,field] of read('index.html').matchAll(/data-(?:text|rich)="([^"]+)"/g)) assert.ok(t[field],field);
  }
  assert.equal(detectLanguage(['pl-PL','pt-BR']),'en');
  assert.equal(detectLanguage(['zh-Hant-CN']),'zh-TW');
  assert.equal(detectLanguage(['zh-Hans-HK']),'zh-CN');
  assert.equal(detectLanguage([], 'fr-CA'),'fr');
});

test('one portable file with same version and full license', () => {
  const html = read('offline.html');
  assert.equal(html,offlineHTML(),'Rebuild with node tools/offline.mjs');
  assert.ok(html.includes(read('LICENSE').trimEnd()));
  assert.ok(html.includes(read('version.js').trim()));
  const withoutDirectoryLink = html.replace(
    /<a id="moreApps" href="https:\/\/peterkuo\.github\.io\/webApps\/" target="_blank" rel="noopener noreferrer" data-text="moreApps"><\/a>/,
    ''
  );
  assert.doesNotMatch(withoutDirectoryLink, /(?:href|src)\s*=|goatcounter|google-site-verification/i);
  assert.doesNotMatch(read('style.css'),/@import\b|url\(/i);
  assert.match(read('index.html'), /href="\.\/offline.html" download=/);
});

test('keyboard shortcuts trigger the download link', () => {
  let keydown, calls = 0;
  runInNewContext(read('download.js'), {document:{
    addEventListener(type,fn) { if (type==='keydown') keydown=fn; },
    getElementById(id) { assert.equal(id,'offline');return {click(){calls++;}}; }
  }});
  for (const [ctrlKey,metaKey] of [[false,true],[true,false],[false,false]]) {
    keydown({ctrlKey,metaKey,key:'s',cancelable:true,preventDefault(){}});
  }
  assert.equal(calls,2);
});

test('cache and home screen assets are local', () => {
  const files = new Set();
  const self = {registration:{scope:'https://example.org/project/'},addEventListener(){}};
  runInNewContext(read('sw.js')+'\nfor (const f of files) seen.add(f);',
    { self, seen:files, importScripts(){}, RELEASE:'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [,url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) assert.ok(files.has(url),url);
  const manifest=JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.scope,'./');
  assert.equal(manifest.start_url,'./');
  for (const icon of manifest.icons) assert.ok(files.has(icon.src), icon.src);
});

test('cache upgrades are confined to the current app scope', async () => {
  const scope = 'https://example.org/clinometer/';
  const handlers = {};
  const removed = [];
  const self = {registration:{scope},clients:{claim(){}},addEventListener(type,fn){ handlers[type]=fn; }};
  const old = 'webapp:'+scope+':v001';
  const current = 'webapp:'+scope+':manual';
  const caches = {
    keys: async () => [old, current, 'webapp:https://example.org/other/:v001'],
    delete: async key => removed.push(key)
  };
  runInNewContext(read('sw.js'),{ self, caches, importScripts(){}, RELEASE:'v002' });
  let done;
  handlers.activate({waitUntil(task){ done=task; }});
  await done;
  assert.deepEqual(removed,[old]);
});

test('Pages canonical, alternate URLs and sitemap cover automatic and all languages', () => {
  const root = 'https://peterkuo.github.io/clinometer/';
  const urls = {'x-default':root};
  for (const lang of Object.keys(messages)) urls[lang] = root+'?lang='+lang;
  const html = read('index.html');
  assert.ok(html.includes('<link rel="canonical" href="'+root+'">'));
  const links = [...html.matchAll(/rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)];
  assert.equal(links.length,19);
  assert.deepEqual(Object.fromEntries(links.map(m=>m.slice(1))), urls);
  const entries = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
  assert.deepEqual(entries.sort(),Object.values(urls).sort());
  assert.ok(!read('offline.html').includes(root));
});

test('opening and worker replacement keep the installed release until a manual request', async () => {
  const events = {}, calls = [], replies = [];
  let online = 2, installed = 2;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const cache = {
    match:async () => version(installed),
    addAll:async requests => {
      calls.push('install');
      assert.ok(requests.length > 5);
      if (online === 4) throw Error('incomplete download');
      installed = online;
    }
  };
  const self = {registration:{scope:'https://example.org/app/'},
    addEventListener(type, fn) { events[type] = fn; }, skipWaiting(){}, clients:{claim(){}}};
  runInNewContext(read('sw.js'), {self, Request:class {},
    caches:{open:async () => cache, keys:async () => ['webapp:https://example.org/other/:manual']},
    fetch:async url => { calls.push(url); return version(online); }});
  let ready;
  const event = {waitUntil(p) { ready = p; }, ports:[{postMessage:n => replies.push(n)}]};
  for (const stage of ['install','activate']) {
    events[stage](event);
    await ready;
  }
  assert.deepEqual(calls, []);
  for (online of [2,3,4]) {
    events.message({...event, data:'check-and-update'});
    await ready;
  }
  assert.deepEqual(calls,['./version.js','./version.js','install','./version.js','install']);
  assert.deepEqual(replies,[2,3,null]);
  assert.equal(installed,3);
});

test('Help offers manual installation only on the hosted page', () => {
  const page = read('index.html');
  const offline = read('offline.html');
  assert.match(page, /id="update".*data-text="checkUpdate"/);
  assert.equal(messages['zh-TW'].checkUpdate, '檢查更新並安裝');
  assert.match(offline, /data-text="fixedVersion"/);
  assert.doesNotMatch(offline, /id="update"|serviceWorker/);
});

test('all localized install files match the directory and are cached', () => {
  const worker = read('sw.js');
  for (const [file, contents] of Object.entries(homeFiles())) {
    assert.equal(read(file), contents, file);
    assert.ok(worker.includes("'./" + file + "'"), file);
  }
});

test('browser launches advance independently from installed windows, including offline retries',async()=>{
  const scope='https://example.org/app/';
  const events={}, state={manual:1,browser:1};
  let online=2, checks=0, broken=false;
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key=>({
      match:async()=>version(state[mode(key)]),
      addAll:async()=>{if(broken)throw Error('offline');state[mode(key)]=online;}
    }),
    match:async(file,{cacheName})=>new Response('<head></head><script src="./app.js"></script>'+state[mode(cacheName)])
  };
  const self={registration:{scope},addEventListener(k,fn){events[k]=fn;}};
  runInNewContext(read('sw.js'),{self,caches,Request:class {}, Response,URL,setTimeout,clearTimeout,
    fetch:async()=>{checks++;return version(online);}});
  async function open(search){
    let result;
    events.fetch({request:{url:scope+search,mode:'navigate',method:'GET'},respondWith(p){result=p;}});
    return (await result).text();
  }
  assert.match(await open('?lang=ja'),/navigator.standalone/);
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,0);
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,1);
  online=3;broken=true;
  assert.match(await open('?__launch=browser'),/__assets=browser.*2$/);
  assert.equal(checks,2);
  broken=false;
  assert.match(await open('?__launch=installed'),/__assets=installed.*1$/);
  assert.equal(checks,2);
  assert.match(await open('?__launch=browser'),/__assets=browser.*3$/);
  assert.deepEqual(state,{manual:1,browser:3});
});

test('one public GoatCounter visit, isolated from private URLs and offline use', () => {
  const entry = 'https://peterkuo.github.io/clinometer/';
  const code = read('site.js').split('// Count public page visits only.')[1].split('// End page count.')[0];
  function simulate(url, online = true, frame = false) {
    const hits = [], handlers = new Set();
    const document = {
      visibilityState: 'hidden', title: 'private',
      addEventListener: (_, fn) => handlers.add(fn),
      removeEventListener: (_, fn) => handlers.delete(fn)
    };
    const self = {};
    runInNewContext(code.slice(code.indexOf('\n')), {
      location:new URL(url), navigator:{onLine:online}, window:{self,top:frame ? {} : self},
      document, fetch:(u,options) => { hits.push([new URL(u),options]); return Promise.reject(Error('blocked')); }
    });
    assert.equal(hits.length,0);
    document.visibilityState = 'visible';
    for (let i=0; i<2; i++) for (const fn of handlers) fn();
    return hits;
  }
  for (const suffix of ['?lang=ja&room=private#private','index.html']) {
    const hits = simulate(entry+suffix);
    assert.equal(hits.length,1);
    const [[u,options]] = hits;
    assert.equal(u.origin+u.pathname,'https://taione.goatcounter.com/count');
    assert.deepEqual([...u.searchParams.keys()],['p','t','rnd']);
    assert.equal(u.searchParams.get('p'),'/clinometer/');
    assert.equal(u.searchParams.get('t'),'clinometer');
    assert.equal(options.credentials,'omit');
    assert.equal(options.referrerPolicy,'origin');
  }
  for (const addr of ['file:///clinometer/index.html','http://localhost/clinometer/',
    'https://example.org/clinometer/',entry+'other.html',entry+'offline.html',entry+'nested/']) {
    assert.equal(simulate(addr).length,0);
  }
  assert.equal(simulate(entry,false).length,0);
  assert.equal(simulate(entry,true,true).length,0);
});

test('R042 plain-text byline and Help bottom directory link across 18 languages', () => {
  const moreAppsTag = '<a id="moreApps" href="https://peterkuo.github.io/webApps/" target="_blank" rel="noopener noreferrer" data-text="moreApps"></a>';
  for (const file of ['index.html', 'offline.html']) {
    const html = read(file);
    assert.match(html, /<span class="release" dir="ltr"><small id="version"><\/small> <span class="byline">by TaiOne<\/span><\/span>/, file);
    assert.equal(html.split(moreAppsTag).length - 1, 1, file);
  }
  for (const [lang, t] of Object.entries(messages)) {
    assert.ok(t.moreApps?.includes('TaiOne') && t.moreApps.includes('↗'), lang + ' moreApps');
    assert.ok(t.moreAppsLabel?.includes('TaiOne'), lang + ' moreAppsLabel');
  }
});

test('download.js retries binding after webapp-cache-ready on first uncontrolled visit', async () => {
  const link = {href:'https://example.org/clinometer/offline.html', addEventListener(){}};
  const listeners = new Map();
  let calls = 0;
  runInNewContext(read('download.js'), {
    RELEASE: 'v011',
    installedMode: false,
    document: {
      getElementById: id => id === 'offline' ? link : null,
      addEventListener(){}
    },
    window: { caches: true, addEventListener: (type, fn) => listeners.set(type, fn) },
    navigator: { serviceWorker: { ready: Promise.resolve({scope:'https://example.org/clinometer/'}) } },
    caches: {
      match: async () => {
        calls++;
        if (calls === 1) return undefined;
        return {
          ok: true,
          blob: async () => ({ text: async () => "const RELEASE = 'v011';" })
        };
      }
    },
    URL: { createObjectURL: () => 'blob:https://example.org/v011' }
  });
  await new Promise(r => setTimeout(r, 10));
  assert.equal(link.href, 'https://example.org/clinometer/offline.html');
  assert.equal(calls, 1);
  await listeners.get('webapp-cache-ready')();
  assert.equal(link.href, 'blob:https://example.org/v011');
  assert.equal(calls, 2);
});

test('service worker acknowledges prime-browser after caching completes', async () => {
  const events = {}, replies = [];
  const version = new Response("const RELEASE = 'v011';");
  const cache = { match: async () => version, addAll: async () => {} };
  const self = {registration:{scope:'https://example.org/app/'}, addEventListener(k,fn){events[k]=fn;}};
  runInNewContext(read('sw.js'), {self, caches:{open:async()=>cache}, Request:class{}});
  let done;
  events.message({
    data:'prime-browser',
    ports:[{postMessage:v => replies.push(v)}],
    waitUntil(p){ done=p; }
  });
  await done;
  assert.deepEqual(replies,[true]);
});

test('R053 share button at top of Help, R034 bold paragraphs, and R037 from=webApps browser routing', async () => {
  const page = read('index.html'), offline = read('offline.html');
  assert.match(page, /<dialog\b[\s\S]*?<form method="dialog">[\s\S]*?id="share"[\s\S]*?class="guide-body"/);
  assert.doesNotMatch(offline, /id="share"/);
  for (const [lang, t] of Object.entries(messages)) {
    for (const k of ['share','shareCopied','shareFailed']) assert.ok(t[k]?.trim(), lang + ' ' + k);
    for (const k of ['usage','usageControls','limits']) assert.match(t[k], /\*\*[^*]+\*\*/, lang + ' ' + k);
  }
  const scope = 'https://example.org/app/';
  const events = {}, state = {manual:1, browser:1};
  const version = n => new Response("const RELEASE = 'v00" + n + "';");
  const mode = key => key.split(':').at(-1);
  const caches = {
    open: async key => ({
      match: async () => version(state[mode(key)]),
      addAll: async () => { state[mode(key)] = 2; }
    }),
    match: async (file, {cacheName}) => new Response('<head></head>' + state[mode(cacheName)])
  };
  const self = {registration:{scope}, addEventListener(k,fn){events[k]=fn;}};
  runInNewContext(read('sw.js'), {self, caches, Request:class{}, Response, URL, setTimeout, clearTimeout,
    fetch: async () => version(2)});
  let res;
  events.fetch({request:{url:scope+'?from=webApps&lang=zh-TW', mode:'navigate', method:'GET'}, respondWith(p){res=p;}});
  assert.match(await (await res).text(), /2$/);
  assert.deepEqual(state, {manual:1, browser:2});
});

test('R2 baseline: design tokens, reduced motion, OG tags, toast, ? shortcut, error guard and schemaVersion storage', () => {
  const html = read('index.html'), css = read('style.css'), app = read('app.js'), offline = read('offline.html');
  for (const token of ['--bg:', '--surface:', '--ink:', '--accent:', '--line:', '--radius:', '--tap-min: 44px']) {
    assert.ok(css.includes(token), 'missing token ' + token);
  }
  assert.match(css, /@media\s*\(\s*prefers-reduced-motion:\s*reduce\s*\)/);
  assert.match(css, /\.toast\s*\{[^}]*position:\s*fixed/);
  for (const prop of ['og:type', 'og:title', 'og:description', 'og:url', 'og:image']) {
    assert.match(html, new RegExp('property="' + prop + '"'), prop);
  }
  assert.doesNotMatch(offline, /property="og:(?:url|image)"/);
  assert.match(app, /event\.key === '\?'/);
  assert.match(app, /window\.addEventListener\('error'/);
  assert.match(app, /window\.addEventListener\('unhandledrejection'/);
  assert.match(html, /id="crashGuard"[^>]*role="alert"[^>]*hidden/);
  assert.match(offline, /id="crashGuard"[^>]*role="alert"[^>]*hidden/);
  assert.match(app, /STORAGE_SCHEMA\s*=\s*1/);
  // Verify readSavedLanguage handles schema v1, legacy plain string, corrupt JSON and throwing storage.
  const start = app.indexOf('function readSavedLanguage()');
  const end = app.indexOf('\nconst language =');
  assert.ok(start > 0 && end > start, 'storage helpers missing');
  const helperCode = app.slice(start, end) + '\n({readSavedLanguage, writeSavedLanguage})';
  const makeReader = storage => runInNewContext(helperCode, {
    storageKey: 'webClinometer.language',
    STORAGE_SCHEMA: 1,
    matchLanguage: v => (v === 'ja' || v === 'zh-TW') ? v : null,
    localStorage: storage
  });
  const store = new Map();
  const api = makeReader({
    getItem: k => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
    removeItem: k => store.delete(k)
  });
  api.writeSavedLanguage('ja');
  assert.deepEqual(JSON.parse(store.get('webClinometer.language')), { schemaVersion: 1, language: 'ja' });
  assert.equal(api.readSavedLanguage(), 'ja');
  store.set('webClinometer.language', 'zh-TW');
  assert.equal(api.readSavedLanguage(), 'zh-TW');
  store.set('webClinometer.language', '{corrupt-json');
  assert.equal(api.readSavedLanguage(), null);
  store.set('webClinometer.language', '{"schemaVersion":99,"language":"ja"}');
  assert.equal(api.readSavedLanguage(), null);
  api.writeSavedLanguage(null);
  assert.equal(store.has('webClinometer.language'), false);
  const throwingApi = makeReader({
    getItem() { throw Error('denied'); },
    setItem() { throw Error('quota'); },
    removeItem() { throw Error('denied'); }
  });
  assert.equal(throwingApi.readSavedLanguage(), null);
  assert.doesNotThrow(() => throwingApi.writeSavedLanguage('ja'));
});

test('v014 REVIEW fixes: reference clear debounce + toast, unified tokens, localized header, demo edge & % slope', () => {
  const html = read('index.html'), css = read('style.css'), app = read('app.js'), offline = read('offline.html');
  assert.match(html, /<strong id="appTitle">Bubble level<\/strong>/);
  assert.match(html, /id="toast"[^>]*class="toast"/);
  assert.match(offline, /id="toast"[^>]*class="toast"/);
  assert.match(html, /<details id="installGuide">/);
  assert.match(html, /id="demoMode"[^>]*hidden/);
  assert.match(html, /id="value"[^>]*role="button"/);
  assert.doesNotMatch(css, /#206150|#194f41/);
  assert.match(css, /header strong\s*\{[^}]*white-space:\s*nowrap/);
  assert.match(css, /#share\s*\{[^}]*border:\s*1px solid var\(--line\)/);
  assert.match(app, /REF_CLEAR_MS\s*=\s*1200/);
  assert.match(app, /showToast\('zeroCleared'\)/);
  assert.match(app, /function formatReading\(degrees\)/);
  for (const [lang, t] of Object.entries(messages)) {
    for (const k of ['zeroCleared', 'installTitle', 'unitToggle', 'simEdge', 'simFlat']) {
      assert.ok(t[k]?.trim(), lang + ' ' + k);
    }
  }
});
