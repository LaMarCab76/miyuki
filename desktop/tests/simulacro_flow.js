// Opt-in UI test against exam 99 and all three local evaluators. Let the real clock expire.
(async () => {
  const find = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const assert = (ok,message) => { if (!ok) throw Error(message); };
  const action = name => `[data-action="exam-${name}"]`;
  async function waitFor(check,seconds = 30) {
    window.testStep = String(check);
    const until = Date.now()+seconds*1000;
    while (Date.now() < until) {
      if (find('#grade-retry')) throw Error(find('.grading').innerText);
      const value = !find('main[aria-busy=true]') && check();
      if (value) return value;
      await new Promise(done => setTimeout(done,100));
    }
    throw Error(window.testStep+' · '+document.body.innerText.slice(-750));
  }
  async function start() {
    (await waitFor(() => find('.sim-block '+action('setup')))).click();
    const fixture = await waitFor(() => find('[name=exam][value="99"]'));
    fixture.click();
    await waitFor(() => find('#exam-start:enabled, #exam-check button'),90);
    assert(!find('#exam-check button'),find('#exam-check').innerText);
    find('#exam-start').click();
    await waitFor(() => find('[role=timer][aria-live=off]') && find('[name=exam-choice]'));
    assert(!find('.nav-item .answered'),'Un intento nuevo conserva respuestas');
  }
  async function question(n) {
    find(`.nav-item[data-id="${n}"]`).click();
    await waitFor(() => find(`.nav-item[aria-current][data-id="${n}"]`));
    assert(!find('#console, #submit, #result, .test-dock'),'Hay correcciones durante el simulacro');
    return find('.editor .CodeMirror')?.CodeMirror;
  }
  for (const id of ['principles-ok','license-ok','accept']) find('#'+id).click();
  (await waitFor(() => find('.hero h2 [data-shelf="starter:3"]'))).click();
  await start();
  find('[name=exam-choice]').click();
  find(action('confirm')).click();
  await waitFor(() => find('dialog[open] '+action('submit')));
  assert(all('dialog li').length === 5,'La confirmación no enumera las consignas en blanco');
  find('dialog [data-action=close]').click();
  await waitFor(() => !find('dialog[open]'));
  const hs = await question(2);
  assert(hs.getOption('mode') === 'haskell','Falta el modo Haskell');
  hs.setValue('edades :: [Mascota] -> [Int]\nedades _ = True');
  find(action('compile')).click();
  await waitFor(() => find('#compilation .fail') && find('#compilation pre'));
  hs.setValue('edades :: [Mascota] -> [Int]\nedades = map edad');
  find(action('compile')).click();
  await waitFor(() => find('#compilation .pass'));
  await question(3);
  for (const i of [2,0]) find(`[name=exam-choice][value="${i}"]`).click();
  (await question(4)).setValue('abuelo(A, N) :- progenitor(A, P), progenitor(P, N).');
  (await question(5)).setValue('object pepita {\n  var energia = 100\n  method energia() = energia\n  method volar(km) { energia = energia - km }\n}');
  await question(6);
  find('#exam-note').value = 'pepita → energia → 90';
  find('#exam-note').dispatchEvent(new Event('input',{bubbles:true}));
  await waitFor(() => all('.nav-item .answered').length === 6 && find('#exam-save').textContent === 'Guardado');
  const {current} = await window.__TAURI__.core.invoke('exam_status');
  assert(current.answered.length === 6 && current.exam.id === 99,'Faltan respuestas en SQLite');
  const saved = await window.__TAURI__.core.invoke('exam_view',{attempt:current.attempt});
  assert(saved.parts[1].items[0].saved.content === '0:2','Multiselección sin ordenar');
  assert(saved.parts[0].items[0].saved.content === 'Una función de orden superior','Opción sin texto');
  assert((await question(2)).getValue().includes('map edad'),'Se perdió la solución');
  // A confirmation dialog must not delay delivery.
  find(action('confirm')).click();
  await waitFor(() => find('dialog[open] '+action('submit')));
  await waitFor(() => find('.grading') && !find('dialog[open]'),75);
  await waitFor(() => find('.score-card'),90);
  assert(find('.total').textContent === '9,00' && find('.score-card h2').textContent === 'Aprobado',
    'Nota inesperada · '+find('.results').innerText);
  assert(find('.page-title').textContent.includes('Se entregó solo a las'),'Falta la hora de entrega automática');
  assert(all('.score-card .mark').length === 4,'Faltan los mínimos');
  find('.review-row[data-id="5"]').click();
  await waitFor(() => find('.review-detail .language-wollok'));
  assert(all('.review-detail .pass').length === 3,'Faltan las pruebas de Wollok');
  find('.review-detail '+action('review')).click();
  await waitFor(() => find('[name=criterion]'));
  assert(find('.review-detail').textContent.includes('pepita → energia → 90'),'Falta la nota');
  for (const input of all('[name=criterion]')) input.click();
  find(action('assess')).click();
  await waitFor(() => find('#rubric-status').textContent.includes('10,00/10,00'));
  find('.review-detail '+action('result')).click();
  await waitFor(() => find('.total')?.textContent === '10,00');
  find('main [data-action=book]').click();
  await waitFor(() => find('.history .attempt .num')?.textContent === '10,00/10,00');
  find('.attempt').click();
  await waitFor(() => find('.total')?.textContent === '10,00');
  find('main [data-action=book]').click();
  await start();
  find('[name=exam-choice]').click();
  find(action('abandon')).click();
  (await waitFor(() => find('dialog[open] '+action('delete')))).click();
  await waitFor(() => find('.history .attempt'));
  const list = await window.__TAURI__.core.invoke('exam_list');
  assert(all('.attempt').length === 1 && list.history.length === 1 && list.history[0].attempt === current.attempt,
    'Abandonar cambió el historial');
  assert(!(await window.__TAURI__.core.invoke('exam_status')).current,'Quedó un intento abierto');
  window.testResult = 'ok';
})().catch(error => { window.testResult = String(error); });
