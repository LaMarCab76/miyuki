'use strict';

// The multi-runner commands only cover these three languages. Older catalogs also use
// the individual start_runner command for Bash, HTML and text.
const runnerNames = {haskell:'Haskell', prolog:'Prolog', wollok:'Wollok'};
const runnerName = language => runnerNames[language] || language;
const runnerLabels = {
  ready:'Listo', stopped:'Detenido', missing:'Falta la imagen', docker_off:'Docker apagado',
  error:'No disponible', checking:'Consultando…', preparing:'Preparando…', legacy:'Preparar'
};
const preparing = new Map();
// Docker Compose and image builds of two languages must not run at the same time.
let preparations = Promise.resolve();
// Languages without runner_status that were started in this session.
const started = new Set();

function showPreparation() {
  const names = [...preparing.keys()].map(runnerName).join(', ');
  $('preparation').textContent = names
    ? `Preparando el evaluador de ${names}… Puede tardar unos minutos. Podés seguir leyendo.`
    : '';
}

function paintRunner(view, info) {
  if (view !== current) return;
  const {state,language,detail,error} = info;
  const previous = view.runner?.state;
  if (previous === state && view.runner.language === language &&
      view.runner.detail === detail && view.runner.error === error) return;
  view.runner = info;
  const target = $('runner');
  const label = `Docker · ${runnerName(language)} · ${runnerLabels[state]}`;
  target.title = error || detail || 'Estado del evaluador';
  if ($('runner-info') && panel.open) {
    $('runner-info').textContent = error || detail || label;
    panel.querySelector('[data-action=prepare]').disabled = state === 'preparing';
  }
  if (target.dataset.state === state && target.textContent === label) return;
  target.dataset.state = state;
  target.innerHTML = icon(state === 'ready' ? 'done' : 'code') + escape(label) + icon('down');
  if (state === 'preparing' || previous === 'preparing') {
    for (const button of main.querySelectorAll('#submit, #console button')) button.disabled = state === 'preparing';
  }
  if (previous && previous !== 'checking' && previous !== state && state !== 'preparing') {
    $('runner-status').textContent = label;
  }
}

async function startRunner(language) {
  if (Object.hasOwn(runnerNames,language)) {
    const [info] = await invoke('prepare_runners',{languages:[language],warm:false});
    return info;
  }
  await invoke('start_runner',{language});
  started.add(language);
  return {state:'ready',language};
}

// Preparation belongs to the language. Its result belongs only to the requesting view.
async function prepareRunner(view) {
  const {language} = view.exercise;
  if (preparing.has(language)) return;
  clearTimeout(view.poll);
  ++view.runnerRequest;
  const run = preparations.then(() => startRunner(language));
  preparations = run.catch(() => {});
  const task = run.catch(error => ({state:'error',language,error:String(error)}));
  preparing.set(language,task);
  showPreparation();
  paintRunner(view,{language,state:'preparing'});
  const info = await task;
  preparing.delete(language);
  showPreparation();
  // Announced wherever the student is now: the preparation can take minutes.
  if (info.error || info.state !== 'ready') {
    notice(`Evaluador de ${runnerName(language)}: ${info.error || info.detail || 'no se pudo preparar.'}`);
  } else if (!preparing.size) {
    const ready = `Evaluador de ${runnerName(language)} listo.`;
    $('preparation').textContent = ready;
    setTimeout(() => { if ($('preparation').textContent === ready) $('preparation').textContent = ''; }, 8000);
  }
  if (view !== current) return;
  paintRunner(view,info);
  if (Object.hasOwn(runnerNames,language)) view.poll = setTimeout(() => checkRunner(view),30000);
}

async function checkRunner(view) {
  const {language} = view.exercise;
  const supported = Object.hasOwn(runnerNames,language);
  const request = ++view.runnerRequest;
  clearTimeout(view.poll);
  if (preparing.has(language)) {
    paintRunner(view,{language,state:'preparing'});
    await preparing.get(language);
    // A reopened or different exercise gets its own status, never a stale preparation result.
    if (view !== current || request !== view.runnerRequest || view.runner.state !== 'preparing') return;
  }
  if (!supported) return paintRunner(view,{language,state:started.has(language) ? 'ready' : 'legacy'});
  if (!view.runner) paintRunner(view,{language,state:'checking'});
  let info;
  try {
    [info] = await invoke('runner_status',{languages:[language]});
  } catch (error) {
    info = {state:'error',language,error:String(error)};
  }
  if (view !== current || request !== view.runnerRequest) return;
  paintRunner(view, info);
  view.poll = setTimeout(() => checkRunner(view), 30000);
}

function runnerDialog() {
  const {language,detail,error,state} = current.runner;
  dialog('Evaluador de '+runnerName(language),
    `<p id="runner-info">${escape(error || detail || runnerLabels[state])}</p>
    <p>Al prepararlo, Miyuki inicia Docker si hace falta y descarga o construye la imagen. La primera vez puede tardar unos minutos.</p>
    <div class="actions">${button('Cerrar','close')}${button('Preparar evaluador','prepare','primary')}</div>`);
  panel.querySelector('[data-action=prepare]').disabled = preparing.has(language);
}
