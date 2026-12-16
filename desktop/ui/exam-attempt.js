'use strict';

let activeExam;
const delayExam = ms => new Promise(resolve => setTimeout(resolve,ms));
const examSeconds = a => Math.ceil((a.endsAt-Date.now())/1000);
const answered = q => !!(q.content.trim() || q.noteText.trim());
const examMaximum = q => q.points + q.self_points;
const examContext = (part,open) => part.context ? `<details class="exam-context prose" ${open ? 'open' : ''}>
  <summary>Contexto de la parte</summary>${part.context}</details>` : '';

// Keep only unacknowledged writes across a WebView close. SQLite can reuse an abandoned id.
function readExamDraft() {
  try { return JSON.parse(localStorage.getItem(examKey)); }
  catch { return null; }
}
function rememberExam(a) {
  const {attempt,started_at,dirty} = a;
  try { localStorage.setItem(examKey,JSON.stringify({attempt,started_at,pending:[...dirty]})); }
  catch { /* SQLite autosave still runs when local storage is full. */ }
}

function runExam(view,cache) {
  const a = activeExam = {...view, items:examItems(view), dirty:new Map(),
    endsAt:Date.now()+(view.deadline-view.now)*1000};
  if (cache?.attempt === a.attempt && cache.started_at === a.started_at) a.dirty = new Map(cache.pending);
  for (const q of a.items) {
    const saved = a.dirty.get(q.id) || q.saved;
    q.content = saved?.content ?? '';
    q.noteText = saved?.note ?? '';
    q.code = saved?.content || q.initial;
  }
  rememberExam(a);
  $('exam-status').textContent = '';
  if (examSeconds(a) <= 0) return void deliverExam(a,true);
  showExamQuestion(1);
  a.timer = setInterval(() => tickExam(a),250);
  if (a.dirty.size) void autosaveExam(a);
}

document.addEventListener('visibilitychange',() => {
  if (activeExam && !document.hidden) tickExam(activeExam);
});

function tickExam(a) {
  if (activeExam !== a || a.abandoning || a.delivering) return;
  const seconds = examSeconds(a);
  if (seconds <= 0) return void deliverExam(a,true);
  const clock = `${Math.floor(seconds/3600)}:${twoDigits(Math.floor(seconds/60)%60)}:${twoDigits(seconds%60)}`;
  if ($('time').textContent === clock) return;
  const threshold = [5,10,30].find(m => seconds <= m*60) || 0;
  const warning = threshold ? `Últimos ${threshold} min` : '';
  $('time').textContent = clock;
  $('timer').dataset.urgency = threshold;
  $('urgency').textContent = warning;
  $('urgency').hidden = !warning;
  if (warning && threshold !== a.urgency) {
    // An open modal makes the rest of the page inert: announce it inside the dialog too.
    $('exam-status').textContent = warning+' de examen.';
    if (panel.open) $('dialog-error').textContent = warning+' de examen.';
  }
  a.urgency = threshold;
}

function examHeader(a) {
  return `<div class="exam-heading"><strong>${escape(a.exam.name)}</strong>
    <small class="sub">${escape(a.exam.based_on)}</small></div>
    <div class="row exam-tools push"><span class="small sub inline" id="exam-save"></span>
      <div class="timer row" id="timer" role="timer" aria-live="off" aria-label="Tiempo restante">
        ${icon('timer')}<span id="time"></span><small id="urgency"></small></div>
      ${button('Entregar','exam-confirm','primary')}</div>`;
}

function examNav(a) {
  const n = a.items.filter(answered).length;
  return `<h2 class="between">Consignas <span class="sub small num">${n} de ${a.items.length}</span></h2>
    ${meter(n,a.items.length,'Respondidas')}
    ${a.parts.map(part => `<div class="exam-group" data-p="${paradigms[part.paradigm].art}">
      <h3>${examNames[part.paradigm]}</h3>${part.items.map(q => {
        const label = escape(`${q.number} · ${q.name} · ${answered(q) ? 'Respondida' : 'Sin responder'}`);
        return `<button class="nav-item" data-action="exam-question" data-id="${q.number}" title="${label}"
          aria-label="${label}" ${q === a.question ? 'aria-current="step"' : ''}>
          ${stateMark(answered(q) ? 'answered' : 'pending')}<span>${q.number}</span><span class="nav-label">${escape(q.name)}</span></button>`;
      }).join('')}</div>`).join('')}`;
}

