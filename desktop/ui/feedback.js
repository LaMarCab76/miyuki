'use strict';

const labels = {passed:'Ejercicio resuelto', failed:'Revisá tu solución', errored:'Error de ejecución',
  aborted:'Evaluación interrumpida', passed_with_warnings:'Pasó las pruebas con observaciones',
  pending:'Pendiente', skipped:'Omitido', manual_evaluation_pending:'Pendiente de revisión'};


function choiceFeedback(c) {
  // A multiple selection explains each option marked by mistake and each correct one left out.
  const explained=(title,items)=>items?.length?`<div class="choice-feedback"><h3>${title}</h3>${items.map(i=>`<p><strong>${escape(i.option)}</strong></p>${i.why}`).join('')}</div>`:'';
  return c?.answers?`${explained('Marcaste de más',c.wrong)}${explained('Te faltó marcar',c.missing)}
    <div class="choice-feedback choice-right"><h3>Las correctas</h3><ul>${c.answers.map(a=>`<li>${escape(a)}</li>`).join('')}</ul>${c.explanation||''}</div>`
    :c?`<p><strong>Elegiste:</strong> ${escape(c.chosen)}</p>
    ${c.why?`<div class="choice-feedback"><h3>Por qué no es correcta</h3>${c.why}</div>`:''}
    ${c.answer?`<div class="choice-feedback choice-right"><h3>La respuesta correcta</h3><p>${escape(c.answer)}</p>${c.explanation||''}</div>`:''}`:'';
}

function markChoices() {
  const {result,submitted,exercise} = current;
  const shown = result && submitted === content();
  const correct = result?.choice?.answer;
  for (const input of main.querySelectorAll('input[name=choice]')) {
    const right = shown && (result.status === 'passed' ? input.checked : exercise.editor === 4
      ? correct?.split(':').includes(input.value) : correct === input.value);
    const wrong = shown && input.checked && !right;
    const label = input.closest('label');
    label.classList.toggle('option-right',!!right);
    label.classList.toggle('option-wrong',!!wrong);
    label.querySelector('.verdict').innerHTML = right ? '✓<span class="sr">Correcta</span>'
      : wrong ? '×<span class="sr">Incorrecta</span>' : '';
  }
}

function renderResult() {
  rendered = performance.now();
  const {result:r,submitted,exercise} = current;
  const dock = $('result');
  if (!r) return;
  const tests = (r.tests || []).map(t => `<li>${t.status === 'passed' ? '✓' : '×'} ${escape(t.title)}
    ${t.result ? `<pre>${escape(t.result)}</pre>` : ''}</li>`).join('');
  const expectations = (r.expectations || []).filter(e => !e.result).map(e =>
    `<li>${escape(e.expectation?.binding)} · ${escape(e.expectation?.inspection)}</li>`).join('');
  const title = r.choice ? 'Respuesta incorrecta' : labels[r.status] || r.status;
  const tone = r.status === 'passed' ? 'pass' : r.status === 'passed_with_warnings' ? 'warn' : 'fail';
  // Rust sanitizes markdown in imported results, choice explanations and corollaries.
  dock.innerHTML = `<div class="between"><h2 class="${tone}">${escape(title)}</h2>
    <button class="icon-btn" data-action="dismiss" aria-label="Cerrar resultado">${icon('close')}</button></div>
    ${submitted != null ? `<p id="previous" class="sub" ${submitted === content() ? 'hidden' : ''}>Resultado del último envío guardado.</p>` : ''}
    ${tests ? `<ul class="results-list">${tests}</ul>` : ''}${r.out ? `<pre>${escape(r.out)}</pre>` : ''}
    ${r.feedback ? `<p>${escape(r.feedback)}</p>` : ''}${expectations ? `<ul>${expectations}</ul>` : ''}
    ${r.detail || ''}${choiceFeedback(r.choice)}${r.status === 'passed' ? exercise.corollary : ''}`;
  dock.tabIndex = 0;
  dock.scrollTop = 0;
  highlightBlocks(dock);
  markChoices();
}

async function evaluate(action) {
  const {exercise:ex,id,cookie,entry,guide} = current;
  if (ex.evaluator && preparing.has(ex.language)) return;
  const query = $('query')?.value || '';
  const value = action === 'query' && $('include-solution') && !$('include-solution').checked ? '' : content();
  if (files && !files.valid()) throw Error('Cada archivo necesita un nombre único, sin #, < ni >.');
  if (action === 'test' && !value.trim() && ex.editor !== 5) throw Error('Escribí o elegí una respuesta.');
  const consoleAction = action === 'query' || action === 'try';
  if (consoleAction && !query.trim()) return;
  const submit = consoleAction ? $('console').querySelector('button') : $('submit');
  const refocus = document.activeElement === submit;
  if ($('verdict')) $('verdict').textContent = '';
  let r;
  if (submit) {
    submit.disabled = true;
    submit.textContent = 'Evaluando…';
  }
  try {
    r = await invoke('evaluate',{scope:catalog.scope,id,action,content:value,query,cookie});
  } catch (error) {
    if ($('runner')) checkRunner(current);
    throw error;
  } finally {
    if (submit) {
      submit.disabled = false;
      submit.innerHTML = consoleAction ? 'Ejecutar' : icon('play')+'Enviar';
      if (refocus && document.activeElement === document.body) submit.focus({preventScroll:true});
    }
  }
  if (consoleAction) {
    cookie.push(query);
    const log = $('console-log');
    log.textContent += `› ${query}\n${r.query_result?.result || r.out || labels[r.status] || r.status}\n`;
    log.scrollTop = log.scrollHeight;
    $('query').value = '';
    if (ex.kind === 'Problem') return;
  }
  if (action !== 'query' || r.status === 'passed') {
    catalog.progress[id] ||= r.status === 'passed';
    if (!solved(entry) && ['failed','errored'].includes(r.status)) catalog.failed.add(id);
    else catalog.failed.delete(id);
  }
  if (action === 'confirm') {
    if (!solved(entry)) throw Error('No se pudo confirmar la lectura.');
    return;
  }
  current.result = r;
  current.submitted = value;
  renderResult();
  const passed = r.tests?.filter(t => t.status === 'passed').length;
  $('verdict').textContent = $('result').querySelector('h2').textContent +
    (r.tests?.length ? ` · ${passed} de ${count(r.tests.length,'prueba')}` : '');
  $('exercise-status').innerHTML = badge(entry);
  $('exercise-progress').innerHTML = steps(guide,id);
  centerStep();
  if (matchMedia('(max-width: 900px)').matches) $('result').scrollIntoView({block:'start'});
}
