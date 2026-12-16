'use strict';

const examKey = 'miyuki-exam';
const points = cents => (cents/100).toFixed(2).replace('.',',');
const pointLabel = cents => points(cents)+(cents === 100 ? ' punto' : ' puntos');
const scoreText = (value,max) => `${points(value)}/${points(max)}`;
const twoDigits = n => String(n).padStart(2,'0');
const duration = minutes => minutes < 60 ? `${minutes} min` : `${Math.floor(minutes/60)}:${twoDigits(minutes%60)} h`;
const examItems = exam => exam.parts.flatMap(part => part.items);
// The simulacro lives in the Final book, even when another catalog is open.
const finalBook = () => catalog.scope === 'starter:3';
const finalPath = () => finalBook() ? bookPath() : [['Final de Paradigmas','data-shelf="starter:3"']];
const examPath = (...trail) => [...finalPath(),['Simulacro',trail.length ? 'data-action="exam-setup"' : null],...trail];
const backToBook = (style = 'flat') => finalBook() ? button('Volver al libro','book',style,'back') :
  `<button class="btn ${style}" data-shelf="starter:3">Volver al libro${icon('back')}</button>`;
const examNames = {funcional:'Funcional', logico:'Lógico', objetos:'Objetos'};
const examVerdicts = {passed:'Aprobado', failed:'Desaprobado', provisional:'Provisorio', grading:'Corrigiendo'};
const examTone = {passed:'pass', failed:'fail', provisional:'warn', grading:'accent'};
function deliveryTime(a) {
  const t = new Date(a.submitted_at*1000);
  return (a.auto ? 'Se entregó solo a las ' : 'Entregaste a las ') + twoDigits(t.getHours())+':'+twoDigits(t.getMinutes());
}

function historyEntry(a) {
  const o = a.outcome, date = new Date(a.submitted_at*1000).toLocaleDateString('es-AR');
  return `<button class="attempt row" data-action="exam-result" data-id="${a.attempt}">
    <span><strong>${escape(a.name)} · ${escape(a.based_on)}</strong>
      <small class="sub">${date} · ${deliveryTime(a)}</small>
      ${o.reasons.map(r => `<small class="${examTone[o.state]}">${escape(r)}</small>`).join('')}
      ${o.pending ? `<small class="sub">Autoevaluación pendiente · ${pointLabel(o.pending)}</small>` : ''}</span>
    <span class="push num">${o.state === 'grading' ? '' : scoreText(o.obtained,o.max)}</span>
    <span class="chip ${examTone[o.state]}">${examVerdicts[o.state]}</span>${icon('next','muted')}</button>`;
}

async function loadExamList() {
  const block = main.querySelector('.sim-block');
  try {
    const {exams,history} = await invoke('exam_list');
    const sameTime = exams.length && exams.every(e => e.minutes === exams[0].minutes);
    block.innerHTML = `<div class="sim-head"><div>
      <h2 class="row sim-title wrap">${icon('timer')}Simulacro de final
        ${sameTime ? `<span class="chip accent">${duration(exams[0].minutes)}</span>` : ''}</h2>
      <p>${exams.length ? `${count(exams.length,'simulacro')} de los tres paradigmas. Para aprobar necesitás el 60 % del total y al menos la mitad de los puntos de cada paradigma.` : 'Todavía no hay simulacros disponibles.'}</p></div>
      ${exams.length ? button('Preparar simulacro','exam-setup','primary','arrow') : ''}</div>
      <details class="history" open><summary>Intentos anteriores (${history.length})</summary>
        ${history.map(historyEntry).join('') || '<p class="small sub">Todavía no entregaste ningún simulacro.</p>'}</details>`;
  } catch (error) {
    block.innerHTML = `<div class="sim-head"><div role="alert"><h2>No pudimos cargar los simulacros</h2>
      <p>${escape(error)}</p></div>${button('Reintentar','book','','retry')}</div>`;
  }
}

