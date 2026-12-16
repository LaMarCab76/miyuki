'use strict';

// Older history entries may be pending too. exam_status only describes the newest attempt.
function gradingProgress(result) {
  const code = examItems(result).filter(q => q.kind === 'code' && q.content.trim());
  const errors = code.filter(q => q.state === 'runner_error');
  return {total:code.length,done:code.filter(q => q.state === 'graded').length,
    failed:[...new Set(errors.map(q => q.language))],errors:[...new Set(errors.map(q => q.result?.error).filter(Boolean))]};
}

async function openExamResult(attempt) {
  const result = await invoke('exam_result',{attempt});
  if (result.outcome.state === 'grading') void gradeExam(result);
  else showExamResult(result);
}

async function gradeExam(a,retry = []) {
  const {attempt} = a;
  let progress = a.progress || gradingProgress(a);
  page(`<div class="progress-screen"><section class="card stack grading">
    ${icon('loader')}<h1><span id="grading-label" role="status">Corrigiendo…</span></h1>
    <div id="grading-meter"></div><p class="sub">${escape(a.exam.name)} · ${deliveryTime(a)}</p>
    <div id="grade-detail" class="stack"></div>
    ${backToBook()}</section></div>`);
  const label = $('grading-label'), detail = $('grade-detail');
  function paint(p) {
    progress = p;
    const text = `Corrigiendo ${Math.min(p.total,p.done+1)} de ${p.total}`;
    if (label.textContent !== text) label.textContent = text;
    $('grading-meter').innerHTML = meter(p.done,p.total,'Consignas de código corregidas');
  }
  let polling = true, timer;
  async function poll() {
    try {
      const {current} = await invoke('exam_status');
      if (polling && label.isConnected && current?.attempt === attempt) paint(current.progress);
    } catch { /* grade_exam remains authoritative even if a progress query fails. */ }
    if (polling && label.isConnected) timer = setTimeout(poll,500);
  }
  function stopped(message,failed) {
    label.closest('.grading').classList.add('stopped');
    label.closest('.grading').querySelector('.icon').outerHTML = icon('info');
    label.textContent = 'Corrección detenida';
    detail.innerHTML = `<div class="reason" role="alert"><strong>${escape(message)}</strong>
      <p>Las respuestas pendientes no cuentan como cero. Podés volver desde el historial.</p>
      ${progress.errors.map(error => `<pre>${escape(error)}</pre>`).join('')}</div>
      <button class="btn primary" id="grade-retry">${failed.length ? 'Preparar evaluador y reintentar' : 'Reintentar'} ${icon('retry')}</button>`;
    $('grade-retry').onclick = () => gradeExam({...a,progress},failed);
    // Retrying rebuilds the page. Without this the focus would stay on the old button or on main.
    if (document.activeElement === main || document.activeElement === document.body) $('grade-retry').focus();
  }
  try {
    if (retry.length) {
      label.textContent = 'Preparando el evaluador…';
      const states = await warmExamRunners(retry);
      const failed = states.find(s => s.state !== 'ready' || s.error);
      if (failed) throw Error(failed.error || failed.detail || 'No pudimos preparar el evaluador.');
    }
    if (!label.isConnected) return;
    paint(progress);
    void poll();
    if (a.parts && !retry.length) {
      const languages = [...new Set(examItems(a).map(q => q.language).filter(Boolean))];
      // A failed pre-check cannot block grading of other languages.
      void invoke('runner_status',{languages}).then(states => {
        if (!polling || !label.isConnected) return;
        const offline = states.filter(s => s.state !== 'ready').map(s => runnerName(s.language));
        if (offline.length) detail.textContent = 'Evaluadores sin conexión · '+offline.join(', ');
      }).catch(() => {});
    }
    let result;
    while (label.isConnected && !result) {
      try {
        result = await invoke('grade_exam',{attempt,retry:!!retry.length});
      } catch (error) {
        if (!String(error).includes('ya se está corrigiendo')) throw error;
        await delayExam(1200);
      }
    }
    if (!label.isConnected) return;
    if (result.outcome.state !== 'grading') return showExamResult(result);
    polling = false;
    const status = await invoke('exam_status').catch(() => null);
    if (!label.isConnected) return;
    paint(status?.current?.attempt === attempt ? status.current.progress : gradingProgress(result));
    const languages = progress.failed.map(runnerName).join(', ');
    stopped(languages ? 'Falló el evaluador de '+languages+'.' : 'Quedaron respuestas sin corregir.',progress.failed);
  } catch (error) {
    if (label.isConnected) stopped(String(error),retry);
  } finally {
    polling = false;
    clearTimeout(timer);
  }
}

