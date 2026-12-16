// Synthetic cases not present in the sample catalog. Runs inside the isolated preview.
(async () => {
  const assert = (value,message) => { if (!value) throw Error(message); };
  const q = selector => document.querySelector(selector);
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve));

  legal.accepted = false;
  showLicense();
  $('principles-ok').click();
  panel.close(); // A non-cancelable Escape closes the dialog even after preventDefault.
  await frame();
  assert(panel.open && $('accept').disabled && $('principles-ok').checked,'Licencia obligatoria');
  legal.accepted = true;
  panel.close();

  const complete = {...sample.library.shelves[0],complete:true,next:null};
  assert(cover(complete).includes('Repasar el libro'),'Portada completa');
  await showExercise(5702);
  q('.option input').click();
  await perform('next');
  q('[data-action=next]').dispatchEvent(new MouseEvent('click',{bubbles:true,detail:2}));
  await frame();
  assert(current.id === 5702 && q('#result .fail') && $('verdict').textContent === 'Respuesta incorrecta','Doble clic');

  const snapshot = structuredClone(sample.overview);
  snapshot.scope = 'test:extra';
  snapshot.moved = {4203:5702,4111:5703,4101:5704,4102:6602};
  snapshot.progress = {5704:false,6602:false};
  snapshot.unchanged_copies = {4102:6602};
  const key = id => draftKey(snapshot.scope,id);
  for (const [id,text] of [[4203,'answer'],[4111,'old'],[5703,'new'],[4101,'stale'],[4102,'pending']]) {
    localStorage.setItem(key(id),text);
  }
  useOverview(snapshot);
  assert(localStorage.getItem(key(5703)) === 'new' && localStorage.getItem(key(5702)) === 'answer' &&
    localStorage.getItem(key(4203)) === null,'Migración de borradores');
  assert(localStorage.getItem(key(5704)) === null && localStorage.getItem(key(6602)) === 'pending','Prioridad de SQLite');

  const original = guideOf(57), chapter = chapterOf(original.chapter_id);
  const later = {...original,id:75,name:'Después',number:4};
  const extra = entries(original).map(e => ({...e,id:e.id+1800,guide:75}));
  catalog.book.guides.push(later);
  catalog.book.exercises.push(...extra);
  catalog.progress[7501] = true;
  const next = nextStep({guide:original,chapter,entry:entries(original).at(-1)});
  assert(next.id === 7502 && next.label === 'Siguiente tema: Después','Siguiente tema');
  assert(nextStep({guide:later,chapter,entry:extra.at(-1)}).closing,'Cierre');
  catalog.progress[5702] = true;
  assert(nextStep({guide:original,chapter,entry:entries(original)[0]}).id === 5703,'Saltear resuelto');

  const drafts = new Map();
  const calls = [], stub = window.__TAURI__.core.invoke;
  let ex = {...sample.exercises[5703]}, finish;
  window.__TAURI__.core.invoke = async (command,args) => {
    calls.push([command,structuredClone(args)]);
    switch (command) {
      case 'library': return {shelves:[...sample.library.shelves,{available:false,file:'desconectado.sqlite3'}]};
      case 'exercise': return {exercise:ex,draft:drafts.get(args.id) ?? null,result:null,submitted:null};
      case 'runner_status': return [{state:'docker_off',language:ex.language,detail:'Prueba'}];
      case 'prepare_runners': return new Promise(resolve => { finish = resolve; });
      case 'evaluate': return {status:'passed',out:'Salida',tests:[{status:'passed',title:'Un caso'}]};
      case 'save_draft': drafts.set(args.id,args.content); return;
      default: return stub(command,args);
    }
  };
  await showLibrary();
  assert(main.textContent.includes('Reconectá el volumen'),'Catálogo ausente');
  await showExercise(5703);
  await writes;
  assert(content() === 'new' && $('runner').dataset.state === 'docker_off','Borrador');
  const chip = $('runner').firstChild;
  await checkRunner(current);
  assert(chip === $('runner').firstChild && !$('runner-status').textContent,'Anuncio repetido');
  await perform('runner');
  await perform('prepare');
  assert(!main.hasAttribute('aria-busy') && $('preparation').offsetHeight && $('submit').disabled &&
    q('#console button').disabled,'Preparación en segundo plano');
  await perform('runner');
  assert(q('[data-action=prepare]').disabled,'Preparación duplicada');
  await perform('close');
  await perform('chapter',chapter.id);
  assert(q('.topic.active'),'Navegación bloqueada');
  await perform('exercise',5703);
  await perform('prepare');
  const preparations = calls.filter(([command]) => command === 'prepare_runners');
  assert(preparations.length === 1 && !preparations[0][1].warm &&
    preparations[0][1].languages[0] === 'haskell','Una preparación por lenguaje');
  finish([{state:'error',language:'haskell',error:'Error de otra vista'}]);
  await frame();
  // The outcome is announced, but never painted onto another view's status.
  assert($('notice').textContent === 'Evaluador de Haskell: Error de otra vista' &&
    $('runner').dataset.state === 'docker_off' && !$('submit').disabled,'Resultado tardío');
  notice();
  await perform('prepare');
  finish([{state:'ready',language:'haskell'}]);
  await frame();
  assert($('runner').dataset.state === 'ready' && $('preparation').textContent === 'Evaluador de Haskell listo.' &&
    !$('submit').disabled,'Evaluador listo');

  q('[data-tab=console-tab]').click();
  $('include-solution').checked = false;
  $('query').value = '1+2';
  q('#console button').focus();
  await perform('query');
  assert(document.activeElement === q('#console button'),'Foco al ejecutar');
  $('include-solution').checked = true;
  $('query').value = '1+3';
  await perform('query');
  const queries = calls.filter(([command]) => command === 'evaluate').map(([,args]) => args);
  assert(queries[0].content === '' && queries[1].content === 'new' && queries[1].cookie[0] === '1+2','Consulta con historial');
  q('[data-tab=solution]').click();
  $('submit').focus();
  await perform('test');
  assert(document.activeElement === $('submit') && $('verdict').textContent === 'Ejercicio resuelto · 1 de 1 prueba','Foco y veredicto');
  drafts.clear();
  for (const kind of ['Interactive','Playground']) {
    ex = {...ex,kind};
    await showExercise(5703);
    $('query').value = 'test';
    await perform(kind === 'Interactive' ? 'try' : 'query');
    assert(!$('solution') && $('console-log').innerText.includes('Salida'),'Consola '+kind);
  }
  ex = {...ex,kind:'Problem',editor:6,initial:'one',queriable:false,comment_type:'haskell'};
  await showExercise(5703);
  q('#files button').click();
  await writes;
  assert(files.valid() && content().includes('archivo2'),'Agregar archivo');
  for (const name of ['','#','<','>']) {
    q('#files input').value = name;
    q('#files input').dispatchEvent(new Event('input'));
    await writes;
    const host = document.createElement('div');
    sectionEditor(host,'haskell',content(),() => {});
    assert(!files.valid() && host.querySelectorAll('textarea').length === 2 &&
      host.querySelector('textarea').value === 'one','Borrador con nombre inválido');
  }
  drafts.clear();
  ex = {...ex,editor:5,initial:''};
  await showExercise(5703);
  await perform('test');
  assert($('source').hidden && $('result').textContent.includes('resuelto'),'Editor 5');
  await showLibrary();
})();
