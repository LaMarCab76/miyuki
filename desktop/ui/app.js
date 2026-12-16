'use strict';

const invoke = (command, args = {}) => window.__TAURI__.core.invoke(command, args);
const $ = id => document.getElementById(id);
const main = $('main');
const panel = $('panel');
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);

let legal, catalog, guide, current, editor, reply, accepted;
let files;
let cookie = [], consoleLines = [];
let occupied = false;
let writes = Promise.resolve();
const labels = {passed:'Ejercicio resuelto', failed:'Revisá tu solución', errored:'Error de ejecución',
  aborted:'Evaluación interrumpida', passed_with_warnings:'Pasó las pruebas con observaciones',
  pending:'Pendiente', skipped:'Omitido', manual_evaluation_pending:'Pendiente de revisión'};

function notice(message = '') { $('notice').textContent = message; }
function button(label, action, primary = false) {
  return `<button class="${primary ? 'btn btn-complementary' : 'btn btn-secondary'}" data-action="${action}">${label}</button>`;
}
function dialog(title, body) {
  panel.innerHTML = `<h2>${escape(title)}</h2>${body}`;
  if (!panel.open) panel.showModal();
}
function showLicense() {
  const sections = [['Principios',legal.principles],['Licencia',legal.license],['GNU AGPL v3',legal.agpl],['Autores',legal.authors]]
    .map(([title,body]) => `<details><summary>${title}</summary><pre>${escape(body)}</pre></details>`).join('');
  if (accepted) {
    panel.classList.remove('first-run');
    dialog('Acerca de Miyuki', sections + button('Cerrar','close'));
    return;
  }
  panel.classList.add('first-run');
  dialog('Objetivos y principios de Miyuki', `<pre>${escape(legal.principles)}</pre>
    <details><summary>Licencia de Miyuki</summary><pre>${escape(legal.license)}\n${escape(legal.agpl)}</pre></details>
    <label><input id="principles-ok" type="checkbox"> Declaro haber leído y comprendido los objetivos y principios de Miyuki.</label>
    <label><input id="license-ok" type="checkbox"> Declaro haber leído y comprendido la licencia de Miyuki.</label>
    <div class="actions"><button id="accept" data-action="accept" disabled>Aceptar</button><button id="reject" data-action="quit">Rechazar</button></div>`);
}
panel.addEventListener('cancel', event => { if (!accepted) event.preventDefault(); });
panel.addEventListener('change', () => {
  if ($('accept')) $('accept').disabled = !$('principles-ok').checked || !$('license-ok').checked;
});
function guideEntries() { return catalog.book.exercises.filter(ex => ex.guide === guide?.id); }
function displayStatus(id) {
  return catalog.progress[id] ? 'Resuelto' : catalog.failed.has(id) ? 'Incorrecto'
    : Object.hasOwn(catalog.progress,id) ? 'En curso' : 'Pendiente';
}
// Solved exercises stay marked and reachable from the lists, but Miyuki never lands on them by itself:
// every automatic destination is the first exercise still to solve, in book order, from `from` and wrapping around.
function firstUnsolved(entries, from, skip) {
  const start = Math.max(0, entries.findIndex(e => e.id === from));
  return [...entries.slice(start), ...entries.slice(0, start)].find(e => e.id !== skip && !catalog.progress[e.id]);
}
function hasStarted() { return catalog.last != null || Object.keys(catalog.progress).length > 0; }
// The pending exercise after the current one, crossing into the following guides when this one is done.
function nextPending() {
  const book = catalog.book.exercises;
  return firstUnsolved(book, book[book.findIndex(e => e.id === current.id) + 1]?.id, current.id);
}
function tally(entries) {
  const done = entries.filter(e => catalog.progress[e.id]).length;
  if (!done) return '';
  return done === entries.length ? '<span class="tally done"><i class="fas fa-check-circle" aria-hidden="true"></i> Todo resuelto</span>'
    : `<span class="tally">${done} de ${entries.length} resueltos</span>`;
}
async function loadOverview() {
  catalog=await invoke('overview');
  catalog.failed=new Set(catalog.failed);
}
function resetEditor() {
  document.body.classList.remove('exercise-mode');
  if (editor) editor.toTextArea();
  editor = null; files=null;
  current = null;
  reply = null;
  cookie = []; consoleLines = [];
}
function link(label, attributes) {
  return `<button class="link-button" ${attributes}>${escape(label)}</button>`;
}
function breadcrumbs(chapter, lesson, exercise) {
  const book = catalog.book;
  const nodes = [
    '<li class="mu-breadcrumb-list-item brand"><button class="link-button" data-action="book" aria-label="Inicio"><i class="da da-mumuki"></i></button></li>',
    chapter || lesson ? link(book.name, 'data-action="book"') : escape(book.name)
  ];
  if (chapter) nodes.push(lesson ? link(chapter.name, `data-chapter="${chapter.id}"`) : escape(chapter.name));
  if (lesson) nodes.push(exercise ? link(lesson.name, 'data-action="guide"') : escape(lesson.name));
  if (exercise) nodes.push(escape(exercise.name));
  $('breadcrumbs').innerHTML = nodes[0] + nodes.slice(1).map((node, i) =>
    `<li class="mu-breadcrumb-list-item ${i === nodes.length - 2 ? 'last' : ''}">${node}</li>`).join('');
}
function languageIcon(language) {
  const mode = ['haskell','html','bash','prolog','wollok','text'].includes(language) ? language : 'code';
  return `<i class="da da-${mode}" title="${mode}" aria-label="${mode}"></i>`;
}
function exerciseList(guideId) {
  const entries = catalog.book.exercises.filter(e => e.guide === guideId);
  return '<ul class="progress-listing">' + entries.map((entry, i) => {
    const icon = catalog.progress[entry.id] ? 'fas fa-check-circle text-success'
      : catalog.failed.has(entry.id) ? 'fas fa-times-circle text-danger' : 'far fa-circle text-secondary';
    return `<li><i class="status-icon ${icon}" aria-hidden="true"></i>
      <button class="link-button" data-ex="${entry.id}">${i+1}. ${escape(entry.name)}<span class="visually-hidden status">${displayStatus(entry.id)}</span></button></li>`;
  }).join('') + '</ul>';
}
function progressBar() {
  if (!current) return;
  $('exercise-status').innerHTML = catalog.progress[current.id]
    ? '<span class="solved-badge"><i class="fas fa-check-circle" aria-hidden="true"></i> Resuelto</span>' : '';
  $('exercise-progress').innerHTML = guideEntries().map((entry, i) =>
    `<button data-ex="${entry.id}" class="${catalog.progress[entry.id] ? 'success' : catalog.failed.has(entry.id) ? 'danger' : ''} ${entry.id === current.id ? 'active' : ''}"
       title="${escape(entry.name)}" aria-label="${i+1}. ${escape(entry.name)} · ${displayStatus(entry.id)}"></button>`).join('');
}
function showBook() {
  resetEditor();
  guide = null;
  breadcrumbs();
  const book = catalog.book;
  const started = hasStarted();
  const next = firstUnsolved(book.exercises, Number(catalog.last));
  const solved = book.exercises.filter(e => catalog.progress[e.id]).length;
  const resume = !book.exercises.length ? ''
    : !started ? `<button class="btn btn-complementary" data-guide="${book.exercises[0].guide}">¡Empezá ahora!</button>`
    : next ? `<button class="btn btn-complementary" data-ex="${next.id}">¡Seguí aprendiendo!</button>
        <p class="book-progress">${solved} de ${book.exercises.length} ejercicios resueltos · sigue con <strong>${escape(next.name)}</strong></p>`
    : '<p class="book-progress done"><i class="fas fa-check-circle" aria-hidden="true"></i> Resolviste todos los ejercicios del libro. Podés repasarlos desde los capítulos.</p>';
  const chapterEntries = id => {
    const guides = new Set(book.guides.filter(g => g.chapter_id === id).map(g => g.id));
    return book.exercises.filter(e => guides.has(e.guide));
  };
  const chapters = book.chapters.map(c =>
    `<section class="chapter-container"><h3>${c.number}. ${link(c.name, `data-chapter="${c.id}"`)} ${tally(chapterEntries(c.id))}</h3><div class="text-box">${c.description}</div></section>`).join('');
  const others = catalog.external ? [] : catalog.organizations.filter(o => o.id !== book.org_id);
  const switcher = others.length ? `<p class="other-books">Otros libros incluidos: ${others.map(o =>
    `<button class="btn btn-secondary" data-org="${o.id}">${escape(o.name)}</button>`).join(' ')}</p>` : '';
  const complements = book.guides.filter(g => g.chapter_id == null).map(g =>
    `<p>${link(g.name, `data-guide="${g.id}"`)} ${tally(book.exercises.filter(e => e.guide === g.id))}</p>`).join('');
  main.innerHTML = `<div class="col-lg-8 offset-lg-2">
    <div class="book-header"><i class="da da-mumuki display-4" aria-hidden="true"></i><h2>${escape(book.name)}</h2></div>
    <div class="text-box">${book.description}</div>
    <section class="exercise-assignment"><blockquote><p>👋 ¡Hola! ¿Sabías que <a target="_blank" href="https://github.com/flbulgarelli/miyuki"><i class="fa fa-solid fa-snowflake"></i> Miyuki</a> es un proyecto colaborativo y de código abierto? Gracias a Miyuki podés instalar y ejecutar un laboratorio de <a target="_blank" href="https://github.com/mumuki/mumuki-laboratory"><i class="da da-mumuki"></i> Mumuki</a> en tu computadora.</p>
    <p>🌟 Si estás aprendiendo con este software, te pedimos que le des una estrella a estos proyectos y sigas sus novedades.</p>
    <p>💬 También te esperamos en el canal de <a target="_blank" href="https://discord.gg/Ak4ee7fcSM">Discord de Miyuki</a>.</p></blockquote></section>
    ${resume ? `<div class="actions">${resume}</div>` : ''}
    ${switcher}<h2>Capítulos</h2>${chapters}${complements ? '<h3>Apéndices</h3>'+complements : ''}</div>`;
}
function showChapter(id) {
  const chapter = catalog.book.chapters.find(c => c.id === id);
  if (!chapter) return showBook();
  resetEditor();
  guide = null;
  breadcrumbs(chapter);
  const lessons = catalog.book.guides.filter(g => g.chapter_id === id);
  main.innerHTML = `<h1>Capítulo ${chapter.number}: ${escape(chapter.name)}</h1><div class="text-box">${chapter.description}</div>
    <h3>Lecciones</h3>${lessons.map(g => `<h4>${g.number}. ${link(g.name, `data-guide="${g.id}"`)} ${tally(catalog.book.exercises.filter(e => e.guide === g.id))}</h4>${exerciseList(g.id)}`).join('')}
    ${lessons[0]?.appendix ? `<details><summary>Apéndice</summary>${lessons[0].appendix}</details>` : ''}`;
}
function showGuide(id) {
  resetEditor();
  guide = catalog.book.guides.find(g => g.id === id);
  if (!guide) return showBook();
  breadcrumbs(catalog.book.chapters.find(c => c.id === guide.chapter_id), guide);
  const entries = guideEntries();
  const next = firstUnsolved(entries, Number(catalog.last));
  const started = entries.some(e => Object.hasOwn(catalog.progress, e.id));
  // A finished guide offers what is left elsewhere in the book instead of reopening its first exercise.
  const elsewhere = !next && entries.length && firstUnsolved(catalog.book.exercises, entries.at(-1).id);
  const action = next ? `<button class="btn btn-complementary" data-ex="${next.id}">${started ? '¡Seguí aprendiendo!' : '¡Empezá ahora!'}</button>`
    : entries.length ? `<p class="book-progress done"><i class="fas fa-check-circle" aria-hidden="true"></i> Resolviste todos los ejercicios de esta guía.</p>
      ${elsewhere ? `<button class="btn btn-complementary" data-ex="${elsewhere.id}">Seguir con lo que falta</button>` : ''}` : '';
  const solved = entries.filter(e => catalog.progress[e.id]).length;
  const wrong = entries.filter(e => !catalog.progress[e.id] && catalog.failed.has(e.id)).length;
  const summary = started ? `<p class="guide-summary"><span class="text-success">✓ ${solved} correctos</span> ·
    <span class="text-danger">× ${wrong} incorrectos</span> · ${entries.length - solved - wrong} sin responder</p>` : '';
  main.innerHTML = `<div class="exercise-title"><h1>${escape(guide.name)}</h1>${languageIcon(entries[0]?.language)}</div>
    <div class="text-box">${guide.description}</div>
    <h3>Ejercicios ${started ? link('Reiniciar guía','data-action="reset"') : ''}</h3>
    ${summary}${exerciseList(id)}${action ? `<div class="actions">${action}</div>` : ''}`;
}
function draftKey(scope,id) { return JSON.stringify(['miyuki-draft',scope,id]); }
function content() {
  const ex=current.exercise;
  if(files) return files.content();
  if (ex.editor===3) return main.querySelector('input[name=choice]:checked')?.value ?? '';
  if (ex.editor===4) return [...main.querySelectorAll('input[name=choice]:checked')].map(input=>input.value).join(':');
  return editor?.getValue() ?? $('source')?.value ?? current?.draft ?? current?.exercise.initial ?? '';
}
function queueDraft() {
  if (!current) return;
  const scope=catalog.scope, id=current.id, value=content(), key=draftKey(scope,id);
  localStorage.setItem(key,value);
  catalog.progress[id] ??= false;
  writes = writes.catch(()=>{}).then(async () => {
    if (localStorage.getItem(key)!==value) return;
    await invoke('save_draft',{scope,id,content:value});
    if(localStorage.getItem(key)===value) localStorage.removeItem(key);
  }).catch(e=>notice(String(e)));
}
// The solution panel fills the workbench; its submit button lives in the bottom bar (exerciseActions).
function inputPanel(ex,value) {
  if ([7,8].includes(ex.editor)) return '<div class="workbench-scroll"><p>Este editor especial está disponible en el laboratorio web.</p></div>';
  let field;
  if(ex.editor===6) field='<div id="files" class="multifile"></div>';
  else if ([3,4].includes(ex.editor)) {
    const multiple=ex.editor===4;
    field='<fieldset><legend>Elegí tu respuesta</legend>'+ex.choices.map((c,i)=>{
      const checked=multiple ? value.split(':').includes(String(i)) : value===c;
      return `<label class="option"><input name="choice" type="${multiple?'checkbox':'radio'}" value="${escape(multiple?i:c)}" ${checked?'checked':''}>${escape(c)}</label>`;
    }).join('')+'</fieldset>';
  } else {
    field = (ex.editor===1?'<input type="file" id="upload" aria-label="Cargar archivo de texto">':'')+
      `<textarea id="source" aria-label="Contenido de la solución" spellcheck="false" ${ex.editor===5?'hidden':''}>${escape(value)}</textarea>`;
  }
  return `<div class="${ex.editor===0?'editor-code':'workbench-scroll'}">${field}</div>`;
}
function exerciseActions(ex,next) {
  const mac=/Mac/.test(navigator.userAgent);
  const submit=ex.kind==='Reading'
    ? '<button id="submit" class="btn btn-complementary btn-submit" data-action="confirm">Marcar como leído</button>'
    : ex.kind==='Problem' && ![7,8].includes(ex.editor)
      ? `${ex.editor===0?`<span class="shortcut" aria-hidden="true"><kbd>${mac?'⌘':'Ctrl'}</kbd> <kbd>Enter</kbd></span>`:''}
        <button id="submit" class="btn btn-complementary btn-submit" data-action="test"><i class="fas fa-play"></i> Enviar</button>`
      : '';
  return `<div class="workbench-actions">${button('Volver a la guía','guide')}
    ${next ? `<button class="btn btn-secondary" data-action="next" title="${escape(next.name)}">${next.guide===guide?.id?'Siguiente ejercicio':'Seguir con lo que falta'}</button>` : ''}
    <span class="spacer"></span>${submit}</div>`;
}
async function showExercise(id) {
  const payload=await invoke('exercise',{scope:catalog.scope,id});
  resetEditor();
  const entry=catalog.book.exercises.find(e=>e.id===id);
  guide=catalog.book.guides.find(g=>g.id===entry.guide);
  current={id,...payload}; reply=payload.result;catalog.last=id;
  const ex=payload.exercise;
  const key=draftKey(catalog.scope,id);
  const pending=localStorage.getItem(key);
  const value=pending ?? payload.draft ?? ex.initial;
  breadcrumbs(catalog.book.chapters.find(c => c.id === guide.chapter_id), guide, ex);
  const canQuery = (ex.queriable && ex.kind !== 'Reading') || ex.kind === 'Interactive';
  const hasSolution = ex.kind !== 'Interactive' && ex.kind !== 'Playground';
  const panels = [];
  if (hasSolution && ex.kind !== 'Reading') panels.push(['solution', 'Solución', inputPanel(ex, value)]);
  if (canQuery) panels.push(['console-tab', 'Consola', `<div class="console"><pre id="console-log"></pre>
    <form class="console-form" id="console"><input id="query" aria-label="Consulta" autocomplete="off" required><button class="btn btn-secondary">Ejecutar</button></form></div>
    ${ex.kind==='Problem' ? '<label><input type="checkbox" id="include-solution" checked> Cargar mi solución en la consola</label>' : ''}`]);
  const tabs = panels.length < 2 ? '' : `<div class="nav nav-tabs" role="tablist">${panels.map(([id,label],i) =>
    `<button type="button" id="tab-${id}" data-tab="${id}" role="tab" aria-controls="${id}" aria-selected="${i===0}" class="nav-link ${i===0?'active':''}">${label}</button>`).join('')}</div>`;
  // Wide windows: statement in 1/3 and workbench in 2/3, both at full window height (see laboratory.css).
  // Each column keeps its own bottom strip: the result under the statement, the submit bar under the code.
  document.body.classList.add('exercise-mode');
  main.innerHTML = `<div class="exercise-workspace ${panels.length ? '' : 'statement-only'}">
    <aside class="exercise-statement exercise-assignment"><div class="statement-body">
    <div class="exercise-title"><h1>Ejercicio ${ex.number}: ${escape(ex.name)}</h1><span class="title-tags"><span id="exercise-status"></span>${languageIcon(ex.language)}</span></div>
    <nav id="exercise-progress" class="progress-list-flex" aria-label="Ejercicios de la guía"></nav>
    <div class="text-box">${ex.description}</div>
    ${ex.visible_extra?.trim() ? `<section class="given-code"><h4>Código ya cargado</h4>
      <p>Este código se carga junto con tu solución: no hace falta copiarlo.</p><pre id="given-code">${escape(ex.visible_extra.trim())}</pre></section>` : ''}
    ${ex.hint ? `<details class="hint-box"><summary><i class="far fa-lightbulb"></i> ¡Dame una pista!</summary>${ex.hint}</details>` : ''}
    ${ex.evaluator ? '<details><summary>Evaluador local</summary><button class="btn btn-secondary" data-action="start">Preparar evaluador</button></details>' : ''}</div>
    <div id="result" class="statement-result submission-results" aria-live="polite"></div></aside>
    <section class="exercise-workbench mu-exercise-content">${tabs}${panels.map(([id,,html],i) =>
      `<section class="mu-input-panel" id="${id}" ${panels.length>1?`role="tabpanel" aria-labelledby="tab-${id}"`:''} ${i?'hidden':''}>${html}</section>`).join('')}
    ${exerciseActions(ex, nextPending())}</section></div>`;
  if($('files')) files=sectionEditor($('files'),ex.comment_type,value,queueDraft);
  if ($('source') && ex.editor===0 && window.CodeMirror) {
    const modes={bash:'shell',html:'htmlmixed'};
    editor=CodeMirror.fromTextArea($('source'),{mode:modes[ex.language]||ex.language,lineNumbers:true,lineWrapping:true,
      inputStyle:'textarea',screenReaderLabel:'Editor de la solución'});
    editor.on('change',queueDraft);
    editor.setOption('extraKeys',{'Ctrl-Enter':()=>perform('test'),'Cmd-Enter':()=>perform('test'),'Esc':()=>$('submit')?.focus()});
  }
  if ($('given-code') && window.CodeMirror) {
    const given=$('given-code'), text=given.textContent, host=document.createElement('div');
    given.replaceWith(host);
    CodeMirror(host,{value:text,mode:ex.language,readOnly:true,lineNumbers:true,lineWrapping:true,
      screenReaderLabel:'Código ya cargado'});
  }
  if (pending!==null) queueDraft();
  renderResult();progressBar();
}
function renderResult() {
  if(!reply){$('result').innerHTML='';return;}
  const r=reply;
  const tests=(r.tests||[]).map(t=>`<li>${t.status==='passed'?'✓':'×'} &nbsp; ${escape(t.title)}${t.result?`<small>${escape(t.result)}</small>`:''}</li>`).join('');
  const expectations=(r.expectations||[]).filter(e=>!e.result).map(e=>`<li>${escape(e.expectation?.binding)} · ${escape(e.expectation?.inspection)}</li>`).join('');
  // Catalog markdown arrives sanitized from Rust, like the corollary.
  const c=r.choice;
  // A multiple selection explains each option marked by mistake and each correct one left out.
  const explained=(title,items)=>items?.length?`<div class="choice-feedback"><h5>${title}</h5>${items.map(i=>`<p><strong>${escape(i.option)}</strong></p>${i.why}`).join('')}</div>`:'';
  const choice=c?.answers?`${explained('Marcaste de más',c.wrong)}${explained('Te faltó marcar',c.missing)}
    <div class="choice-feedback choice-right"><h5>Las correctas</h5><ul>${c.answers.map(a=>`<li>${escape(a)}</li>`).join('')}</ul>${c.explanation||''}</div>`
    :c?`<p><strong>Elegiste:</strong> ${escape(c.chosen)}</p>
    ${c.why?`<div class="choice-feedback"><h5>Por qué no es correcta</h5>${c.why}</div>`:''}
    ${c.answer?`<div class="choice-feedback choice-right"><h5>La respuesta correcta</h5><p>${escape(c.answer)}</p>${c.explanation||''}</div>`:''}`:'';
  $('result').innerHTML=`<section class="bs-callout bs-callout-${r.status==='passed'?'success':r.status==='passed_with_warnings'?'warning':'danger'}">
    <button type="button" class="link-button dismiss" data-dismiss="result" aria-label="Cerrar resultado">×</button><h4>${escape(c?'Respuesta incorrecta':labels[r.status]||r.status)}</h4>
    ${current.submitted!=null && current.submitted!==content()?'<p>Resultado del último envío guardado.</p>':''}
    ${tests?`<ul class="results-list">${tests}</ul>`:''}${r.out?`<pre>${escape(r.out)}</pre>`:''}
    ${r.feedback?`<p>${escape(r.feedback)}</p>`:''}${expectations?`<ul>${expectations}</ul>`:''}${r.detail||''}${choice}
    ${r.status==='passed'?current.exercise.corollary:''}</section>`;
  markChoices();
}
// Colors the submitted option and, after a wrong answer, the correct one.
function markChoices() {
  const shown=reply && current.exercise.editor===3 && current.submitted===content();
  for (const input of main.querySelectorAll('input[name=choice]')) {
    const label=input.closest('label');
    const right=shown && (reply.status==='passed' ? input.value===current.submitted : input.value===reply.choice?.answer);
    label.classList.toggle('option-right',right);
    label.classList.toggle('option-wrong',shown && reply.status!=='passed' && input.value===current.submitted);
  }
}
async function evaluate(action) {
  if (!current) return;
  if(action==='test' && current.exercise.kind!=='Problem') return;
  const query=$('query')?.value||'';
  const value=action==='query' && $('include-solution') && !$('include-solution').checked ? '' : content();
  if(files && !files.valid()) throw Error('Cada archivo necesita un nombre único, sin #, < ni >.');
  if(action==='test' && !value.trim() && current.exercise.editor!==5) throw Error('Escribí o elegí una respuesta.');
  if(['query','try'].includes(action) && !query.trim()) return;
  await writes;
  let r;
  try {
    r=await invoke('evaluate',{scope:catalog.scope,id:current.id,action,content:value,query,cookie});
  } catch (e) {
    if(String(e).includes('desconectado') && ['haskell','bash','html','prolog','text','wollok'].includes(current.exercise.language)){
      dialog('Evaluador desconectado',`<p>Para corregir este ejercicio, Miyuki puede iniciar el servicio de ${escape(current.exercise.language)} en Docker. La primera vez descarga sus imágenes.</p>
        <div class="actions">${button('Iniciar evaluador','start',true)}${button('Volver al editor','close')}</div>`);
    }
    throw e;
  }
  if(action==='query'||action==='try'){
    cookie.push(query);consoleLines.push('› '+query+'\n'+(r.query_result?.result||r.out||labels[r.status]||r.status));
    $('console-log').textContent=consoleLines.join('\n');$('query').value='';
  }
  if(action!=='query'||current.exercise.kind==='Playground'){
    reply=r;current.submitted=value;renderResult();
  }
  catalog.progress[current.id] ||= (action!=='query'||current.exercise.kind==='Playground') && r.status==='passed';
  if(action==='test'){
    if(catalog.progress[current.id]) catalog.failed.delete(current.id);
    else if(['failed','errored'].includes(r.status)) catalog.failed.add(current.id);
  }
  progressBar();
}
function catalogMenu(){
  const orgs=catalog.organizations.map(o=>`<option value="${o.id}" ${catalog.book.org_id===o.id?'selected':''}>${escape(o.name)}</option>`).join('');
  dialog('Catálogo',`<p>${catalog.external?'Catálogo SQLite abierto':'Catálogo incluido'} · ${escape(catalog.book.name)}</p>
    <label>Organización <select id="org">${orgs}</select></label>
    <div class="actions">${button('Abrir catálogo SQLite…','open',true)}${catalog.external?button('Importar progreso de Electron…','import')+button('Volver al catálogo incluido','starter'):''}${button('Cerrar','close')}</div>`);
}
async function refresh() {
  await loadOverview();
  showBook();
  if(catalog.missing) notice('El catálogo anterior no está disponible. Reconectá el volumen o abrí otra copia.');
}
// On launch, a student who already started opens straight on the first exercise still to solve.
// With everything solved, the book stays on its cover, where each chapter shows it as done.
async function resume() {
  if(catalog.missing || !hasStarted()) return;
  const next=firstUnsolved(catalog.book.exercises, Number(catalog.last));
  if(next) await perform('exercise', next.id);
}
async function perform(action,id) {
  if(occupied) return;
  occupied=true;notice();main.setAttribute('aria-busy','true');
  try {
    await writes;
    switch(action) {
      case 'accept': await invoke('accept_license');accepted=true;panel.close();panel.classList.remove('first-run');await refresh();break;
      case 'close': panel.close();break;
      case 'quit': await invoke('quit');break;
      case 'about': showLicense();break;
      case 'book': showBook();break;
      case 'catalog': catalogMenu();break;
      case 'guide': showGuide(id??guide?.id);break;
      case 'chapter': showChapter(id);break;
      case 'exercise': await showExercise(id);break;
      case 'next': {
        // An answer chosen but not sent is corrected first, so its feedback is seen before moving on.
        // Moving on skips what is already solved: those stay one click away in the progress bar.
        const ex=current.exercise, after=nextPending();
        if(ex.kind==='Problem' && [3,4].includes(ex.editor) && content() && content()!==current.submitted){
          await evaluate('test');
          // 'nearest' keeps the full-height exercise layout from scrolling when the result is already on screen.
          $('result').scrollIntoView({behavior:'smooth',block:'nearest'});
        } else if(after) await showExercise(after.id);
        break;
      }
      case 'test':case 'query':case 'try':case 'confirm': await evaluate(action);break;
      case 'start':
        panel.close();notice('Preparando el evaluador en Docker… Si Docker Desktop está cerrado, Miyuki lo abre y espera a que arranque (puede tardar un minuto).');
        await invoke('start_runner',{language:current.exercise.language});
        notice('Evaluador listo. Ya podés volver a enviar.');break;
      case 'open': if(await invoke('choose_catalog')){panel.close();await refresh();}break;
      case 'org': await invoke('select_org',{id});panel.close();await refresh();break;
      case 'starter': await invoke('starter');panel.close();await refresh();break;
      case 'import': {
        const summary=await invoke('import_progress');
        if(summary){await refresh();dialog('Progreso importado',`<p>${summary.imported} incorporados · ${summary.skipped} omitidos.</p><p>Copia anterior</p><pre>${escape(summary.backup)}</pre>${button('Cerrar','close')}`);}
        break;
      }
      case 'reset': dialog('¿Reiniciar esta guía?',`<p>Se borrarán las respuestas y los resultados de esta guía para la organización actual.</p><div class="actions">${button('Cancelar','close')}${button('Reiniciar guía','confirm-reset')}</div>`);break;
      case 'confirm-reset':
        await invoke('reset_guide',{scope:catalog.scope,guide:guide.id});
        for(const ex of guideEntries())localStorage.removeItem(draftKey(catalog.scope,ex.id));
        panel.close();await loadOverview();showGuide(guide.id);break;
    }
  } catch(e) {
    notice(String(e));
    if(panel.open){let p=panel.querySelector('[role=alert]');if(!p){p=document.createElement('p');p.setAttribute('role','alert');panel.append(p);}p.textContent=String(e);}
  } finally {occupied=false;main.removeAttribute('aria-busy');}
}
document.addEventListener('click',event=>{
  const link=event.target.closest('a[href]');
  if(link){event.preventDefault();invoke('open_reference',{href:link.getAttribute('href')}).catch(e=>notice(String(e)));return;}
  const b=event.target.closest('button');
  if(!b||b.disabled) return;
  if(b.dataset.dismiss) {
    $(b.dataset.dismiss).innerHTML='';
    return;
  }
  if(b.dataset.tab) {
    for (const tab of main.querySelectorAll('[data-tab]')) {
      const selected=tab===b;
      tab.setAttribute('aria-selected',String(selected));
      tab.classList.toggle('active',selected);
      $(tab.dataset.tab).hidden=!selected;
    }
    editor?.refresh();
    return;
  }
  if(b.dataset.chapter) perform('chapter',Number(b.dataset.chapter));
  else if(b.dataset.ex) perform('exercise',Number(b.dataset.ex));
  else if(b.dataset.guide) perform('guide',Number(b.dataset.guide));
  else if(b.dataset.org) perform('org',Number(b.dataset.org));
  else if(b.dataset.action) perform(b.dataset.action);

});
document.addEventListener('change',async event=>{
  if(event.target.id==='org') perform('org',Number(event.target.value));
  if(event.target.name==='choice'){queueDraft();renderResult();}
  if(event.target.id==='upload' && event.target.files[0]) {
    const field=$('source');const text=await event.target.files[0].text();
    if(field.isConnected){field.value=text;queueDraft();}
  }
});
document.addEventListener('input',event=>{if(event.target.id==='source') queueDraft();});
document.addEventListener('submit',event=>{event.preventDefault();if(event.target.id==='console')perform(current.exercise.kind==='Interactive'?'try':'query');});
(async()=>{legal=await invoke('bootstrap');accepted=legal.accepted;if(accepted){await refresh();await resume();}else showLicense();})().catch(e=>notice(String(e)));
