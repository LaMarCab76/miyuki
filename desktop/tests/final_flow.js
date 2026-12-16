(async () => {
  const find = selector => document.querySelector(selector);
  async function waitFor(check) {
    window.testStep = String(check);
    for (let i = 0; i < 300; i++) {
      const result = !find('main[aria-busy=true]') && check();
      if (result) return result;
      await new Promise(resolve => setTimeout(resolve,100));
    }
    throw Error(window.testStep+' · '+document.body.innerText.slice(-500));
  }
  for (const id of ['principles-ok','license-ok','accept']) find('#'+id).click();
  const expectText = (selector,text) => {
    if (!find(selector)?.textContent.includes(text)) throw Error(`Falta «${text}» en ${selector}`);
  };
  const shelf = await waitFor(() => find('.hero h2 [data-shelf="starter:3"]'));
  expectText('.hero .btn.primary','Empezar');
  expectText('.hero .next strong','Funcional · Teoría');
  shelf.click();
  const expectSimulation = async () => {
    const button = await waitFor(() => find('.sim-block [data-action=exam-setup]:enabled'));
    if (!button.textContent.includes('Preparar simulacro')) throw Error('Falta el acceso al simulacro');
  };
  const chapter = await waitFor(() => find('.book [data-chapter="301"]'));
  if (!chapter.textContent.includes('Funcional')) throw Error('Índice del final incompleto');
  await expectSimulation();
  expectText('.book .page-title [data-ex="5101"]','Empezar');
  // Funcional: 7 topics (51 to 57), each with its reading and three exercises.
  if (document.querySelectorAll('.chapters .chapter').length !== 4 ||
      chapter.querySelector('[role=meter]')?.getAttribute('aria-valuetext') !== '0 de 28') throw Error('Faltan paradigmas o su progreso');
  chapter.click();
  const first = await waitFor(() => find('.topic.active .step[data-ex="5101"]'));
  expectText('.page-title [data-ex="5101"]','Empezar');
  expectText('.topic.active .frequency','Módulo 1 · En finales · Baja');
  if (!first.querySelector('.state.current') || document.querySelectorAll('.topic.active .step .state.pending').length !== 3) throw Error('Faltan marcas del tema');
  if (document.querySelectorAll('.theme-list .topic').length !== 7) throw Error('Faltan temas de Funcional');
  // The sample journey continues on the types topic, the last one of the chapter.
  const reading = find('.topic .step[data-ex="5701"]');
  if (!reading.closest('.topic').querySelector('.frequency').textContent.includes('Módulo 7 · 9/13')) throw Error('Falta la frecuencia de Tipos');
  reading.click();
  await waitFor(() => find('.article .final-heading') && find('.article .language-haskell [class^=cm-]'));
  if (document.querySelectorAll('.steps button').length !== 4) throw Error('Faltan pasos');
  expectText('.article [data-action=read]','Ejercicio fácil');
  find('.article [data-action=read]').click();
  await waitFor(() => find('.step[aria-current][data-ex="5702"]'));
  expectText('.statement .eyebrow','Nivel Fácil');
  expectText('[data-action=next]','Siguiente');
  if (find('#runner')) throw Error('Una pregunta muestra el evaluador');
  if (!find('[data-ex="5701"] .done') || !find('.statement').textContent.includes('27/07/2024')) throw Error('Falta lectura o fuente');
  find('input[value="cura :: String -> [String] -> [String]"]').click();
  find('#submit').click();
  await waitFor(() => find('#result .choice-right') && find('[data-ex="5702"] .wrong'));
  find('input[value="cura :: Eq a => a -> [a] -> [a]"]').click();
  find('#submit').click();
  await waitFor(() => find('#result h2')?.textContent === 'Ejercicio resuelto');
  find('[data-action=next]').click();
  await waitFor(() => find('.step[aria-current][data-ex="5703"]') && find('#solution .CodeMirror'));
  const runner = await waitFor(() => find('#runner[data-state]:not([data-state=checking])'));
  if (!runner.getClientRects().length || !runner.textContent.includes('Haskell')) throw Error('No se ve el estado de Haskell');
  expectText('.statement .eyebrow','Nivel Parcial');
  await window.__TAURI__.core.invoke('runner_status',{languages:['haskell']});
  if (!/Listo|Detenido|Falta la imagen|Docker apagado|No disponible/.test(runner.textContent)) throw Error('El evaluador no dice su estado');
  for (const [selector,label] of [['.given-code','Código ya cargado'],['#solution','Editor de la solución']]) {
    const input = find(selector+' .CodeMirror')?.CodeMirror.getInputField();
    if (input?.getAttribute('aria-label') !== label) throw Error('Editor sin nombre accesible en '+selector);
  }
  // On macOS Tauri injects this shortcut and calls the permission-gated WebView zoom command.
  if (/Mac/.test(navigator.userAgent)) {
    const width = innerWidth;
    const shortcut = key => window.dispatchEvent(new KeyboardEvent('keydown',{key,metaKey:true}));
    for (const zoom of [1.2,1.4,1.6,1.8,2]) {
      shortcut('+');
      await waitFor(() => Math.abs(innerWidth - width/zoom) <= 1);
      // Not requestAnimationFrame: WebKit pauses it while the test window is hidden or covered.
      await new Promise(done => setTimeout(done, 150));
      for (const el of document.querySelectorAll('html, body, main, .workspace, .statement, .workbench')) {
        if (el.scrollWidth <= el.clientWidth) continue;
        // WebKit rounds fractional widths differently at some zoom levels. Check actual scroll too.
        el.scrollLeft = 2;
        if (el.scrollLeft || el.scrollWidth > el.clientWidth + 1) {
          throw Error(`Desborde horizontal en ${el.id || el.className || el.tagName} con zoom al ${Math.round(zoom*100)} %`);
        }
      }
    }
    shortcut('0');
    await waitFor(() => innerWidth === width);
  }
  runner.click();
  await waitFor(() => find('dialog[open] [data-action=prepare]'));
  find('dialog [data-action=close]').click();
  await waitFor(() => !find('dialog[open]'));
  find('.step[data-ex="5702"]').click();
  await waitFor(() => find('.step[aria-current][data-ex="5702"] .done') && find('#exercise-status .pass') && find('.option-right input:checked'));

  // Back on the reading, the next pending step is Parcial, past the solved Fácil.
  find('.step[data-ex="5701"]').click();
  await waitFor(() => find('.step[aria-current][data-ex="5701"]') && find('.article [data-action=read]'));
  expectText('.article [data-action=read]','Parcial');
  find('.article [data-action=read]').click();
  await waitFor(() => find('.step[aria-current][data-ex="5703"]'));

  // An incorrect multiple selection shows both kinds of mistakes and the complete answer.
  find('.step[data-ex="5704"]').click();
  (await waitFor(() => find('input[type=checkbox][name=choice][value="0"]'))).click();
  find('#submit').click();
  await waitFor(() => find('#result .choice-right'));
  expectText('.statement .eyebrow','Nivel Final');
  expectText('.statement .eyebrow','Selección múltiple');
  expectText('[data-action=next]','Ver cierre de Funcional');
  for (const label of ['Marcaste de más','Te faltó marcar','Las correctas']) {
    if (!find('#result').textContent.includes(label)) throw Error('Falta '+label);
  }
  if (!find('.option-wrong input:checked') || !find('.option-right input:not(:checked)')) throw Error('Faltan marcas de multiselección');
  find('[data-action=next]').click();
  await waitFor(() => find('main h1')?.textContent === 'Cierre de Funcional');
  if (!find('[data-chapter="302"]')) throw Error('Falta el cierre del paradigma');
  await expectSimulation();
  expectText('[data-chapter="302"]','Ir a Lógico');
  if (find('.card.chapter [role=meter]')?.getAttribute('aria-valuetext') !== '2 de 28') throw Error('Progreso de cierre incorrecto');
  expectText('.card.chapter .sub','Temas completos · 0 de 7');
  find('[data-chapter="302"]').click();
  (await waitFor(() => find('.topic [data-ex="6601"]'))).click();
  await waitFor(() => find('.article .language-prolog [class^=cm-]'));
  find('[data-action=book]').click();
  (await waitFor(() => find('.book [data-chapter="303"]'))).click();
  (await waitFor(() => find('.topic [data-ex="7201"]'))).click();
  await waitFor(() => find('.article .language-wollok [class^=cm-]'));
  // Reopen via library and open_book so all marks come from persisted progress.
  find('.brand').click();
  const resume = await waitFor(() => find('.hero h2 [data-shelf="starter:3"]'));
  expectText('.hero .btn.primary','Continuar');
  expectText('.hero-label','En curso');
  expectText('.hero .next strong','Objetos · Teoría');
  resume.click();
  (await waitFor(() => find('.book [data-chapter="301"]'))).click();
  await waitFor(() => find('.topic .steps [data-ex="5701"] .state.done') &&
    find('.topic .steps [data-ex="5702"] .state.done') && find('.topic .steps [data-ex="5704"] .state.wrong'));
  // The chapter resumes on its first pending step: the first topic was never opened.
  expectText('.page-title [data-ex="5101"]','Continuar');
  window.testResult = 'ok';
})().catch(error => { window.testResult = String(error); });
