'use strict';

let legal, occupied = false;

function showLicense() {
  const sections = [['Principios',legal.principles],['Licencia',legal.license],['GNU AGPL v3',legal.agpl],['Autores',legal.authors]]
    .map(([title,body]) => `<details><summary>${title}</summary><pre>${escape(body)}</pre></details>`).join('');
  if (legal.accepted) {
    panel.classList.remove('first-run');
    dialog('Acerca de Miyuki', sections + `<div class="actions">
      <a href="https://mumuki.org/">Mumuki</a>
      <a href="https://github.com/flbulgarelli/miyuki">Miyuki</a>
      <a href="https://github.com/mumuki/mumuki-laboratory">Laboratorio</a>
      <a href="https://discord.gg/Ak4ee7fcSM">Discord</a>${button('Cerrar','close')}</div>`);
    return;
  }
  panel.classList.add('first-run');
  dialog('Objetivos y principios de Miyuki', `<pre>${escape(legal.principles)}</pre>
    <details><summary>Licencia de Miyuki</summary><pre>${escape(legal.license)}\n${escape(legal.agpl)}</pre></details>
    <label><input id="principles-ok" type="checkbox"> Declaro haber leído y comprendido los objetivos y principios de Miyuki.</label>
    <label><input id="license-ok" type="checkbox"> Declaro haber leído y comprendido la licencia de Miyuki.</label>
    <div class="actions"><button class="btn primary" id="accept" data-action="accept" disabled>Aceptar</button><button class="btn" id="reject" data-action="quit">Rechazar</button></div>`);
}
panel.addEventListener('cancel', event => { if (!legal.accepted) event.preventDefault(); });
panel.addEventListener('close', () => {
  if (legal && !legal.accepted && !panel.open) {
    panel.showModal();
    panel.scrollTop = 0;
  }
});
panel.addEventListener('change', () => {
  if ($('accept')) $('accept').disabled = !$('principles-ok').checked || !$('license-ok').checked;
});

function settings() {
  dialog('Configuración', `<div class="stack">
    <label>Tema <select id="theme-mode">
      <option value="system">Seguir al sistema</option>
      <option value="light">Claro</option><option value="dark">Oscuro</option>
    </select></label>
    ${button('Catálogo','catalog','','folder')}${button('Acerca de Miyuki','about','','info')}
    ${button('Salir de Miyuki','quit','flat')}</div>
    <div class="actions">${button('Cerrar','close')}</div>`);
  $('theme-mode').value = localStorage.getItem(themeKey) || 'system';
}

function catalogMenu() {
  const options = catalog.organizations.map(o =>
    `<option value="${o.id}" ${catalog.book.org_id === o.id ? 'selected' : ''}>${escape(o.name)}</option>`).join('');
  dialog('Catálogo', `<p>${catalog.external ? 'Catálogo SQLite' : 'Catálogo incluido'} · ${escape(catalog.book.name)}</p>
    <label>Organización <select id="org">${options}</select></label>
    <div class="actions">
      ${button('Ver el libro','book','primary')}${button('Abrir catálogo SQLite…','open')}
      ${catalog.external ? button('Importar progreso de Electron…','import') + button('Volver al catálogo incluido','starter') : ''}
      ${button('Cerrar','close')}</div>`);
}

async function refreshBook() {
  useOverview(await invoke('overview'));
  panel.close();
  showBook();
}

async function launch() {
  useOverview(await invoke('overview'));
  if (await resumeExam()) return;
  await showLibrary();
  if (catalog.missing) notice('El catálogo anterior no está disponible. Reconectá el volumen o abrí otra copia.');
}

