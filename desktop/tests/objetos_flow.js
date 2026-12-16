(async()=>{
  async function waitFor(find){
    window.testStep=String(find);
    for(let i=0;i<250;i++){const result=document.getElementById('main').getAttribute('aria-busy') !== 'true' && find();if(result)return result;await new Promise(done=>setTimeout(done,100));}
    throw Error(document.body.innerText.slice(-600));
  }
  for(const id of ['principles-ok','license-ok','accept'])document.getElementById(id).click();
  // The final opens first; the recuperatorio is another book from the home page.
  await waitFor(()=>document.querySelector('.book-header h2')?.textContent==='Final de Paradigmas');
  (await waitFor(()=>document.querySelector('[data-org="2"]'))).click();
  await waitFor(()=>document.querySelector('.book-header h2')?.textContent==='Objetos: recuperatorio');
  (await waitFor(()=>document.querySelector('h3 [data-chapter="201"]'))).click();
  (await waitFor(()=>document.querySelector('h4 [data-guide="11"]'))).click();
  (await waitFor(()=>document.querySelector('.progress-listing [data-ex="1104"]'))).click();
  const wrong=await waitFor(()=>document.querySelector('input[name="choice"][value="100"]'));
  wrong.click();
  document.querySelector('[data-action=test]').click();
  await waitFor(()=>document.querySelector('#result h4')?.textContent==='Respuesta incorrecta');
  // A wrong answer explains the chosen option and reveals the correct one with its reasoning.
  const feedback=document.querySelector('#result').textContent;
  if(!feedback.includes('Por qué no es correcta') || !feedback.includes('La respuesta correcta') || !feedback.includes('Reasignar')) throw Error('Falta la corrección: '+feedback);
  if(!document.querySelector('label.option-wrong input[value="100"]') || !document.querySelector('label.option-right input[value="80"]')) throw Error('Faltan las marcas de las opciones');
  if(!document.querySelector('.exercise-assignment').textContent.includes('Código del enunciado')) throw Error('Falta el código del parcial en el ejercicio');
  document.querySelector('input[name="choice"][value="80"]').click();
  document.querySelector('[data-action=test]').click();
  await waitFor(()=>document.querySelector('#result h4')?.textContent==='Ejercicio resuelto' && document.querySelector('#result').textContent.includes('Reasignar'));
  // A solved exercise is marked as such in its own title.
  await waitFor(()=>document.querySelector('#exercise-status .solved-badge'));
  (await waitFor(()=>document.querySelector('[data-action=guide]'))).click();
  await waitFor(()=>document.querySelector('.progress-listing [data-ex="1104"] .status')?.textContent==='Resuelto');
  // The guide carries on after the solved exercise instead of reopening it.
  if(!document.querySelector('.actions [data-ex="1105"]')) throw Error('La guía no sigue con lo pendiente');
  // Choosing without sending and pressing «Siguiente ejercicio» corrects first.
  (await waitFor(()=>document.querySelector('.progress-listing [data-ex="1101"]'))).click();
  (await waitFor(()=>document.querySelector('input[name="choice"][value^="La referencia ariel contiene"]'))).click();
  document.querySelector('[data-action=next]').click();
  await waitFor(()=>document.querySelector('#result h4')?.textContent==='Respuesta incorrecta');
  if(!document.querySelector('[data-ex="1101"].danger')) throw Error('La barra no marca el error');
  document.querySelector('[data-action=next]').click();
  await waitFor(()=>document.querySelector('.exercise-title h1')?.textContent.startsWith('Ejercicio 2'));
  if(document.querySelector('[data-action=start]')) throw Error('Las preguntas no necesitan Docker');
  // «Siguiente ejercicio» skips what is already solved: from 3 it goes to 5, past the solved 4.
  (await waitFor(()=>document.querySelector('#exercise-progress [data-ex="1103"]'))).click();
  await waitFor(()=>document.querySelector('.exercise-title h1')?.textContent.startsWith('Ejercicio 3'));
  document.querySelector('[data-action=next]').click();
  await waitFor(()=>document.querySelector('.exercise-title h1')?.textContent.startsWith('Ejercicio 5'));
  // A solved exercise stays reachable, but reopening the app after visiting it lands on the next one to solve.
  (await waitFor(()=>document.querySelector('#exercise-progress [data-ex="1104"]'))).click();
  await waitFor(()=>document.querySelector('.exercise-title h1')?.textContent.startsWith('Ejercicio 4'));
  await refresh();
  if(!document.querySelector('.actions [data-ex="1105"]')) throw Error('La portada no sigue con lo pendiente');
  await resume();
  await waitFor(()=>document.querySelector('.exercise-title h1')?.textContent.startsWith('Ejercicio 5'));
  (await waitFor(()=>document.querySelector('[data-action=guide]'))).click();
  await waitFor(()=>document.querySelector('.progress-listing [data-ex="1101"] .status')?.textContent==='Incorrecto');
  document.querySelector('[data-action=book]').click();
  (await waitFor(()=>document.querySelector('h3 [data-chapter="201"]'))).click();
  const tally=(await waitFor(()=>document.querySelector('h4 [data-guide="11"]'))).parentElement.querySelector('.tally')?.textContent;
  if(tally!=='1 de 12 resueltos') throw Error('La lección no marca lo resuelto: '+tally);
  (await waitFor(()=>document.querySelector('h4 [data-guide="12"]'))).click();
  (await waitFor(()=>document.querySelector('.progress-listing [data-ex="1202"]'))).click();
  const cm=await waitFor(()=>document.querySelector('#solution .CodeMirror')?.CodeMirror);
  if(!cm.getValue().includes('forEach')) throw Error('Falta el código inicial');
  if(cm.getOption('mode')!=='wollok') throw Error('Modo de CodeMirror: '+cm.getOption('mode'));
  // The given code stays visible next to the statement, without a tab.
  const given=document.querySelector('.given-code .CodeMirror')?.CodeMirror;
  if(!given || !given.getValue().includes('sinProfesion')) throw Error('Falta el código ya cargado');
  // The final is a separate book, reachable from the home page.
  document.querySelector('[data-action=book]').click();
  (await waitFor(()=>document.querySelector('[data-org="3"]'))).click();
  await waitFor(()=>document.querySelector('.book-header h2')?.textContent==='Final de Paradigmas');
  if(document.querySelector('[data-guide="11"]')) throw Error('El final muestra guías del recuperatorio');
  // The previous questions wait in «Banco anterior» until every one has its new topic.
  (await waitFor(()=>document.querySelector('h3 [data-chapter="305"]'))).click();
  await waitFor(()=>document.querySelector('h4 [data-guide="41"]'));
  window.testResult='ok';
})().catch(e=>{window.testResult=String(e)});