function examEditor(q) {
  return `<section class="card workbench" aria-label="Espacio de trabajo">
    <div class="row workbench-top small">${icon('code','paradigm')}<strong>Solución</strong>
      <span class="push sub">${escape(runnerName(q.language))}</span></div>
    <div class="editor"><textarea id="exam-code" aria-label="Solución"></textarea></div>
    <div class="row workbench-actions">${button('Verificar que compila','exam-compile','','code')}
      <span class="small sub" id="editor-help"><kbd>Esc</kbd> sale del editor</span></div>
    <div id="compilation" class="small" role="status"></div></section>`;
}

function showExamQuestion(number) {
  const a = activeExam;
  if (!a || a.delivering || a.abandoning) return;
  if (examSeconds(a) <= 0) return void deliverExam(a,true);
  const q = a.question = a.items[number-1], part = a.parts.find(p => p.items.includes(q));
  const code = q.kind === 'code', choice = q.kind === 'multiple' || q.kind === 'choice';
  const heading = `<div class="eyebrow paradigm">${escape(part.title)} · ${number} · ${pointLabel(examMaximum(q))}</div>
    <h1>${escape(q.name)}</h1><div class="prose">${q.description}</div>${examContext(part,true)}`;
  const note = q.note || q.kind === 'open' ? `<label class="exam-note">${q.kind === 'open' ? 'Tu respuesta' : 'Tu nota'}
    <span class="sub small">${pointLabel(q.self_points)} de autoevaluación</span>
    <textarea id="exam-note" rows="4"></textarea></label>` : '';
  // Without points of its own, the selection is about the student's solution, not a key.
  const legend = q.points ? '' : 'Marcá las opciones que correspondan';
  const options = choice ? inputPanel({...q,legend,editor:q.kind === 'multiple' ? 4 : 3},q.content,'exam-choice') +
    `<button class="link" data-action="exam-clear" ${q.content ? '' : 'hidden'}>Quitar respuesta</button>` : '';
  page(`<div class="exam-shell">
    <nav class="exam-nav" id="exam-nav" aria-label="Consignas por paradigma">${examNav(a)}</nav>
    <div class="exam-body"><div class="exam-scroll">
      <div class="exam-question ${code ? 'split' : ''}" data-p="${paradigms[part.paradigm].art}">
        ${code ? `<article class="statement" tabindex="0" aria-label="Enunciado">${heading}${note}</article>${examEditor(q)}` :
          heading + options + note}</div></div>
      <div class="exam-footer between">${button('Abandonar','exam-abandon','tiny flat')}
        <div class="row"><button class="btn flat" data-action="exam-question" data-id="${number-1}" ${number === 1 ? 'disabled' : ''}>${icon('back')}Anterior</button>
        ${number < a.items.length ? `<button class="btn" data-action="exam-question" data-id="${number+1}">Siguiente ${icon('arrow')}</button>` :
          button('Entregar','exam-confirm','','arrow')}</div>
      </div></div></div>`,[],examHeader(a));
  tickExam(a);
  if (a.delivering) return;
  showSaveState(a);
  $('exam-nav').querySelector('[aria-current]').scrollIntoView({block:'nearest',inline:'nearest'});
  if (note) {
    $('exam-note').value = q.noteText;
    $('exam-note').oninput = () => changeExamAnswer(a,q);
  }
  if (choice) main.querySelector('.options').onchange = () => changeExamAnswer(a,q);
  if (code) {
    $('exam-code').value = q.code;
    const compile = main.querySelector('[data-action=exam-compile]');
    editor = CodeMirror.fromTextArea($('exam-code'),{mode:q.language,theme:'miyuki',lineNumbers:true,
      lineWrapping:true,inputStyle:'textarea',extraKeys:{'Shift-Tab':false, Esc:() => compile.focus()}});
    editor.getInputField().setAttribute('aria-label','Editor de la solución');
    editor.getInputField().setAttribute('aria-describedby','editor-help');
    editor.on('change',() => changeExamAnswer(a,q));
  }
}

