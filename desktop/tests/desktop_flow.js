(async () => {
  const waitFor = async check => {
    for (let i = 0; i < 300; i++) {
      const result = document.getElementById('main').getAttribute('aria-busy') !== 'true' && check();
      if (result) return result;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    throw new Error('Tiempo agotado: '+document.body.innerText.slice(-650));
  };
  for (const id of ['principles-ok','license-ok','accept']) document.getElementById(id).click();
  // The starter organization stays in Settings, outside the library.
  (await waitFor(() => document.querySelector('.library') && document.querySelector('[data-action=settings]'))).click();
  (await waitFor(() => document.querySelector('[data-action=catalog]'))).click();
  const org = await waitFor(() => document.getElementById('org'));
  org.value = '1';
  org.dispatchEvent(new Event('change', {bubbles: true}));
  (await waitFor(() => document.querySelector('[data-chapter="1"]'))).click();
  (await waitFor(() => document.querySelector('h2 [data-guide="1"]'))).click();
  (await waitFor(() => document.querySelector('.exercise-list button[data-ex="3"]'))).click();
  const cm = await waitFor(() => document.querySelector('.CodeMirror')?.CodeMirror);
  const initial = cm.getValue();
  cm.setValue('doble x = x * 2');
  document.querySelector('[data-tab="console-tab"]').click();
  if (!document.querySelector('#solution').hidden || document.querySelector('#console-tab').hidden) throw Error('Consola no visible');
  if (!document.querySelector('#include-solution')?.checked) throw Error('La consola no incluye la solución');
  document.querySelector('#query').value = 'doble 4';
  document.querySelector('#console button').click();
  await waitFor(() => /^8$/m.test(document.querySelector('#console-log').textContent));
  if (document.querySelector('#exercise-status .pass')) throw Error('Una consulta resolvió el problema');
  document.querySelector('[data-tab="solution"]').click();
  if (cm.getValue() !== 'doble x = x * 2') throw Error('Cambiar de pestaña perdió la solución');
  const height = cm.getWrapperElement().clientHeight;
  document.querySelector('button[data-action=test]').click();
  await waitFor(() => document.querySelector('#result h2')?.textContent.includes('Ejercicio resuelto'));
  if (document.querySelectorAll('#result .results-list li').length !== 3) throw Error('Faltan pruebas de Haskell');
  if (!height || height !== cm.getWrapperElement().clientHeight) throw Error('El resultado achicó el editor');
  await waitFor(() => document.getElementById('main').getAttribute('aria-busy') !== 'true');
  document.querySelector('.study-title [data-guide]').click();
  await waitFor(() => document.querySelector('.exercise-list [data-ex="3"] .status')?.textContent === 'Resuelto');
  document.querySelector('.exercise-list [data-ex="3"]').click();
  await waitFor(() => document.querySelector('.CodeMirror')?.CodeMirror.getValue() === 'doble x = x * 2');
  document.querySelector('.study-title [data-guide]').click();
  (await waitFor(() => document.querySelector('[data-action=reset]'))).click();
  (await waitFor(() => document.querySelector('[data-action=confirm-reset]'))).click();
  await waitFor(() => document.querySelector('.exercise-list [data-ex="3"] .status')?.textContent === 'Pendiente');
  document.querySelector('.exercise-list [data-ex="3"]').click();
  const fresh = await waitFor(() => document.querySelector('#solution .CodeMirror')?.CodeMirror);
  if (fresh.getValue() !== initial || document.querySelector('#result h2')) throw Error('Reiniciar no borró el borrador o el resultado');
  // A remembered org 1 has no shelf and selecting the same value fires no change event.
  document.querySelector('.brand').click();
  (await waitFor(() => document.querySelector('.library') && document.querySelector('[data-action=settings]'))).click();
  (await waitFor(() => document.querySelector('dialog[open] [data-action=catalog]'))).click();
  (await waitFor(() => document.querySelector('#org')?.value === '1' && document.querySelector('dialog[open] [data-action=book]'))).click();
  await waitFor(() => document.querySelector('.book [data-chapter="1"]'));
  window.testResult = 'ok';
})().catch(error => {window.testResult = String(error);});
