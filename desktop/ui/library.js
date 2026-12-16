'use strict';

function shelfLabel(book) {
  return book.kind === 'external' ? 'Catálogo SQLite' : 'Libro incluido';
}

function cover(book) {
  const next = book.next;
  const action = `data-shelf="${escape(book.shelf)}"`;
  const label = book.complete ? 'Completado' : book.started ? 'En curso' : 'Por empezar';
  const start = book.complete ? 'Repasar el libro' : !next ? 'Ver el libro' : book.started ? 'Continuar' : 'Empezar';
  const step = next && [next.chapter,levelOf(next) || next.guide_name].filter(Boolean).join(' · ');
  const detail = next && (next.kind === 'Reading' ? next.guide_name : next.name);
  return `<section class="hero">${landscape()}
    <div class="hero-info">
      <div class="inline eyebrow hero-label">${icon(book.complete ? 'done' : 'bookmark')}${label}</div>
      <h2><button ${action} title="Ver el índice del libro">${escape(book.name)}${icon('next')}</button></h2>
      <p class="hero-meta">${shelfLabel(book)} · ${book.kind === 'external' ? escape(book.file) : 'UTN FRBA'}</p>
      <div class="book-meter">${progress(book.solved,book.total,book.name)}</div>
      <div class="row hero-actions">
        <button class="btn big primary" ${action} ${next ? `data-resume="${next.id}"` : ''}>
          ${start} ${icon('arrow')}</button>
        ${next ? `<button class="next" ${action} data-resume="${next.id}">
          <strong>${escape(step)}</strong><span>${escape(detail)}</span></button>` : ''}
      </div>
    </div>
  </section>`;
}

function volume(book) {
  const cls = 'volume row card ' + (book.complete ? 'volume-done' : 'volume-new');
  if (!book.available) {
    return `<div class="${cls}">${icon('folder')}<div class="volume-copy">
      <strong class="volume-title">${escape(book.file)}</strong>
      <p class="small sub">Catálogo no disponible. Reconectá el volumen o buscá otra copia.</p>
    </div>${button('Buscar…','open','tiny')}</div>`;
  }
  return `<button class="${cls}" data-shelf="${escape(book.shelf)}">
    ${jacket(book.complete)}<span class="volume-copy">
      <span class="eyebrow">${shelfLabel(book)}</span><strong class="volume-title">${escape(book.name)}</strong>
      <span class="small inline ${book.complete ? 'pass' : 'sub'}">${icon(book.complete ? 'done' : 'book')}
        ${book.solved} de ${book.total} pasos completados</span>${meter(book.solved,book.total,book.name)}
    </span>${icon('next','end')}</button>`;
}

async function showLibrary() {
  const {shelves} = await invoke('library');
  const first = shelves.find(b => b.continue) || shelves.find(b => b.available);
  const rest = shelves.filter(b => b !== first);
  page(`<div class="container library">
    <div class="between page-title"><h1>Mi biblioteca</h1>
      <button class="btn catalog" data-action="open">${icon('folder')}Abrir catálogo SQLite…</button></div>
    ${first ? cover(first) : ''}
    ${rest.length ? `<h2 class="section-title">Otros libros</h2><div class="shelf">${rest.map(volume).join('')}</div>` : ''}
    <footer><div class="between"><span class="inline">${icon('device')}Progreso local</span>
      <button data-action="about">Acerca de Miyuki</button></div></footer>
  </div>`);
}

async function openShelf(shelf, resume) {
  useOverview(await invoke('open_book', {shelf}));
  // Recheck after reopening a removable catalog. Its contents may have changed.
  const next = resume && pending(catalog.book.exercises, resume);
  if (next) return showExercise(next.id);
  showBook();
}

function resumeButton(list) {
  const next = pending(list);
  if (!next) return '';
  const started = list.some(e => Object.hasOwn(catalog.progress,e.id) || e.id === Number(catalog.last));
  return `<button class="btn primary" data-ex="${next.id}" title="${escape(next.name)}">
    ${started ? 'Continuar' : 'Empezar'} ${icon('arrow')}</button>`;
}

function paradigmCard(chapter) {
  const {art, language} = paradigms[chapter.paradigm];
  const list = chapterEntries(chapter);
  return `<button class="card chapter" data-p="${art}" data-chapter="${chapter.id}">
    <span class="between">${paradigmArt(art)}${icon('arrow','end')}</span>
    <strong class="chapter-title">${escape(chapter.name)}</strong>
    <span class="sub">${language} · ${count(guidesOf(chapter).length,'tema')}</span>
    ${progress(done(list),list.length,chapter.name)}</button>`;
}

function chapterRow(chapter) {
  const list = chapterEntries(chapter);
  return `<button class="card index-row" data-chapter="${chapter.id}">
    <span><span class="eyebrow muted">Capítulo ${chapter.number} · ${count(guidesOf(chapter).length,'guía')}</span>
      <strong>${escape(chapter.name)}</strong></span>
    <span class="small sub">${done(list)} de ${list.length} resueltos${meter(done(list),list.length,chapter.name)}</span>
    ${icon('next','muted')}</button>`;
}

