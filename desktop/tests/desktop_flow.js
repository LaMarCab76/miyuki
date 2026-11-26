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
  // The built-in catalog opens on the Objects book. The Haskell guide is organization 1.
  (await waitFor(() => document.querySelector('.book-header') && document.querySelector('[data-action=catalog]'))).click();
  const org = await waitFor(() => document.getElementById('org'));
  org.value = '1';
  org.dispatchEvent(new Event('change', {bubbles: true}));
  (await waitFor(() => document.querySelector('.actions [data-guide="1"]'))).click();
  (await waitFor(() => document.querySelector('.progress-listing button[data-ex="3"]'))).click();
  const cm = await waitFor(() => document.querySelector('.CodeMirror')?.CodeMirror);
  cm.setValue('doble x = x * 2');
  document.querySelector('[data-tab="console-tab"]').click();
  if (!document.querySelector('#solution').hidden || document.querySelector('#console-tab').hidden) throw Error('Consola no visible');
  document.querySelector('[data-tab="solution"]').click();
  if (cm.getValue() !== 'doble x = x * 2') throw Error('Cambiar de pestaña perdió la solución');
  document.querySelector('button[data-action=test]').click();
  await waitFor(() => document.querySelector('#result h4')?.textContent.includes('Ejercicio resuelto'));
  if (document.querySelectorAll('#result .results-list li').length !== 3) throw Error('Faltan pruebas de Haskell');
  await waitFor(() => document.getElementById('main').getAttribute('aria-busy') !== 'true');
  document.querySelector('[data-action=guide]').click();
  await waitFor(() => document.querySelector('.progress-listing [data-ex="3"] .status')?.textContent === 'Resuelto');
  document.querySelector('.progress-listing [data-ex="3"]').click();
  await waitFor(() => document.querySelector('.CodeMirror')?.CodeMirror.getValue() === 'doble x = x * 2');
  window.testResult = 'ok';
})().catch(error => {window.testResult = String(error);});
