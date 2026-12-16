'use strict';

function steps(guide, active) {
  return `<nav class="steps ${guide.paradigm ? '' : 'numbered'}" aria-label="Pasos de ${escape(guide.name)}">
    ${entries(guide).map((e,i) => {
      const here = e.id === active;
      const label = guide.paradigm ? levelOf(e) : i+1;
      const hint = `${label} · ${e.name} · ${statusOf(e)}`;
      return `<button data-ex="${e.id}" class="step" ${here ? 'aria-current="step"' : ''}
        title="${escape(hint)}" aria-label="${escape(hint)}">${mark(e,here)}${label}</button>`;
    }).join('<span class="join"></span>')}</nav>`;
}

function topicRow(guide, next) {
  const {frequency, frequency_note, modules} = guide;
  const metadata = [modules, frequency && (/^\d/.test(frequency) ? frequency : 'En finales · '+frequency)].filter(Boolean);
  const start = entries(guide)[0];
  return `<section class="card topic ${next?.guide === guide.id ? 'active' : ''}">
    <span class="topic-index">${String(guide.number).padStart(2,'0')}</span>
    <div><h2><button class="topic-name" data-ex="${start.id}">${escape(guide.name)}</button></h2>
      <div class="frequency row num">${metadata.length ? '<span class="dot"></span>' : ''}${escape(metadata.join(' · '))}</div>
      ${frequency_note ? `<p class="frequency">${escape(frequency_note)}</p>` : ''}
      <button class="link small" data-guide="${guide.id}">Ver guía ${icon('next')}</button>
    </div>${steps(guide,next?.id)}</section>`;
}

// Ordinary books keep their circular ordering. Topics have an explicit chapter boundary.
function nextStep({entry, guide, chapter}) {
  if (!guide.paradigm) {
    const list = ordinaryEntries();
    const from = list[list.indexOf(entry)+1]?.id ?? list[0].id;
    const e = pending(list, from, entry.id);
    return e ? {id:e.id, label:e.guide === guide.id ? 'Siguiente ejercicio' : 'Seguir con lo que falta'}
      : {label:'Volver a la guía'};
  }
  const list = entries(guide);
  const next = list.slice(list.indexOf(entry)+1).find(e => !solved(e));
  if (next) return {id:next.id, label:'Siguiente', level:levelOf(next)};
  const topics = guidesOf(chapter);
  const topic = topics.slice(topics.indexOf(guide)+1).find(g => entries(g).some(e => !solved(e)));
  if (topic) return {id:pending(entries(topic),null).id, label:'Siguiente tema: '+topic.name};
  return {label:'Ver cierre de '+chapter.name, closing:true};
}

async function advance() {
  const {exercise, guide, chapter} = current;
  if (exercise.kind === 'Problem' && [3,4].includes(exercise.editor) && content() && content() !== current.submitted) {
    return evaluate('test');
  }
  if (exercise.kind === 'Reading' && !solved(current.entry)) await evaluate('confirm');
  const next = nextStep(current);
  if (next.id != null) return showExercise(next.id);
  if (next.closing) return showClosing(chapter);
  showGuide(guide.id);
}

function showClosing(chapter) {
  const list = chapterEntries(chapter), topics = guidesOf(chapter);
  const complete = topics.filter(g => entries(g).every(solved)).length;
  const chapters = catalog.book.chapters.filter(c => c.paradigm);
  const next = chapters[chapters.indexOf(chapter)+1] || chapters[0];
  const art = paradigms[chapter.paradigm].art;
  page(`<div class="container narrow stack" data-p="${art}">
    <div class="page-title"><h1>Cierre de ${escape(chapter.name)}</h1>
      <p>${complete === topics.length ? 'Completaste todos los pasos.' : 'Podés volver a los temas para completar los pasos pendientes.'}</p></div>
    <section class="card chapter stack">
      <div class="row">${paradigmArt(art)}<div><h2>${escape(chapter.name)}</h2>
        <p class="sub">Temas completos · ${complete} de ${topics.length}</p></div></div>
      ${progress(done(list),list.length,chapter.name)}
      <div class="actions between">
        <button class="btn flat" data-chapter="${chapter.id}">Volver a los temas</button>
        <button class="btn primary" data-chapter="${next.id}">Ir a ${escape(next.name)} ${icon('arrow')}</button>
      </div>
    </section>${simulation()}</div>`, [...bookPath(chapter),['Cierre']]);
  void loadExamList();
}