function clearExamChoice() {
  for (const input of main.querySelectorAll('[name=exam-choice]')) input.checked = false;
  changeExamAnswer(activeExam,activeExam.question);
  main.querySelector('[name=exam-choice]')?.focus();
}

function changeExamAnswer(a,q) {
  if (a !== activeExam || a.delivering || a.abandoning || a.question !== q) return;
  if (examSeconds(a) <= 0) return void deliverExam(a,true);
  const previous = answered(q);
  if (q.kind === 'code') {
    const value = editor.getValue();
    if (q.code !== value) $('compilation').replaceChildren();
    q.code = value;
    q.content = value.trim() === q.initial.trim() ? '' : value;
  } else if (q.choices.length) {
    q.content = [...main.querySelectorAll('[name=exam-choice]:checked')].map(i => i.value).join(':');
    main.querySelector('[data-action=exam-clear]').hidden = !q.content;
  }
  q.noteText = $('exam-note')?.value ?? '';
  if (previous !== answered(q)) $('exam-nav').innerHTML = examNav(a);
  a.dirty.set(q.id,{content:q.content,note:q.noteText});
  rememberExam(a);
  showSaveState(a);
  clearTimeout(a.debounce);
  a.debounce = setTimeout(() => autosaveExam(a),300);
}

function showSaveState(a) {
  if (activeExam !== a || a.delivering) return;
  $('exam-save').innerHTML = a.saveError ? '<span class="fail">Reintentando…</span>' :
    a.dirty.size ? 'Guardando…' : icon('done')+'Guardado';
}

// Serialize writes and acknowledge only the exact snapshot sent, even after switching items.
function flushExam(a) {
  if (a.saving) return a.saving;
  a.saving = (async () => {
    while (a.dirty.size && !a.abandoning) {
      const [item,value] = a.dirty.entries().next().value;
      await invoke('save_exam_answer',{attempt:a.attempt,item,...value});
      if (a.dirty.get(item) === value) a.dirty.delete(item);
      if (a === activeExam) rememberExam(a);
    }
  })().finally(() => { a.saving = null; });
  return a.saving;
}

const alreadySubmitted = error => /Se terminó el tiempo|ya se entregó/i.test(String(error));
async function autosaveExam(a) {
  if (activeExam !== a || a.delivering || a.abandoning) return;
  try {
    await flushExam(a);
    a.saveError = false;
  } catch (error) {
    if (a.delivering || a.abandoning) return;
    if (alreadySubmitted(error)) return void deliverExam(a,true,true);
    a.saveError = true;
    clearTimeout(a.debounce);
    a.debounce = setTimeout(() => autosaveExam(a),1000);
  }
  showSaveState(a);
}

async function compileExamAnswer() {
  const a = activeExam;
  if (!a || a.delivering || a.abandoning) return;
  const q = a.question, content = editor.getValue();
  const report = $('compilation'), compile = main.querySelector('[data-action=exam-compile]');
  if (examSeconds(a) <= 0) return void deliverExam(a,true);
  const refocus = document.activeElement === compile;
  compile.disabled = true;
  report.textContent = 'Verificando…';
  try {
    const {compiles,out} = await invoke('check_compiles',{attempt:a.attempt,item:q.id,content});
    if (q.code === content) report.innerHTML = `<strong class="${compiles ? 'pass' : 'fail'}">${compiles ? 'Compila' : 'No compila'}</strong>${out ? `<pre>${escape(out)}</pre>` : ''}`;
  } catch (error) {
    if (alreadySubmitted(error)) return void deliverExam(a,true,true);
    if (q.code === content) report.textContent = 'No pudimos verificar tu código. '+error;
  } finally {
    compile.disabled = false;
    if (q.code !== content) report.replaceChildren();
    if (refocus && compile.isConnected && document.activeElement === document.body) compile.focus({preventScroll:true});
  }
}