function scoreMeter({obtained,max},label,threshold) {
  return `<span class="track" role="meter" aria-label="${escape(label)}" aria-valuemin="0"
      aria-valuenow="${obtained/100}" aria-valuemax="${max/100}" aria-valuetext="${points(obtained)} de ${points(max)}">
    <i style="width:${100*obtained/max}%"></i><span class="mark" style="left:${threshold}%"></span></span>
    <span class="small sub">Mínimo · ${pointLabel(Math.ceil(max*threshold/100))} (${threshold} %)</span>`;
}

function partScore(part) {
  const reached = 2*part.obtained >= part.max, possible = 2*(part.obtained+part.pending) >= part.max;
  return `<div data-p="${paradigms[part.paradigm].art}"><div class="between">
    <strong class="inline">${stateMark(reached ? 'done' : possible ? 'pending' : 'wrong')}${escape(part.name)}</strong>
    <strong class="num ${possible ? '' : 'fail'}">${scoreText(part.obtained,part.max)}</strong></div>
    ${scoreMeter(part,part.name,50)}${part.pending ? `<p class="sub small">Por autoevaluar · ${pointLabel(part.pending)}</p>` : ''}</div>`;
}

const itemPending = q => q.state === 'pending' || q.state === 'runner_error';
const earnedPoints = q => q.earned + (q.self_score ?? 0);
const itemScore = q => itemPending(q) ? 'Pendiente' : scoreText(earnedPoints(q),examMaximum(q));
function correctionSummary(q) {
  if (itemPending(q)) return 'Corrección pendiente';
  const {status,tests} = q.result;
  if (q.kind === 'open') return q.note.trim() ? 'Nota escrita' : 'Sin responder';
  // A selection worth no points of its own is only a key for the self-assessment.
  if (!q.points) return q.content && q.note.trim() ? 'Selección y nota' : q.content ? 'Selección' :
    q.note.trim() ? 'Solo nota' : 'Sin responder';
  if (!q.content.trim() || status === 'empty') return 'Sin responder';
  const passed = tests?.length && `${tests.filter(t => t.status === 'passed').length} de ${count(tests.length,'prueba')} superada${tests.length === 1 ? '' : 's'}`;
  // Prolog runs its tests even when part of the answer does not load.
  if (status === 'errored') return passed ? 'Con errores · '+passed : 'Error de compilación o ejecución';
  if (status === 'aborted') return 'Ejecución interrumpida';
  if (passed) return passed;
  return status === 'passed' ? 'Correcta' : 'Incorrecta';
}

function reviewRow(q,part) {
  const missing = q.self_points && q.self_score == null;
  const mark = itemPending(q) || missing ? 'pending' :
    earnedPoints(q) === examMaximum(q) ? 'done' : earnedPoints(q) ? 'current' : 'wrong';
  return `<button class="review-row" data-action="exam-review" data-id="${q.number}">
    ${stateMark(mark)}<span>${q.number} · ${escape(q.name)}
      <small class="sub">${examNames[part.paradigm]} · ${correctionSummary(q)}
        ${q.self_points ? ' · Autoevaluación '+(missing ? 'pendiente' : 'guardada') : ''}</small></span>
      <strong class="num">${itemScore(q)}</strong>${icon('next','muted')}</button>`;
}