// An expired attempt with no code to evaluate can go straight to history during exam_status.
// The cached attempt may have closed on its own while an older one still waits for grading.
async function resumeExam() {
  try {
    const {current:a,closed = []} = await invoke('exam_status');
    const cache = readExamDraft();
    // Without a cache (local storage full or cleared), exam_status says what it closed just now.
    const missed = cache ? cache.attempt : closed.length ? Math.max(...closed) : null;
    if (missed != null && missed !== a?.attempt) {
      localStorage.removeItem(examKey);
      const result = await invoke('exam_result',{attempt:missed}).catch(() => null);
      if (result && (!cache || result.started_at === cache.started_at) && result.auto && result.outcome.state !== 'grading') {
        showExamResult(result);
        return true;
      }
    }
    if (!a) return false;
    if (a.state === 'grading') {
      localStorage.removeItem(examKey);
      void gradeExam(a);
    } else {
      try {
        runExam(await invoke('exam_view',{attempt:a.attempt}),readExamDraft());
      } catch (error) {
        if (!String(error).includes('ya se entregó')) throw error;
        localStorage.removeItem(examKey);
        await openExamResult(a.attempt);
      }
    }
  } catch (error) {
    page(`<div class="container narrow stack"><h1>No pudimos recuperar tu simulacro</h1>
      <p>${escape(error)}</p><div>${button('Reintentar','exam-resume','primary','retry')}</div></div>`);
  }
  return true;
}

const examRule = (glyph,title,body) => `<div class="rule">${icon(glyph)}<div><strong>${title}</strong>${body}</div></div>`;
async function showExamSetup() {
  let exams;
  try {
    ({exams} = await invoke('exam_list'));
    if (!exams.length) throw Error('Todavía no hay simulacros disponibles.');
  } catch (error) {
    page(`<div class="container narrow stack"><h1>No pudimos cargar los simulacros</h1>
      <p role="alert">${escape(error)}</p><div>${button('Reintentar','exam-setup','','retry')}</div></div>`,examPath());
    return;
  }
  page(`<div class="container narrow">
    <div class="page-title"><h1>Simulacro de final</h1><div id="exam-summary"></div></div>
    <div class="setup"><div class="stack">
      <section class="card pad stack"><h2 id="exam-picker">Elegí un simulacro</h2>
        <fieldset class="dates" aria-labelledby="exam-picker">${exams.map((e,i) =>
          `<label class="option num"><input type="radio" name="exam" value="${e.id}" ${i ? '' : 'checked'}>
            <span>${escape(e.name)} · ${escape(e.based_on)}
            <small class="sub">${e.parts.map(p => examNames[p.paradigm]).join(' → ')}</small></span></label>`).join('')}</fieldset>
        <div class="prose small sub" id="exam-description"></div></section>
      <section class="card pad stack rules"><h2>Antes de empezar</h2>
        <div id="exam-time-rule"></div>
        ${examRule('target','Dos condiciones para aprobar','Necesitás al menos el 60 % del total y la mitad de los puntos de cada paradigma.')}
        ${examRule('lock','Corrección al entregar','Mientras rendís no hay pistas ni correcciones. Podés verificar que el código compile. Al entregar, sumás puntos en proporción a las pruebas que pasen.')}
        ${examRule('list','Autoevaluación','Al revisar, compará tus respuestas con los modelos y marcá los criterios que cumpliste. Estos puntos ya están incluidos en la nota máxima.')}
      </section></div>
      <div class="stack"><section class="card pad stack">
        <h2>Evaluador local</h2><p class="sub">Vamos a preparar Docker y los evaluadores. La primera vez puede tardar unos minutos. El reloj arranca cuando tocás «Empezar».</p>
        <div id="exam-check" role="status"></div>
        <button class="btn primary big" id="exam-start" data-action="exam-start" disabled>Empezar ${icon('arrow')}</button>
      </section><section class="card pad stack"><h2>Partes del final</h2><div class="stack" id="exam-parts"></div></section></div>
    </div></div>`,examPath());
  const select = () => {
    const card = exams.find(e => e.id === Number(main.querySelector('[name=exam]:checked').value));
    const max = card.parts.reduce((sum,p) => sum+p.max,0);
    $('exam-summary').innerHTML = `<p>${count(card.items,'consigna')} · ${count(card.parts.length,'paradigma')} · ${pointLabel(max)}</p>
      <p>${points(max-card.self_points)} de corrección automática · ${points(card.self_points)} de autoevaluación</p>`;
    $('exam-description').innerHTML = card.description;
    highlightBlocks($('exam-description'));
    $('exam-parts').innerHTML = card.parts.map(p => `<div data-p="${paradigms[p.paradigm].art}">
      <strong class="paradigm">${escape(p.title)}</strong><p class="sub small">${count(p.items,'consigna')} · ${pointLabel(p.max)}
        ${p.self_points ? `· ${points(p.self_points)} de autoevaluación` : ''}</p></div>`).join('');
    $('exam-time-rule').innerHTML = examRule('timer','Tenés '+duration(card.minutes),
      'El reloj sigue corriendo aunque cierres la app. Cuando se termina el tiempo, el simulacro se entrega solo.');
    void checkExamRunners(card.languages);
  };
  main.querySelector('.dates').onchange = select;
  select();
}

