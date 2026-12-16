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

  // A resumed view comes from the backend, with its own clock and no answer key.
  const fixture = structuredClone(sample.exam);
  const view = fixture.view, status = fixture.status;
  let releaseSave, submissions = 0, releaseGrade;
  const saved = [], delayed = new Promise(resolve => { releaseSave = resolve; });
  const submitted = {...fixture.result,attempt:view.attempt,auto:true,submitted_at:view.deadline,
    outcome:{...fixture.result.outcome,state:'grading'}};
  const progress = {total:3,done:1,failed:[],errors:[]};
  const wait = async check => {
    for (let i = 0; i < 180; i++) {
      if (check()) return;
      await new Promise(resolve => setTimeout(resolve,20));
    }
    throw Error(String(check));
  };
  let resumed = status.current, errorList = true, expiredSave = false;
  const automatic = {...fixture.result,attempt:view.attempt,started_at:view.started_at,auto:true,submitted_at:view.deadline};
  window.__TAURI__.core.invoke = async (cmd,args) => {
    calls.push([cmd,structuredClone(args)]);
    switch (cmd) {
      case 'exam_list':
        if (errorList) throw Error('Simulacro inválido');
        return fixture.list;
      case 'exam_status': return structuredClone({current:resumed,now:status.now});
      case 'exam_view': return structuredClone(view);
      case 'exam_result': return structuredClone(automatic);
      case 'save_exam_answer':
        if (expiredSave) throw Error('Se terminó el tiempo: el simulacro se entregó solo.');
        await delayed;
        saved.push(args);
        return;
      case 'check_compiles': return {compiles:true,out:'Advertencia\n<salida>'};
      case 'submit_exam':
        if (!submissions++) throw Error('No se confirmó la entrega');
        resumed = {...status.current,state:'grading',auto:true,submitted_at:view.deadline,progress};
        return structuredClone(submitted);
      case 'grade_exam':
        if (args.retry) return structuredClone(fixture.result);
        return new Promise(resolve => { releaseGrade = resolve; });
      case 'prepare_runners': return args.languages.map(language => ({language,state:'ready'}));
      default: return stub(cmd,args);
    }
  };
  useOverview(structuredClone(sample.overview));
  showBook();
  await frame();
  assert(q('.sim-block [role=alert]')?.textContent.includes('Simulacro inválido'),'Lista de simulacros inválida');
  errorList = false;
  fixture.list.exams[0].languages = ['wollok','haskell','prolog'];
  fixture.list.exams[0].minutes = 150;
  await showExamSetup();
  await wait(() => !$('exam-start').disabled);
  const preflight = calls.filter(([cmd]) => cmd === 'prepare_runners').at(-1)[1];
  assert(preflight.warm && preflight.languages[0] === 'haskell' && !$('timer') &&
    $('exam-time-rule').textContent.includes('2:30 h'),'Preparar Haskell antes del reloj');
  view.parts[0].items[1].initial = 'edades = undefined';
  view.parts[0].items[1].note = true;
  await launch();
  assert(q('.exam-nav .answered') && q('[name=exam-choice]:checked') && $('time').textContent === '0:00:40','Reanudar intento');
  const a = activeExam;
  for (const m of [30,10,5]) {
    a.endsAt = Date.now()+m*60000;
    tickExam(a);
    assert($('timer').dataset.urgency === String(m) && $('exam-status').textContent.includes(m+' min') &&
      getComputedStyle($('timer')).outlineStyle !== 'none','Aviso accesible de '+m+' minutos');
  }
  await perform('exam-question',2);
  assert(editor.getValue() === 'edades = undefined' && !q('#console, #result, #submit'),'Editor del simulacro');
  editor.setValue('edades = map edad');
  await compileExamAnswer();
  assert(q('#compilation .pass') && q('#compilation pre').textContent === 'Advertencia\n<salida>','Compila con advertencia');
  void autosaveExam(a);
  $('exam-note').value = 'Nota de prueba';
  $('exam-note').dispatchEvent(new Event('input'));
  await perform('exam-question',3);
  for (const i of [2,0]) q(`[name=exam-choice][value="${i}"]`).click();
  await perform('exam-confirm');
  assert(panel.open && panel.querySelectorAll('li').length === 3,'Lista de consignas en blanco');
  occupied = true;
  a.endsAt = Date.now();
  tickExam(a);
  await frame();
  assert(!panel.open && q('.grading h1').textContent === 'Entregando…' && !submissions &&
    $('exam-status').textContent.includes('terminó el tiempo'),'Entrega automática durante una escritura');
  releaseSave();
  await wait(() => releaseGrade && $('grading-label')?.textContent === 'Corrigiendo 2 de 3');
  occupied = false;
  assert(submissions === 2 && saved.length === 3 && saved[1].note === 'Nota de prueba' &&
    saved[2].content === '0:2' && !localStorage.getItem(examKey),'Guardado ordenado y reintento de entrega');
  progress.failed = ['prolog'];
  progress.errors = ['Se interrumpió la conexión'];
  releaseGrade(structuredClone(submitted));
  await wait(() => $('grade-retry'));
  assert(!q('.score-card') && q('.grading').textContent.includes('Prolog'),'No puntuar un evaluador caído');
  $('grade-retry').click();
  await wait(() => q('.score-card'));
  const warm = calls.filter(([cmd]) => cmd === 'prepare_runners').at(-1)[1];
  assert(warm.warm && warm.languages.join() === 'prolog' && q('.score-card .warn') && q('.total').textContent === '7,16',
    'Reintentar el lenguaje pendiente y mostrar nota provisoria');
  showExamReview(3);
  assert(main.textContent.includes('Tu elección') && main.textContent.includes('liga a los tres'),'Justificaciones de multiselección');
  showExamReview(5);
  assert(main.textContent.includes('Expected <85>') && q('.review-detail .language-wollok'),'Pruebas y solución');
  showExamReview(6);
  assert(q('.self-check') && main.textContent.includes('pepita -> energia -> 90'),'Respuesta y rúbrica');
  resumed = {...status.current,state:'grading',auto:true,submitted_at:view.deadline,progress};
  releaseGrade = null;
  await launch();
  await wait(() => releaseGrade);
  assert(q('.grading').textContent.includes(deliveryTime(resumed)),'Entrega automática al reabrir');
  releaseGrade(structuredClone(automatic));
  await wait(() => q('.score-card'));
  assert(q('.page-title').textContent.includes(deliveryTime(resumed)),'Hora de entrega en el resultado');

  // A save past the grace period has closed the attempt. Do not write or submit it again.
  expiredSave = true;
  resumed = status.current;
  await launch();
  q('[data-action=exam-clear]').click();
  await wait(() => q('.score-card'));
  assert(submissions === 2 && !activeExam && !localStorage.getItem(examKey),'Guardado fuera del margen');
  // No pending code means exam_status goes straight to null after close_expired.
  resumed = null;
  localStorage.setItem(examKey,JSON.stringify({attempt:view.attempt,started_at:view.started_at,pending:[]}));
  await showLibrary();
  await launch();
  assert(q('.score-card') && q('.page-title').textContent.includes(deliveryTime(automatic)),'Vencido sin código pendiente');
  await launch();
  assert(q('.library'),'No repetir la entrega al abrir de nuevo');
  const errorItem = structuredClone(fixture.result.parts[0].items[1]);
  for (const status of ['errored','aborted']) {
    errorItem.result = {status,out:'Error <prueba>'};
    const html = codeReview(errorItem);
    assert(html.includes('Error &lt;prueba&gt;') && !html.includes('0 de'),'Error del código');
  }
  for (const state of ['pending','runner_error']) {
    assert(itemScore({...errorItem,state,earned:null}) === 'Pendiente','Falla de infraestructura sin puntaje');
  }
  window.__TAURI__.core.invoke = stub;
  await showLibrary();
})();