let examResult, reviewQuestion;
const announcedResults = new Set();
function showExamResult(result) {
  examResult = result;
  const {outcome:o,exam} = result, state = o.definitive ? o.state : 'provisional';
  const missing = examItems(result).find(q => q.self_points && q.self_score == null);
  page(`<div class="container"><div class="between page-title">
    <div><h1>Resultado del simulacro</h1>
      <p>${escape(exam.name)} · ${escape(exam.based_on)} · ${deliveryTime(result)}</p></div>
    ${button('Otro simulacro','exam-setup','','retry')}</div>
    <div class="results"><section class="card pad stack score-card">
      <h2 class="${examTone[state]}">${examVerdicts[state]}</h2>
      <div><div class="between wrap"><strong>Nota total</strong><span class="num"><strong class="total">${points(o.obtained)}</strong>/${points(o.max)}</span></div>
        ${scoreMeter(o,'Nota total',60)}</div>
      <div class="small num"><div class="between"><span>Corrección automática</span><strong>${scoreText(o.auto,o.max-o.self_max)}</strong></div>
        <div class="between"><span>Puntos autoevaluados</span><strong>${scoreText(o.self,o.self_max)}</strong></div></div>
      <div class="reason ${state}">${state === 'passed' ? 'Alcanzaste el 60 % del total y al menos la mitad de los puntos de cada paradigma.' :
        o.reasons.map(r => `<p>${escape(r)}</p>`).join('')}</div>
      ${missing ? `<div class="stack estimate"><strong>Autoevaluación pendiente</strong>
        <p>${o.definitive ? 'El veredicto es definitivo.' : 'El resultado puede cambiar.'} Con las rúbricas pendientes podés sumar hasta ${pointLabel(o.pending)} más.</p>
        <button class="btn" data-action="exam-rubric" data-id="${missing.number}">Completar autoevaluación ${icon('arrow')}</button></div>` : ''}
      <div class="divider"></div>${o.parts.map(partScore).join('')}</section>
      <section class="card review-list"><h2>Revisá cada consigna</h2>
        ${result.parts.map(part => part.items.map(q => reviewRow(q,part)).join('')).join('')}</section>
    </div><div class="actions">${backToBook()}</div></div>`,examPath(['Resultado']));
  if (result.auto && !announcedResults.has(result.attempt)) {
    announcedResults.add(result.attempt);
    $('exam-status').textContent = deliveryTime(result)+'.';
  }
}

function choiceReview(q) {
  const multi = q.kind === 'multiple', key = !q.points;
  const labels = key ? ['En la solución modelo','No está en la solución modelo'] : ['Correcta','Incorrecta'];
  return `<section class="stack"><h2>${key ? 'Clave de la solución modelo' : 'Tu selección y la respuesta correcta'}</h2>
    ${key ? '<p>Estos son los conceptos de la solución modelo. Tu solución puede usar otros: tenelo en cuenta al autoevaluarte.</p>' : ''}
    ${q.content ? '' : '<p>Dejaste esta consigna sin responder.</p>'}
    ${q.choices.map(({option,why},i) => {
      const selected = multi ? q.content.split(':').includes(String(i)) : q.content === option;
      const correct = multi ? q.expected.includes(i) : option === q.answer;
      return `<div class="card pad stack"><div class="row wrap">
        <strong class="inline ${correct ? 'pass' : 'sub'}">${stateMark(correct ? 'done' : key ? 'pending' : 'wrong')}${labels[correct ? 0 : 1]}</strong>
        ${selected ? '<span class="chip accent">Tu elección</span>' : ''}</div>
        <strong>${escape(option)}</strong><div class="prose">${why}</div></div>`;
    }).join('')}</section>`;
}

function codeReview(q) {
  const r = q.result || {};
  // Prolog may report its tests next to a load error: then the tests still count.
  const failedRun = ['errored','aborted'].includes(r.status) && !r.tests?.length;
  const snippet = value => `<div class="prose"><pre><code class="language-${escape(q.language)}">${escape(value)}</code></pre></div>`;
  return `<section class="stack"><h2>Tu solución</h2>
    ${q.content.trim() ? snippet(q.content) : '<p>Sin responder</p>'}
    ${r.error || r.out ? `<pre class="${r.error || failedRun || r.status === 'errored' ? 'reason' : ''}">${escape(r.error || r.out)}</pre>` : ''}
    ${(failedRun ? [] : r.tests || []).map(t => {
      const ok = t.status === 'passed';
      return `<div><strong class="inline ${ok ? 'pass' : 'fail'}">${stateMark(ok ? 'done' : 'wrong')}${ok ? 'Pasó' : 'Falló'}</strong>
        ${escape(t.title)}${t.result ? `<pre>${escape(t.result)}</pre>` : ''}</div>`;
    }).join('')}
    <h2>Solución de referencia</h2>${snippet(q.solution)}</section>`;
}

