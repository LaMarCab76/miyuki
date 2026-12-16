'use strict';

const invoke = (command, args = {}) => window.__TAURI__.core.invoke(command, args);
const $ = id => document.getElementById(id);
const main = $('main'), panel = $('panel');
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
})[char]);
const levels = {facil:'Fácil', parcial:'Parcial', final:'Final'};
const paradigms = {
  funcional: {art:1, language:'Haskell'}, logico: {art:2, language:'Prolog'},
  objetos: {art:3, language:'Wollok'}, entre: {art:4, language:'Integración'}
};
const levelOf = e => e.kind === 'Reading' ? 'Teoría' : levels[e.level];
const draftKey = (scope, id) => JSON.stringify(['miyuki-draft', scope, id]);
let catalog, current;
let writes = Promise.resolve();
// When the page or a result was last drawn: see the double-click guard in app.js.
let rendered = 0;

function useOverview(data) {
  catalog = {...data, failed:new Set(data.failed)};
  // Never overwrite a newer local draft, or revive the old one after a reset.
  for (const [old, target] of Object.entries(data.moved)) {
    const from = draftKey(data.scope, Number(old)), to = draftKey(data.scope, target);
    const draft = localStorage.getItem(from);
    if (draft === null) continue;
    const untouched = !Object.hasOwn(data.progress,target) || data.unchanged_copies?.[old] === target;
    if (untouched && localStorage.getItem(to) === null) localStorage.setItem(to, draft);
    localStorage.removeItem(from);
  }
}

const guideOf = id => catalog.book.guides.find(g => g.id === id);
const chapterOf = id => catalog.book.chapters.find(c => c.id === id);
const guidesOf = chapter => catalog.book.guides.filter(g => g.chapter_id === chapter.id);
const entries = guide => catalog.book.exercises.filter(e => e.guide === guide.id);
function ordinaryEntries() {
  const guides = new Set(catalog.book.guides.filter(g => !g.paradigm).map(g => g.id));
  return catalog.book.exercises.filter(e => guides.has(e.guide));
}
function chapterEntries(chapter) {
  const guides = new Set(guidesOf(chapter).map(g => g.id));
  return catalog.book.exercises.filter(e => guides.has(e.guide));
}
const solved = e => catalog.progress[e.id];
const done = list => list.filter(solved).length;
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function pending(list, from = catalog.last, skip) {
  const start = from == null ? 0 : Math.max(0, list.findIndex(e => e.id === Number(from)));
  return [...list.slice(start), ...list.slice(0, start)].find(e => !solved(e) && e.id !== skip);
}
function statusOf(e) {
  if (solved(e)) return e.kind === 'Reading' ? 'Leído' : 'Resuelto';
  if (catalog.failed.has(e.id)) return 'Incorrecto';
  return Object.hasOwn(catalog.progress, e.id) ? 'En curso' : 'Pendiente';
}
function stateMark(state) {
  const glyph = state === 'wrong' ? icon('close') : state === 'done' ? icon('check') :
    state === 'current' ? '<span class="dot"></span>' : '';
  return `<span class="state ${state}" aria-hidden="true">${glyph}</span>`;
}
function mark(e, active) {
  return stateMark(solved(e) ? 'done' : catalog.failed.has(e.id) ? 'wrong' : active ? 'current' : 'pending');
}
function meter(n, total, label) {
  if (!total) return '';
  return `<span class="track" role="meter" aria-valuemin="0" aria-valuenow="${n}" aria-valuemax="${total}"
    aria-label="${escape(label)}" aria-valuetext="${n} de ${total}"><i style="width:${100*n/total}%"></i></span>`;
}
function progress(n, total, label) {
  if (!total) return '<span class="sub small">Sin ejercicios todavía</span>';
  return `<span class="between meter-label num"><span class="sub">${n} de ${total} pasos completados</span>
    <strong class="paradigm">${Math.round(n*100/total)} %</strong></span>${meter(n,total,label)}`;
}
function button(label, action, style = '', symbol = '') {
  return `<button class="btn ${style}" data-action="${action}">${escape(label)}${symbol ? icon(symbol) : ''}</button>`;
}
function notice(message = '') {
  $('notice').textContent = message;
  if (panel.open) $('dialog-error').textContent = message;
}
function dialog(title, body) {
  panel.innerHTML = `<h2 id="dialog-title">${escape(title)}</h2>${body}<p id="dialog-error" role="alert"></p>`;
  if (!panel.open) panel.showModal();
  else panel.querySelector('button,select')?.focus();
  panel.scrollTop = 0;
}

const systemTheme = matchMedia('(prefers-color-scheme: dark)');
const themeKey = 'miyuki-theme';
function chooseTheme(mode) {
  if (mode === 'system') localStorage.removeItem(themeKey);
  else localStorage.setItem(themeKey,mode);
  setTheme();
}
function setTheme() {
  const mode = localStorage.getItem(themeKey);
  const dark = mode === 'dark' || (mode !== 'light' && systemTheme.matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const toggle = $('theme');
  if (toggle) {
    toggle.title = dark ? 'Usar tema claro' : 'Usar tema oscuro';
    toggle.setAttribute('aria-label', toggle.title);
    toggle.innerHTML = icon(dark ? 'sun' : 'moon');
  }
}
systemTheme.addEventListener('change', setTheme);
setTheme();

function page(html, crumbs = [], examTools = null) {
  disposeWorkbench();
  current = null;
  const path = [['Biblioteca','data-action="library"'], ...crumbs];
  const trail = path.map(([label, target]) => target
    ? `<button ${target}>${escape(label)}</button>`
    : `<span aria-current="page">${escape(label)}</span>`);
  // While the clock runs, navigation is limited to the exam and its confirmation dialogs.
  $('header').classList.toggle('exam-top',examTools !== null);
  $('header').innerHTML = examTools !== null ? `<div class="brand">${logo}<span class="brand-name">Miyuki</span></div>
    ${examTools}<button class="icon-btn" id="theme" data-action="theme"></button>` : `<button class="brand" data-action="library" aria-label="Miyuki · Biblioteca">${logo}<span class="brand-name">Miyuki</span></button>
    ${crumbs.length ? `<nav class="crumbs" aria-label="Ubicación">${trail.join(icon('next'))}</nav>` : ''}
    <div class="row tools push">
      <button class="icon-btn" data-action="settings" aria-label="Configuración" title="Configuración">${icon('settings')}</button>
      <button class="icon-btn" id="theme" data-action="theme"></button>
    </div>`;
  setTheme();
  main.innerHTML = html;
  rendered = performance.now();
  highlightBlocks(main);
  document.title = 'Miyuki · ' + main.querySelector('h1').textContent;
  main.scrollTop = 0;
  main.focus({preventScroll:true});
}

function bookPath(chapter, guide) {
  const path = [[catalog.book.name, 'data-action="book"']];
  if (chapter) path.push([chapter.name, `data-chapter="${chapter.id}"`]);
  if (guide) path.push([guide.name, `data-guide="${guide.id}"`]);
  return path;
}
