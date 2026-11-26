(async()=>{
  async function waitFor(find){
    window.testStep=String(find);
    for(let i=0;i<250;i++){const result=document.getElementById('main').getAttribute('aria-busy') !== 'true' && find();if(result)return result;await new Promise(done=>setTimeout(done,100));}
    throw Error(document.body.innerText.slice(-600));
  }
  for(const id of ['principles-ok','license-ok','accept'])document.getElementById(id).click();
  (await waitFor(()=>document.querySelector('h3 [data-chapter="4"]'))).click();
  (await waitFor(()=>document.querySelector('h4 [data-guide="14"]'))).click();
  (await waitFor(()=>document.querySelector('.progress-listing [data-ex="115"]'))).click();
  const answer=await waitFor(()=>document.querySelector('input[name="choice"]'));
  answer.click();
  document.querySelector('[data-action=test]').click();
  await waitFor(()=>document.querySelector('#result h4')?.textContent==='Ejercicio resuelto');
  await waitFor(()=>document.getElementById('main').getAttribute('aria-busy')!=='true');
  document.querySelector('[data-action=guide]').click();
  await waitFor(()=>document.querySelector('.progress-listing [data-ex="115"] .status')?.textContent==='Resuelto');
  document.querySelector('.progress-listing [data-ex="115"]').click();
  await waitFor(()=>document.querySelector('input[name="choice"]:checked') && document.querySelector('#result h4')?.textContent==='Ejercicio resuelto');
  window.testResult='ok';
})().catch(e=>{window.testResult=String(e)});
