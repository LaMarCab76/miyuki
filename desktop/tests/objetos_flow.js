(async()=>{
  async function waitFor(find){
    window.testStep=String(find);
    for(let i=0;i<250;i++){const result=document.getElementById('main').getAttribute('aria-busy') !== 'true' && find();if(result)return result;await new Promise(done=>setTimeout(done,100));}
    throw Error(document.body.innerText.slice(-600));
  }
  for(const id of ['principles-ok','license-ok','accept'])document.getElementById(id).click();
  await waitFor(()=>document.querySelector('.book-header h2')?.textContent==='Objetos: recuperatorio');
  (await waitFor(()=>document.querySelector('h3 [data-chapter="201"]'))).click();
  (await waitFor(()=>document.querySelector('h4 [data-guide="11"]'))).click();
  (await waitFor(()=>document.querySelector('.progress-listing [data-ex="1104"]'))).click();
  const wrong=await waitFor(()=>document.querySelector('input[name="choice"][value="100"]'));
  wrong.click();
  document.querySelector('[data-action=test]').click();
  await waitFor(()=>document.querySelector('#result h4')?.textContent==='Revisá tu solución');
  document.querySelector('input[name="choice"][value="80"]').click();
  document.querySelector('[data-action=test]').click();
  await waitFor(()=>document.querySelector('#result h4')?.textContent==='Ejercicio resuelto' && document.querySelector('#result').textContent.includes('Reasignar'));
  (await waitFor(()=>document.querySelector('[data-action=guide]'))).click();
  await waitFor(()=>document.querySelector('.progress-listing [data-ex="1104"] .status')?.textContent==='Resuelto');
  document.querySelector('[data-action=book]').click();
  (await waitFor(()=>document.querySelector('h3 [data-chapter="201"]'))).click();
  (await waitFor(()=>document.querySelector('h4 [data-guide="12"]'))).click();
  (await waitFor(()=>document.querySelector('.progress-listing [data-ex="1202"]'))).click();
  const cm=await waitFor(()=>document.querySelector('.CodeMirror')?.CodeMirror);
  if(!cm.getValue().includes('forEach')) throw Error('Falta el código inicial');
  if(cm.getOption('mode')!=='wollok') throw Error('Modo de CodeMirror: '+cm.getOption('mode'));
  document.querySelector('[data-tab="extra"]').click();
  if(!document.getElementById('extra').textContent.includes('sinProfesion')) throw Error('Falta la Biblioteca');
  // The final is a separate book, reachable from the home page.
  document.querySelector('[data-action=book]').click();
  (await waitFor(()=>document.querySelector('[data-org="3"]'))).click();
  await waitFor(()=>document.querySelector('.book-header h2')?.textContent==='Final de Paradigmas');
  if(document.querySelector('[data-guide="11"]')) throw Error('El final muestra guías del recuperatorio');
  (await waitFor(()=>document.querySelector('h3 [data-chapter="301"]'))).click();
  await waitFor(()=>document.querySelector('h4 [data-guide="41"]'));
  window.testResult='ok';
})().catch(e=>{window.testResult=String(e)});
