(async()=>{
  async function waitFor(find){
    window.testStep=String(find);
    for(let i=0;i<250;i++){const result=document.getElementById('main').getAttribute('aria-busy') !== 'true' && find();if(result)return result;await new Promise(done=>setTimeout(done,100));}
    throw Error(document.body.innerText.slice(-600));
  }
  for(const id of ['principles-ok','license-ok','accept'])document.getElementById(id).click();
  // Both books are available in the library.
  await waitFor(()=>document.querySelector('.hero [data-shelf="starter:3"]'));
  (await waitFor(()=>document.querySelector('[data-shelf="starter:2"]'))).click();
  await waitFor(()=>document.querySelector('main h1')?.textContent==='Objetos: recuperatorio');
  (await waitFor(()=>document.querySelector('[data-chapter="201"]'))).click();
  (await waitFor(()=>document.querySelector('h2 [data-guide="11"]'))).click();
  (await waitFor(()=>document.querySelector('.exercise-list [data-ex="1104"]'))).click();
  const wrong=await waitFor(()=>document.querySelector('input[name="choice"][value="100"]'));
  wrong.click();
  document.querySelector('[data-action=test]').click();
  await waitFor(()=>document.querySelector('#result h2')?.textContent==='Respuesta incorrecta');
  // A wrong answer explains the chosen option and reveals the correct one with its reasoning.
  const feedback=document.querySelector('#result').textContent;
  if(!feedback.includes('Por qué no es correcta') || !feedback.includes('La respuesta correcta') || !feedback.includes('Reasignar')) throw Error('Falta la corrección: '+feedback);
  if(!document.querySelector('label.option-wrong input[value="100"]') || !document.querySelector('label.option-right input[value="80"]')) throw Error('Faltan las marcas de las opciones');
  if(!document.querySelector('.statement').textContent.includes('Código del enunciado')) throw Error('Falta el código del parcial en el ejercicio');
  document.querySelector('input[name="choice"][value="80"]').click();
  document.querySelector('[data-action=test]').click();
  await waitFor(()=>document.querySelector('#result h2')?.textContent==='Ejercicio resuelto' && document.querySelector('#result').textContent.includes('Reasignar'));
  // A solved exercise is marked as such in its own title.
  await waitFor(()=>document.querySelector('#exercise-status .chip.pass'));
  (await waitFor(()=>document.querySelector('.study-title [data-guide]'))).click();
  await waitFor(()=>document.querySelector('.exercise-list [data-ex="1104"] .status')?.textContent==='Resuelto');
  // The guide carries on after the solved exercise instead of reopening it.
  if(!document.querySelector('.actions [data-ex="1105"]')) throw Error('La guía no sigue con lo pendiente');
  // Choosing without sending and pressing «Siguiente ejercicio» corrects first.
  (await waitFor(()=>document.querySelector('.exercise-list [data-ex="1101"]'))).click();
  (await waitFor(()=>document.querySelector('input[name="choice"][value^="La referencia ariel contiene"]'))).click();
  document.querySelector('[data-action=next]').click();
  await waitFor(()=>document.querySelector('#result h2')?.textContent==='Respuesta incorrecta');
  if(!document.querySelector('[data-ex="1101"] .state.wrong')) throw Error('La barra no marca el error');
  document.querySelector('[data-action=next]').click();
  await waitFor(()=>document.querySelector('.step[aria-current][data-ex="1102"]'));
  if(document.querySelector('#runner')) throw Error('Las preguntas no necesitan Docker');
  // «Siguiente ejercicio» skips what is already solved: from 3 it goes to 5, past the solved 4.
  (await waitFor(()=>document.querySelector('#exercise-progress [data-ex="1103"]'))).click();
  await waitFor(()=>document.querySelector('.step[aria-current][data-ex="1103"]'));
  document.querySelector('[data-action=next]').click();
  await waitFor(()=>document.querySelector('.step[aria-current][data-ex="1105"]'));
  // Revisit a solved exercise, then reload both library and open_book from Rust.
  (await waitFor(()=>document.querySelector('#exercise-progress [data-ex="1104"]'))).click();
  await waitFor(()=>document.querySelector('.step[aria-current][data-ex="1104"]'));
  document.querySelector('.brand').click();
  (await waitFor(()=>document.querySelector('.hero h2 [data-shelf="starter:2"]'))).click();
  await waitFor(()=>document.querySelector('.book'));
  if(!document.querySelector('.book [data-ex="1105"]')) throw Error('La portada no sigue con lo pendiente');
  document.querySelector('.brand').click();
  (await waitFor(()=>document.querySelector('.hero [data-resume="1105"]'))).click();
  await waitFor(()=>document.querySelector('.step[aria-current][data-ex="1105"]'));
  (await waitFor(()=>document.querySelector('.study-title [data-guide]'))).click();
  await waitFor(()=>document.querySelector('.exercise-list [data-ex="1101"] .status')?.textContent==='Incorrecto');
  document.querySelector('[data-action=book]').click();
  (await waitFor(()=>document.querySelector('[data-chapter="201"]'))).click();
  const tally=(await waitFor(()=>document.querySelector('h2 [data-guide="11"]'))).closest('section').querySelector('.tally')?.textContent;
  if(tally!=='1 de 12 resueltos') throw Error('La lección no marca lo resuelto: '+tally);
  (await waitFor(()=>document.querySelector('h2 [data-guide="12"]'))).click();
  (await waitFor(()=>document.querySelector('.exercise-list [data-ex="1202"]'))).click();
  const cm=await waitFor(()=>document.querySelector('#solution .CodeMirror')?.CodeMirror);
  if(!cm.getValue().includes('forEach')) throw Error('Falta el código inicial');
  if(cm.getOption('mode')!=='wollok') throw Error('Modo de CodeMirror: '+cm.getOption('mode'));
  // The given code stays visible next to the statement, without a tab.
  const given=document.querySelector('.given-code .CodeMirror')?.CodeMirror;
  if(!given || !given.getValue().includes('sinProfesion')) throw Error('Falta el código ya cargado');
  document.querySelector('.brand').click();
  (await waitFor(()=>document.querySelector('[data-shelf="starter:3"]:not([data-resume])'))).click();
  await waitFor(()=>document.querySelector('main h1')?.textContent==='Final de Paradigmas');
  if(document.querySelector('.book [data-chapter="201"], .book [data-guide="11"]') ||
    catalog.book.guides.some(g=>g.id===11)) throw Error('El final muestra guías del recuperatorio');
  // Every previous question has its topic now: the temporary «Banco anterior» is gone.
  await waitFor(()=>document.querySelector('.book [data-chapter="303"]'));
  if(document.querySelector('[data-chapter="305"]') || catalog.book.guides.some(g=>g.id===41||g.id===42))
    throw Error('Sigue el banco anterior');
  document.querySelector('.book [data-chapter="303"]').click();
  await waitFor(()=>document.querySelector('.topic [data-ex="7201"]') && document.querySelector('.topic [data-ex="8101"]'));
  window.testResult='ok';
})().catch(e=>{window.testResult=String(e)});
