// Run with Node 22+. Use Chromium's DevTools pipe directly, without an npm install.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {homedir, tmpdir} from 'node:os';
import {basename, join} from 'node:path';

const read = name => readFileSync(new URL(name, import.meta.url),'utf8');
const page = read('index.html');
const scripts = html => [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(m => basename(m[1]));
const styles = html => [...html.matchAll(/<link\b[^>]*\bhref="([^"]+\.css)"/g)].map(m => basename(m[1]));
const app = read('../../ui/index.html');
assert.deepEqual(scripts(page).filter(s => !['data.js','fixtures.js'].includes(s)), scripts(app));
assert.deepEqual(styles(page), styles(app));
const {csp} = JSON.parse(read('../../tauri.conf.json')).app.security;
assert.ok(page.includes('<meta http-equiv="Content-Security-Policy" content="'+csp+'">'), 'CSP distinta de producción');

function cachedShell() {
  const cache = join(homedir(),'Library/Caches/ms-playwright');
  if (!existsSync(cache)) return;
  const shells = readdirSync(cache).filter(d => /^chromium_headless_shell-\d+$/.test(d));
  for (const dir of shells.sort((a,b) => b.localeCompare(a,'en',{numeric:true}))) {
    for (const folder of readdirSync(join(cache,dir))) {
      const path = join(cache,dir,folder,'chrome-headless-shell');
      if (existsSync(path)) return path;
    }
  }
}
const binary = process.env.CHROME || cachedShell();
if (!binary) {
  console.log('SKIP preview · No se encontró chrome-headless-shell en ~/Library/Caches/ms-playwright. Indicá el ejecutable con CHROME.');
  process.exit(0);
}

const temp = mkdtempSync(join(tmpdir(),'miyuki-preview-'));
const shots = process.env.MIYUKI_PREVIEW_SHOTS === '1';
if (shots) console.log('Capturas en',temp);
const child = spawn(binary,['--remote-debugging-pipe','--user-data-dir='+join(temp,'profile'),
  '--disable-background-networking','--disable-gpu','--no-first-run','about:blank'],
  {stdio:['ignore','ignore','inherit','pipe','pipe']});
const pending = new Map(), errors = [];
let closing = false;
const cleanup = () => rmSync(shots ? join(temp,'profile') : temp,{recursive:true,force:true});
const fail = message => { console.error(message); closing = true; child.kill(); cleanup(); process.exit(1); };
child.on('error', error => fail('No se pudo abrir Chromium: '+error.message));
child.on('exit', (code,signal) => {
  if (!closing) fail('Chromium terminó antes de tiempo ('+(signal || code)+')');
});
let id = 0, buffer = '', sessionId, onLoad;
child.stdio[4].setEncoding('utf8').on('data', chunk => {
  const messages = (buffer+chunk).split('\0');
  buffer = messages.pop();
  for (const line of messages) {
    const {id,method,params,result,error} = JSON.parse(line);
    if (pending.has(id)) {
      const {resolve,reject} = pending.get(id);
      pending.delete(id);
      if (error) reject(Error(error.message));
      else resolve(result);
    }
    if (method === 'Page.loadEventFired') onLoad?.();
    if (method === 'Runtime.exceptionThrown') errors.push(params.exceptionDetails.exception?.description || params.exceptionDetails.text);
    if (method === 'Log.entryAdded' && params.entry.source === 'security') errors.push(params.entry.text);
  }
});
function send(method, params = {}) {
  return new Promise((resolve,reject) => {
    pending.set(++id,{resolve,reject});
    child.stdio[3].write(JSON.stringify({method,params,id,sessionId})+'\0');
  });
}
async function js(expression) {
  const {result,exceptionDetails} = await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
  if (exceptionDetails) throw Error(exceptionDetails.exception?.description || exceptionDetails.text);
  return result.value;
}
async function navigate() {
  const loaded = new Promise(resolve => { onLoad = resolve; });
  await send('Page.navigate',{url:new URL('index.html',import.meta.url).href});
  await loaded;
  assert.deepEqual(errors,[]);
}
const media = value => send('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value}]});
const frame = () => js('new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(true))))');
async function key(key, code, modifiers = 0) {
  for (const type of ['rawKeyDown','keyUp']) {
    await send('Input.dispatchKeyEvent',{type,key,code:key,windowsVirtualKeyCode:code,modifiers});
  }
}
async function keyboard() {
  await js("document.querySelector('.given-code .CodeMirror').CodeMirror.focus()");
  await key('Tab',9);
  assert.equal(await js('document.activeElement.id'),'tab-solution','Tab desde el código dado');
  await key('Tab',9,8);
  assert.ok(await js("!!document.activeElement.closest('.given-code')"),'Mayús+Tab vuelve al código dado');
  await key('Tab',9,8);
  assert.ok(await js("document.activeElement.matches('.statement')"),'Mayús+Tab sale del código dado');
  await js('editor.focus()');
  await key('Tab',9,8);
  assert.equal(await js('document.activeElement.id'),'runner','Mayús+Tab sale de la solución');
  await js('editor.focus()');
  await key('Escape',27);
  assert.equal(await js('document.activeElement.id'),'submit','Esc sale de la solución');
}

const states = [
  ['library','.hero .next'], ['book','.hero h2 button','.book'],
  ['chapter','[data-chapter="301"]','.topic.active'], ['reading','.topic-name[data-ex="5701"]','.article .final-heading'],
  ['choice','.article [data-action=read]','.option input'], ['failed','.option input','#submit','#result h2.fail'],
  ['passed','input[value="cura :: Eq a => a -> [a] -> [a]"]','#submit','#result h2.pass'],
  ['code','[data-action=next]','.given-code .CodeMirror'], ['console','[data-tab=console-tab]','#query'],
  ['multi','[data-ex="5704"]','.option input[type=checkbox]'], ['closing','[data-action=next]','.chapter.stack'],
  ['setup','.sim-block [data-action=exam-setup]','#exam-start:enabled'],
  ['exam','#exam-start','.exam-question .option'],
  ['warning','.nav-item[data-id="2"]','#timer[data-urgency="5"] #urgency'],
  ['examMulti','.nav-item[data-id="3"]','input[name=exam-choice][type=checkbox]'],
  ['examNote','.nav-item[data-id="6"]','#exam-note'],
  ['confirm','#header [data-action=exam-confirm]','dialog[open] li'],
  ['grading','dialog [data-action=exam-submit]','.grading.stopped #grade-retry'],
  ['result','#grade-retry','.score-card .total'],
  ['review','.review-row[data-id="5"]','.review-detail .language-wollok'],
  ['rubric','.review-detail [data-action=exam-review]','.self-check input'],
  ['assessed','.self-check input','[data-action=exam-assess]','.review-detail [data-action=exam-result]','.score-card .pass'],
  ['history','main [data-action=book]','.attempt']
];
async function flow(width,height,color,scale) {
  const size = width+'x'+height+'-'+color;
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:scale,mobile:false});
  await media(color);
  await navigate();
  for (const [name,...actions] of states) {
    const expected = actions.pop(), label = size+'-'+name;
    for (const selector of actions) await js('document.querySelector('+JSON.stringify(selector)+').click()');
    if (name === 'exam') await js('activeExam.endsAt = Date.now()+9000000; tickExam(activeExam)');
    if (name === 'warning') await js('activeExam.endsAt = Date.now()+300000; tickExam(activeExam)');
    await frame();
    const result = await js(`(() => {
      const elements = document.querySelectorAll('html, body, #header, #main, .workspace, .workbench, .statement, .article, .hero, .steps, .test-dock, .setup, .exam-shell, .exam-scroll, .exam-question, .exam-footer, .grading, .score-card, .review-list, .review-detail, .history, .self-check');
      return {
        theme:document.documentElement.dataset.theme,
        visible:!!document.querySelector(${JSON.stringify(expected)})?.getClientRects().length,
        notice:document.getElementById('notice').textContent,
        overflow:[...elements].filter(e => e.scrollWidth > e.clientWidth ||
          e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1)
          .map(e => [e.id || e.className || e.tagName,e.scrollWidth,e.clientWidth])
      };
    })()`);
    if (shots) {
      const {data} = await send('Page.captureScreenshot',{format:'png'});
      writeFileSync(join(temp,label+'.png'),Buffer.from(data,'base64'));
    }
    assert.deepEqual(errors,[],label);
    assert.deepEqual(result,{theme:color,visible:true,notice:'',overflow:[]},label);
    if (name === 'warning') {
      assert.ok(await js(`$('urgency').innerText === 'Últimos 5 min' && $('urgency').getBoundingClientRect().right <= innerWidth &&
        $('exam-status').textContent.includes('5 min') && editor.getWrapperElement().clientHeight > 100`),label);
    }
    if (name === 'result') assert.equal(await js("main.querySelector('.total').innerText"),'7,16',label);
    if (name === 'assessed') assert.equal(await js("main.querySelector('.total').innerText"),'7,66',label);
    if (name === 'code') {
      if (scale === 1) await keyboard();
      await js(read('editor.js'));
    }
  }
  console.log('OK',size,states.length,'pantallas');
}