function simulation() {
  return `<section class="card sim-block"><div class="sim-head"><div>
    <h2 class="row sim-title wrap">${icon('timer')}Simulacro de final <span class="chip accent">2:30 h</span></h2>
    <p>Próximamente vas a poder practicar los tres paradigmas con el tiempo de la mesa.</p></div>
    <button class="btn" disabled>${icon('lock')}Preparar simulacro</button>
  </div></section>`;
}

function showBook() {
  const {book} = catalog;
  const chapters = book.chapters.filter(c => c.paradigm);
  const other = book.chapters.filter(c => !c.paradigm);
  const extras = book.guides.filter(g => g.chapter_id == null);
  const topics = book.guides.filter(g => g.paradigm);
  const solvedCount = done(book.exercises);
  const summary = [chapters.length ? `UTN FRBA · ${count(topics.length,'tema')}` : count(book.chapters.length,'capítulo'),
    `${solvedCount} de ${book.exercises.length} pasos completados`].join(' · ');
  page(`<div class="container stack book">
    <div class="page-title between"><div><h1>${escape(book.name)}</h1><p>${summary}</p></div>
      ${resumeButton(book.exercises)}</div>
    ${book.exercises.length && solvedCount === book.exercises.length ? '<p class="pass">Completaste el libro. Podés repasar desde el índice.</p>' : ''}
    ${chapters.length ? `<div class="chapters">${chapters.map(paradigmCard).join('')}</div>` : `<div class="prose">${book.description}</div>`}
    ${catalog.scope === 'starter:3' ? simulation() : ''}
    ${other.length ? `<section class="stack"><h2>${chapters.length ? 'Más práctica' : 'Capítulos'}</h2>${other.map(chapterRow).join('')}</section>` : ''}
    ${extras.length ? `<section class="stack"><h2>Apéndices</h2>${extras.map(guideRow).join('')}</section>` : ''}
  </div>`, [[book.name]]);
}

function exerciseList(guide) {
  return `<ol class="exercise-list">${entries(guide).map((e,i) =>
    `<li><button data-ex="${e.id}">${mark(e)}<span>${i+1}. ${escape(e.name)}</span>
      <span class="status small sub">${statusOf(e)}</span></button></li>`).join('')}</ol>`;
}

function guideRow(g) {
  const list = entries(g);
  return `<section class="card pad"><div class="between wrap">
    <h2><button class="link" data-guide="${g.id}">${g.chapter_id == null ? '' : g.number+'. '}${escape(g.name)} ${icon('next')}</button></h2>
    <span class="tally small sub">${done(list)} de ${list.length} resueltos</span></div>
    ${exerciseList(g)}</section>`;
}

function showChapter(id) {
  const chapter = chapterOf(id);
  const list = chapterEntries(chapter), guides = guidesOf(chapter);
  const next = pending(list), mode = paradigms[chapter.paradigm];
  const language = mode ? `${mode.language} · ${count(guides.length,'tema')}` : count(guides.length,'guía');
  const legend = [['done','Leído o resuelto'],['wrong','Incorrecto'],['current','Actual'],['pending','Pendiente']];
  page(`<div class="container" data-p="${mode?.art || 0}">
    <div class="between page-title"><div><h1>${escape(chapter.name)}</h1>
      <p>${language} · ${done(list)} de ${list.length} pasos completados</p></div>${resumeButton(list)}</div>
    <div class="prose chapter-description">${chapter.description}</div>
    ${!guides.length ? `<p class="card pad">Todavía no hay temas en este capítulo. ${button('Volver al libro','book','flat')}</p>` :
      mode ? `<div class="row legend wrap">${legend.map(([state,title]) => `<span class="inline">${stateMark(state)}${title}</span>`).join('')}</div>
        <div class="theme-list">${guides.map(g => topicRow(g,next)).join('')}</div>` :
        `<div class="stack">${guides.map(guideRow).join('')}</div>`}
    ${guides[0]?.appendix ? `<details class="card pad prose"><summary>Apéndice</summary>${guides[0].appendix}</details>` : ''}
  </div>`, [...bookPath(),[chapter.name]]);
}

function showGuide(id) {
  const guide = guideOf(id), list = entries(guide);
  const chapter = chapterOf(guide.chapter_id);
  const wrong = list.filter(e => catalog.failed.has(e.id)).length;
  const started = list.some(e => Object.hasOwn(catalog.progress,e.id));
  const next = resumeButton(list);
  const elsewhere = !next && list.length && !guide.paradigm && pending(ordinaryEntries(),list.at(-1).id);
  page(`<div class="container narrow stack">
    <h1>${escape(guide.name)}</h1><div class="prose">${guide.description}</div>
    <div class="between wrap"><h2>Ejercicios</h2>${started ? `<button class="btn tiny" data-action="reset" data-id="${id}">Reiniciar guía</button>` : ''}</div>
    <p class="sub">${done(list)} correctos · ${wrong} incorrectos · ${list.length-done(list)-wrong} sin responder</p>
    <div class="card pad">${exerciseList(guide)}</div>
    <div class="actions">${next || (list.length ? '<span class="pass">Completaste esta guía.</span>' : '')}
      ${elsewhere ? `<button class="btn" data-ex="${elsewhere.id}">Seguir con lo que falta</button>` : ''}
    </div></div>`, [...bookPath(chapter),[guide.name]]);
}