function rubric(q) {
  return `<section class="card stack pad self-check" tabindex="-1" aria-labelledby="rubric-title">
    <h2 id="rubric-title">Autoevaluación · ${pointLabel(q.self_points)}</h2>
    <p>Compará tu respuesta con el modelo y marcá los criterios que cumpliste.</p>
    <fieldset class="options"><legend>Rúbrica</legend>${q.rubric.map((criterion,i) =>
      `<label class="option"><input name="criterion" type="checkbox" ${q.marks?.[i] ? 'checked' : ''}><span>${escape(criterion)}</span></label>`).join('')}</fieldset>
    <p class="sub small">Los criterios valen lo mismo. Si no cumpliste ninguno, guardá la rúbrica sin marcar casillas.</p>
    <div id="estimate" class="between wrap estimate" role="status"></div>
    <div class="between wrap"><span id="rubric-status" class="small sub" role="status">Autoevaluación ${q.marks ? 'guardada' : 'pendiente'}</span>
      ${button('Guardar autoevaluación','exam-assess','primary','done')}</div></section>`;
}
const rubricMarks = () => [...main.querySelectorAll('[name=criterion]')].map(i => i.checked);
function estimateRubric() {
  const marks = rubricMarks(), n = marks.filter(Boolean).length, max = reviewQuestion.self_points;
  $('estimate').innerHTML = `<strong>${n} de ${marks.length} criterios</strong>
    <strong class="num">${scoreText(Math.floor(n*max/marks.length),max)} puntos</strong>`;
}

function showExamReview(number,toRubric = false) {
  const items = examItems(examResult), q = reviewQuestion = items[number-1];
  const part = examResult.parts.find(p => p.items.includes(q));
  const back = `data-action="exam-result" data-id="${examResult.attempt}"`;
  page(`<div class="container narrow review-detail stack" data-p="${paradigms[part.paradigm].art}">
    <div class="between wrap"><span class="eyebrow paradigm">${escape(part.title)} · Revisión ${number} de ${items.length}</span>
      <strong class="num" id="item-score">${itemScore(q)}${itemPending(q) ? '' : ' puntos'}</strong></div>
    <h1>${escape(q.name)}</h1>
    <p class="sub">${correctionSummary(q)}${q.points && !itemPending(q) ? ' · Corrección automática · '+scoreText(q.earned,q.points) : ''}</p>
    <article class="prose">${q.description}${examContext(part,false)}</article><div class="divider"></div>
    ${q.choices.length ? choiceReview(q) : q.kind === 'code' ? codeReview(q) : ''}
    ${q.note || q.self_points ? `<div class="prose"><h2>${q.kind === 'open' ? 'Tu respuesta' : 'Tu nota'}</h2><pre>${escape(q.note || 'Sin responder')}</pre></div>` : ''}
    ${q.explanation ? `<div class="prose"><h2>Explicación</h2>${q.explanation}</div>` : ''}
    ${q.model ? `<div class="prose"><h2>Respuesta modelo</h2>${q.model}</div>` : ''}
    ${q.self_points ? rubric(q) : ''}
    <div class="actions between"><button class="btn" ${back}>Volver al resultado</button>
      ${number < items.length ? `<button class="btn primary" data-action="exam-review" data-id="${number+1}">Siguiente consigna ${icon('arrow')}</button>` : ''}</div>
  </div>`,examPath(['Resultado',back],['Revisión']));
  if (q.self_points) {
    estimateRubric();
    if (toRubric) {
      const rubricCard = main.querySelector('.self-check');
      rubricCard.scrollIntoView({block:'start'});
      rubricCard.focus({preventScroll:true});
    }
    main.querySelector('.self-check fieldset').onchange = () => {
      estimateRubric();
      $('rubric-status').textContent = 'Cambios sin guardar';
    };
  }
}

async function assessExamItem() {
  const fieldset = main.querySelector('.self-check fieldset');
  fieldset.disabled = true;
  try {
    const {id:item,number} = reviewQuestion;
    examResult = await invoke('save_self_assessment',{attempt:examResult.attempt,item,marks:rubricMarks()});
    reviewQuestion = examItems(examResult)[number-1];
    $('item-score').textContent = itemScore(reviewQuestion)+' puntos';
    $('rubric-status').textContent = 'Autoevaluación guardada · Nota total '+scoreText(examResult.outcome.obtained,examResult.outcome.max);
  } finally {
    fieldset.disabled = false;
  }
}