const timer = setTimeout(() => fail('Tiempo agotado en el preview'),90000);
try {
  const {targetId} = await send('Target.createTarget',{url:'about:blank'});
  ({sessionId} = await send('Target.attachToTarget',{targetId,flatten:true}));
  for (const domain of ['Runtime','Page','Log']) await send(domain+'.enable');
  await send('Page.bringToFront');
  for (const color of ['light','dark']) {
    await flow(420,460,color,1);
    // A zoomed 1120×760 WebView has proportionally fewer CSS pixels.
    for (const zoom of [1,1.25,1.5,1.75,2]) {
      await flow(Math.floor(1120/zoom),Math.floor(760/zoom),color,zoom);
    }
  }
  await js("document.querySelector('#theme').click()");
  await navigate();
  assert.equal(await js('document.documentElement.dataset.theme'),'light');
  await media('light'); await frame();
  await media('dark'); await frame();
  assert.equal(await js('document.documentElement.dataset.theme'),'light');
  await js(`settings(); $('theme-mode').value='system'; $('theme-mode').dispatchEvent(new Event('change',{bubbles:true})); panel.close()`);
  assert.equal(await js('document.documentElement.dataset.theme'),'dark');
  await media('light'); await frame();
  assert.equal(await js('document.documentElement.dataset.theme'),'light');
  await send('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value:'active'}]});
  await frame();
  assert.ok(await js("matchMedia('(forced-colors: active)').matches"));
  await js(read('checks.js'));
  await frame();
  assert.deepEqual(errors,[]);
  // An ordinary guide with many steps must not push the workbench off a wide window.
  await send('Emulation.setEmulatedMedia',{features:[]});
  for (const width of [1120,960]) {
    await send('Emulation.setDeviceMetricsOverride',{width,height:760,deviceScaleFactor:1,mobile:false});
    await navigate();
    const wide = await js(`(async () => {
      const guide = catalog.book.guides.find(g => g.id === 57);
      guide.paradigm = null;
      const base = catalog.book.exercises.find(e => e.id === 5703);
      for (let n = 5; n <= 20; n++) catalog.book.exercises.push({...base,id:5700+n,number:n,name:'Ejercicio '+n});
      await perform('exercise',5703);
      return {page:document.scrollingElement.scrollWidth, main:main.scrollWidth,
        submit:Math.round(document.getElementById('submit').getBoundingClientRect().right)};
    })()`);
    assert.ok(wide.page <= width && wide.main <= width && wide.submit <= width,
      'Guía larga a '+width+' px: '+JSON.stringify(wide));
  }
  assert.deepEqual(errors,[]);
  console.log('OK tema, teclado, borradores, navegación, evaluadores, consola, editores y simulacro');
} finally {
  closing = true;
  clearTimeout(timer);
  child.kill();
  if (child.exitCode === null && !child.signalCode) await new Promise(resolve => child.once('exit',resolve));
  cleanup();
}