// Share the preparation queue with practice. GHC compiles its warm-up before the other languages.
function warmExamRunners(languages) {
  const ordered = [...languages].sort((a,b) => Number(b === 'haskell')-Number(a === 'haskell'));
  const run = preparations.then(() => invoke('prepare_runners',{languages:ordered,warm:true}));
  preparations = run.catch(() => {});
  return run;
}

async function checkExamRunners(languages,retried = false) {
  const check = $('exam-check'), start = $('exam-start');
  const key = JSON.stringify(languages);
  if (check.dataset.languages === key) return;
  check.dataset.languages = key;
  start.disabled = true;
  const list = document.createElement('div');
  list.className = 'stack check-list';
  check.replaceChildren(list);
  // «Reintentar» disappears with the old list: keep the focus in the same place.
  if (retried) {
    check.tabIndex = -1;
    check.focus({preventScroll:true});
  }
  const show = states => {
    list.innerHTML = states.map(s => `<div><div class="between"><strong>${escape(runnerName(s.language))}</strong>
      <span class="small inline ${s.error ? 'fail' : s.state === 'ready' ? 'pass' : 'sub'}">
        ${s.state === 'ready' && !s.error ? icon('done') : ''}${s.error ? 'No disponible' : runnerLabels[s.state]}</span></div>
        ${s.error || s.state !== 'ready' && s.detail ? `<p class="small fail">${escape(s.error || s.detail)}</p>` : ''}</div>`).join('');
  };
  try {
    list.textContent = 'Consultando los evaluadores…';
    const info = await invoke('runner_status',{languages});
    if (!list.isConnected) return;
    show(info);
    list.insertAdjacentHTML('beforeend','<p class="small sub">Preparando los evaluadores…</p>');
    const ready = await warmExamRunners(languages);
    if (!list.isConnected) return;
    show(ready);
    if (languages.every(l => ready.some(s => s.language === l && !s.error && s.state === 'ready'))) {
      list.insertAdjacentHTML('beforeend','<p class="pass small">Todo listo para rendir.</p>');
      start.disabled = false;
      if (retried && document.activeElement === check) start.focus();
      return;
    }
  } catch (error) {
    list.textContent = 'No pudimos preparar los evaluadores. '+error;
  }
  if (!list.isConnected) return;
  delete check.dataset.languages;
  list.insertAdjacentHTML('beforeend',`<button class="btn">Reintentar ${icon('retry')}</button>`);
  const retry = list.lastElementChild;
  retry.onclick = () => checkExamRunners(languages,true);
  if (retried && document.activeElement === check) retry.focus();
}

async function startExam() {
  const picker = main.querySelector('.dates');
  const exam = Number(picker.querySelector(':checked').value);
  picker.disabled = true;
  try {
    runExam(await invoke('start_exam',{exam}));
  } catch (error) {
    picker.disabled = false;
    if (!(await resumeExam())) throw error;
  }
}