function studyBar({guide, chapter, entry}) {
  const list = entries(guide);
  const back = guide.paradigm ? `data-chapter="${chapter.id}" aria-label="Volver a los temas"`
    : `data-guide="${guide.id}" aria-label="Volver a la guía"`;
  return `<div class="between study-bar"><div class="row study-title">
    <button class="icon-btn" ${back}>${icon('back')}</button>
    <div class="study-name"><strong title="${escape(guide.name)}">${escape(guide.name)}</strong>
      <small>${guide.paradigm ? `Tema ${guide.number} de ${guidesOf(chapter).length} · ` : ''}
      Paso ${list.indexOf(entry)+1} de ${list.length}</small></div></div>
    <div id="exercise-progress">${steps(guide,entry.id)}</div></div>`;
}

function centerStep() {
  const strip = main.querySelector('.numbered');
  if (strip) {
    const active = strip.querySelector('[aria-current]');
    strip.scrollLeft = active.offsetLeft - (strip.clientWidth - active.offsetWidth)/2;
  }
}

function badge(entry) {
  return solved(entry) ? `<span class="chip pass">${icon('done')}${statusOf(entry)}</span>` : '';
}

function assignment(ex) {
  return `<div class="prose">${ex.description}
    ${ex.visible_extra?.trim() ? `<section class="given-code"><h2>Código ya cargado</h2>
      <p class="small sub">Se incluye al evaluar tu solución. No hace falta copiarlo.</p>
      <pre id="given-code">${escape(ex.visible_extra.trim())}</pre></section>` : ''}
    ${ex.hint ? `<details><summary>¡Dame una pista!</summary>${ex.hint}</details>` : ''}
  </div>`;
}

function reading(view) {
  const {exercise, guide, entry, chapter} = view;
  const next = nextStep(view);
  const label = next.level === 'Fácil' ? 'Ejercicio fácil' : next.level || next.label;
  const back = guide.paradigm ? `data-chapter="${chapter.id}">Volver a los temas` : `data-guide="${guide.id}">Volver a la guía`;
  return `<div class="container reading">
    <article class="article">
      <div class="eyebrow paradigm row">${icon('book')}${guide.paradigm ? 'Teoría' : 'Lectura'} ${badge(entry)}</div>
      <h1>${escape(guide.paradigm ? guide.name : exercise.name)}</h1>
      ${guide.paradigm ? `<div class="lead">${guide.description}</div>` : ''}
      ${assignment(exercise)}
      <div class="actions between"><button class="btn flat" ${back}</button>
        <button class="btn primary" data-action="read">Ya lo leí ${icon('arrow')} ${escape(label)}</button></div>
    </article>
    <aside class="card toc"><h2 class="eyebrow">En esta lectura</h2><div class="stack" id="sections"></div>
      <div class="divider"></div><button class="inline" data-action="read">${icon('done')}Ya lo leí</button></aside>
  </div>`;
}

function readingIndex() {
  const headings = main.querySelectorAll('.article .prose h2');
  if (!headings.length) $('sections').closest('aside').hidden = true;
  headings.forEach((heading,i) => {
    heading.id = 'section-'+i;
    heading.tabIndex = -1;
    if (heading.textContent.trim() === 'Cómo lo pregunta el final') heading.classList.add('final-heading');
    const jump = document.createElement('button');
    jump.dataset.section = heading.id;
    jump.textContent = heading.textContent;
    $('sections').append(jump);
  });
}

async function showExercise(id) {
  const entry = catalog.book.exercises.find(e => e.id === id);
  const guide = guideOf(entry.guide), chapter = chapterOf(guide.chapter_id);
  const payload = await invoke('exercise', {scope:catalog.scope,id});
  const view = {id, entry, guide, chapter, ...payload, cookie:[], runnerRequest:0};
  const {exercise:ex} = view;
  const isReading = ex.kind === 'Reading';
  const local = localStorage.getItem(draftKey(catalog.scope,id));
  const value = local ?? view.draft ?? ex.initial;
  const body = isReading ? reading(view) : workbench(view,value);
  const path = guide.paradigm ? bookPath(chapter) : bookPath(chapter,guide);
  page(`<div data-p="${paradigms[guide.paradigm]?.art || 0}" class="${isReading ? 'lesson' : 'workspace-layout'}">
    ${studyBar(view)}${body}</div>`, path);
  current = view;
  catalog.last = id;
  centerStep();
  if (isReading) readingIndex();
  else initWorkbench(value);
  if (local !== null && !isReading) queueDraft();
}