async function perform(action, id, resume) {
  if (occupied) return;
  occupied = true;
  notice();
  main.setAttribute('aria-busy','true');
  try {
    await writes;
    switch (action) {
      case 'exam-resume': await launch(); break;
      case 'exam-setup': await showExamSetup(); break;
      case 'exam-start': await startExam(); break;
      case 'exam-question': showExamQuestion(id); break;
      case 'exam-clear': clearExamChoice(); break;
      case 'exam-confirm': confirmExam(false); break;
      case 'exam-abandon': confirmExam(true); break;
      case 'exam-delete': await abandonExam(); break;
      case 'exam-submit': void deliverExam(activeExam); break;
      case 'exam-result': await openExamResult(id); break;
      case 'exam-review': showExamReview(id); break;
      case 'exam-rubric': showExamReview(id,true); break;
      case 'exam-assess': await assessExamItem(); break;
      case 'accept':
        await invoke('accept_license');
        legal.accepted = true;
        panel.close();
        panel.classList.remove('first-run');
        await launch();
        break;
      case 'close': panel.close(); break;
      case 'quit': await invoke('quit'); break;
      case 'about': showLicense(); break;
      case 'settings': settings(); break;
      case 'catalog': catalogMenu(); break;
      case 'library': await showLibrary(); break;
      case 'shelf': await openShelf(id,resume); break;
      case 'book': panel.close(); showBook(); break;
      case 'chapter': showChapter(id); break;
      case 'guide': showGuide(id); break;
      case 'exercise': await showExercise(id); break;
      case 'read': case 'next': await advance(); break;
      case 'test': case 'query': case 'try': await evaluate(action); break;
      case 'runner': runnerDialog(); break;
      case 'prepare':
        panel.close();
        void prepareRunner(current);
        break;
      case 'open':
        if (await invoke('choose_catalog')) await refreshBook();
        break;
      case 'org':
        await invoke('select_org',{id});
        await refreshBook();
        break;
      case 'starter':
        await invoke('starter');
        await refreshBook();
        break;
      case 'import': {
        const summary = await invoke('import_progress');
        if (summary) {
          await refreshBook();
          dialog('Progreso importado', `<p>${summary.imported} incorporados · ${summary.skipped} omitidos.</p>
            <p>Copia anterior</p><pre>${escape(summary.backup)}</pre>${button('Cerrar','close')}`);
        }
        break;
      }
      case 'reset':
        dialog('¿Reiniciar esta guía?', `<p>Se van a borrar los borradores, las respuestas y los resultados de esta guía en este libro.</p>
          <div class="actions">${button('Cancelar','close')}
          <button class="btn fail" data-action="confirm-reset" data-id="${id}">Reiniciar guía</button></div>`);
        break;
      case 'confirm-reset':
        await invoke('reset_guide',{scope:catalog.scope,guide:id});
        for (const ex of entries(guideOf(id))) localStorage.removeItem(draftKey(catalog.scope,ex.id));
        panel.close();
        useOverview(await invoke('overview'));
        showGuide(id);
        break;
    }
  } catch (error) {
    notice(String(error));
  } finally {
    occupied = false;
    main.removeAttribute('aria-busy');
  }
}

// The second click of a double-click must not act on what the first one just drew under the
// pointer (an option of the next exercise, another «Siguiente»).
document.addEventListener('click', event => {
  if (event.detail > 1 && performance.now() - rendered < 600) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}, true);

document.addEventListener('click', event => {
  const link = event.target.closest('a[href]');
  if (link) {
    event.preventDefault();
    invoke('open_reference',{href:link.getAttribute('href')}).catch(error => notice(String(error)));
    return;
  }
  const b = event.target.closest('button');
  if (!b || b.disabled) return;
  const d = b.dataset;
  if (d.action === 'theme') chooseTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  else if (d.action === 'exam-compile') void compileExamAnswer();
  else if (d.action === 'dismiss') {
    $('verdict').textContent = '';
    $('result').replaceChildren();
    $('result').removeAttribute('tabindex');
    ($('submit') || $('query'))?.focus();
  } else if (d.section) {
    $(d.section).focus({preventScroll:true});
    $(d.section).scrollIntoView({block:'start'});
  } else if (d.tab) selectTab(b);
  else if (d.shelf) perform('shelf',d.shelf,d.resume);
  else if (d.chapter) perform('chapter',Number(d.chapter));
  else if (d.ex) perform('exercise',Number(d.ex));
  else if (d.guide) perform('guide',Number(d.guide));
  else if (d.action) perform(d.action,Number(d.id));
});

document.addEventListener('keydown', event => {
  if (!event.target.matches('[data-tab]')) return;
  const tabs = [...main.querySelectorAll('[data-tab]')];
  const index = tabs.indexOf(event.target);
  const target = {ArrowLeft:index-1, ArrowRight:(index+1)%tabs.length, Home:0, End:-1};
  if (!Object.hasOwn(target,event.key)) return;
  event.preventDefault();
  selectTab(tabs.at(target[event.key]));
});

document.addEventListener('change', async event => {
  const field = event.target;
  if (field.id === 'theme-mode') chooseTheme(field.value);
  if (field.id === 'org') perform('org',Number(field.value));
  if (field.name === 'choice') {
    queueDraft();
    markChoices();
  }
  if (field.id === 'upload' && field.files[0]) {
    const source = $('source');
    try {
      const text = await field.files[0].text();
      if (source.isConnected) {
        source.value = text;
        queueDraft();
      }
    } catch (error) { notice(String(error)); }
  }
});
document.addEventListener('input', event => { if (event.target.id === 'source') queueDraft(); });
document.addEventListener('submit', event => {
  event.preventDefault();
  if (event.target.id === 'console') perform(current.exercise.kind === 'Interactive' ? 'try' : 'query');
});

(async () => {
  legal = await invoke('bootstrap');
  if (legal.accepted) await launch();
  else showLicense();
})().catch(error => notice(String(error)));