function confirmExam(abandon) {
  if (abandon) return dialog('¿Abandonás el simulacro?',`<p>Se borran el intento y todas tus respuestas. No quedan en el historial y no vas a poder recuperarlos.</p>
    <div class="actions">${button('Seguir rindiendo','close')}${button('Abandonar','exam-delete','fail')}</div>`);
  const blank = activeExam.items.filter(q => !answered(q));
  dialog('¿Entregás el simulacro?',`${blank.length ? `<p>Te queda${blank.length === 1 ? '' : 'n'} ${count(blank.length,'consigna')} sin responder.</p>
    <ul class="blank-items" tabindex="0" aria-label="Consignas sin responder">${blank.map(q => `<li>${q.number} · ${escape(q.name)}</li>`).join('')}</ul>` : '<p>Respondiste todas las consignas.</p>'}
    <p>Después de entregar no vas a poder cambiar tus respuestas.</p>
    <div class="actions"><button class="btn" data-action="close" autofocus>Seguir rindiendo</button>${button('Entregar','exam-submit','primary')}</div>`);
}

function endExam(a) {
  clearTimeout(a.debounce);
  clearInterval(a.timer);
  localStorage.removeItem(examKey);
  activeExam = null;
}

async function abandonExam() {
  const a = activeExam;
  if (!a || a.delivering) return;
  if (examSeconds(a) <= 0) return void deliverExam(a,true);
  a.abandoning = true;
  clearTimeout(a.debounce);
  try {
    await a.saving?.catch(() => {});
    if (examSeconds(a) <= 0) {
      a.abandoning = false;
      return void deliverExam(a,true);
    }
    await invoke('abandon_exam',{attempt:a.attempt});
  } catch (error) {
    a.abandoning = false;
    void autosaveExam(a);
    throw error;
  }
  endExam(a);
  panel.close();
  if (finalBook()) showBook();
  else await openShelf('starter:3').catch(() => showBook());
  $('exam-status').textContent = 'Abandonaste el simulacro. Se borraron el intento y sus respuestas.';
}

// The deadline owns this transition, even during a compile, a modal or another UI action.
// submit_exam is idempotent. A lost response must never reopen the editor.
async function deliverExam(a,auto = false,submitted = false) {
  if (!a || a !== activeExam || a.delivering || a.abandoning) return;
  a.delivering = true;
  clearInterval(a.timer);
  clearTimeout(a.debounce);
  panel.close();
  notice();
  page(`<div class="progress-screen"><section class="card stack grading">${icon('loader')}
    <h1>Entregando…</h1><p id="delivery" role="status">Estamos guardando tus respuestas.</p></section></div>`,[],'');
  if (auto) $('exam-status').textContent = 'Se terminó el tiempo. Entregando el simulacro.';
  let result;
  while (!result) {
    try {
      if (!submitted) await flushExam(a);
    } catch (error) {
      submitted = alreadySubmitted(error);
      if (!submitted && examSeconds(a) >= -a.grace) {
        $('delivery').textContent = 'No pudimos guardar tus respuestas. Reintentando… '+error;
        await delayExam(700);
        continue;
      }
    }
    try {
      result = await invoke(submitted ? 'exam_result' : 'submit_exam',{attempt:a.attempt});
    } catch (error) {
      $('delivery').textContent = 'Todavía no pudimos confirmar la entrega. Reintentando… '+error;
      await delayExam(1000);
    }
  }
  endExam(a);
  if (result.outcome.state === 'grading') void gradeExam(result);
  else showExamResult(result);
}
