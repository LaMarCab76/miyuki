'use strict';

// Run the same bundled CodeMirror modes over Rust's sanitized, read-only code blocks.
function highlightBlocks(root) {
  for (const code of root.querySelectorAll('pre > code[class]')) {
    const language = ['haskell','prolog','wollok'].find(l => code.classList.contains('language-'+l));
    if (!language) continue;
    const mode = CodeMirror.getMode(CodeMirror.defaults, language);
    const state = CodeMirror.startState(mode), output = document.createDocumentFragment();
    code.textContent.split('\n').forEach((line,i) => {
      if (i) output.append('\n');
      const stream = new CodeMirror.StringStream(line, 2);
      if (!line) mode.blankLine?.(state);
      while (!stream.eol()) {
        stream.start = stream.pos;
        const style = mode.token(stream,state);
        if (stream.pos === stream.start) stream.next();
        if (!style) output.append(stream.current());
        else {
          const span = document.createElement('span');
          span.className = style.split(' ').map(s => 'cm-'+s).join(' ');
          span.textContent = stream.current();
          output.append(span);
        }
      }
    });
    code.replaceChildren(output);
  }
}

let editor, files;
function disposeWorkbench() {
  clearTimeout(current?.poll);
  editor?.toTextArea();
  editor = files = null;
}

function content() {
  if (files) return files.content();
  if ([3,4].includes(current.exercise.editor)) {
    return [...main.querySelectorAll('input[name=choice]:checked')].map(input => input.value).join(':');
  }
  return editor?.getValue() ?? $('source')?.value ?? current.draft ?? current.exercise.initial;
}

function queueDraft() {
  const {scope} = catalog, {id} = current, value = content(), key = draftKey(scope,id);
  localStorage.setItem(key,value);
  catalog.progress[id] ??= false;
  if ($('previous')) $('previous').hidden = current.submitted === value;
  writes = writes.then(async () => {
    if (localStorage.getItem(key) !== value) return;
    await invoke('save_draft',{scope,id,content:value});
    if (localStorage.getItem(key) === value) localStorage.removeItem(key);
  }).catch(error => notice(String(error)));
}

function inputPanel(ex,value,choiceName = 'choice') {
  if ([7,8].includes(ex.editor)) return '<p>Este editor especial está disponible en el laboratorio web.</p>';
  if (ex.editor === 6) return '<div id="files" class="multifile stack"></div>';
  if ([3,4].includes(ex.editor)) {
    const multiple = ex.editor === 4;
    return `<fieldset class="options"><legend>${ex.legend || (multiple ? 'Marcá todas las opciones correctas' : 'Elegí una opción')}</legend>
      ${ex.choices.map((option,i) => {
        const checked = multiple ? value.split(':').includes(String(i)) : value === option;
        return `<label class="option"><input name="${choiceName}" type="${multiple ? 'checkbox' : 'radio'}"
          value="${escape(multiple ? i : option)}" ${checked ? 'checked' : ''}>
          <span>${escape(option)}</span><span class="verdict"></span></label>`;
      }).join('')}</fieldset>`;
  }
  return `${ex.editor === 1 ? '<input type="file" id="upload" aria-label="Cargar archivo de texto">' : ''}
    <textarea id="source" aria-label="Contenido de la solución" spellcheck="false" ${ex.editor === 5 ? 'hidden' : ''}>${escape(value)}</textarea>`;
}

function consolePanel(ex) {
  return `<div class="console"><pre id="console-log" role="log" aria-label="Salida de la consola" tabindex="0"></pre>
    <form class="row" id="console"><input id="query" aria-label="Consulta" placeholder="Escribí una consulta" autocomplete="off" required>
      <button class="btn">Ejecutar</button></form>
    ${ex.kind === 'Problem' ? '<label><input type="checkbox" id="include-solution" checked> Incluir mi solución en la consola</label>' : ''}</div>`;
}

function workbench(view,value) {
  const {exercise:ex, entry} = view;
  const panels = [], choice = [3,4].includes(ex.editor);
  const problem = ex.kind === 'Problem';
  if (problem) panels.push(['solution','Solución','code',inputPanel(ex,value)]);
  if (ex.queriable || ex.kind === 'Interactive') panels.push(['console-tab','Consola','terminal',consolePanel(ex)]);
  const tabs = panels.length > 1;
  const tools = tabs ? `<div class="row" role="tablist" aria-label="Herramientas">
    ${panels.map(([id,title,symbol],i) => `<button class="tab" data-tab="${id}" id="tab-${id}" role="tab" aria-controls="${id}"
      aria-selected="${!i}" tabindex="${i ? -1 : 0}">${icon(symbol)}${title}</button>`).join('')}</div>` :
    `<strong class="inline small">${icon(panels[0]?.[2] || 'book')}${panels[0]?.[1] || 'Práctica'}</strong>`;
  const label = entry.level ? 'Nivel '+levelOf(entry) : 'Ejercicio '+ex.number;
  const type = choice ? (ex.editor === 4 ? 'Selección múltiple' : 'Opción única') : ex.language;
  const shortcut = /Mac/.test(navigator.userAgent) ? '⌘' : 'Ctrl';
  return `<div class="workspace ${choice ? 'choice-layout' : ''}">
    <div class="assignment">
      <article class="statement" tabindex="0" aria-label="Enunciado">
        <div class="between wrap"><span class="eyebrow paradigm">${escape(label)} · ${escape(type)}</span>
          <span id="exercise-status">${badge(entry)}</span></div>
        ${entry.source ? `<p class="small sub">${escape(entry.source)}</p>` : ''}
        <h1>${escape(ex.name)}</h1>${assignment(ex)}
      </article>
      <p class="sr" id="verdict" role="status"></p>
      <section id="result" class="test-dock prose" aria-label="Resultado"></section>
    </div>
    <section class="card workbench" aria-label="Espacio de trabajo">
      ${!choice || tabs || ex.evaluator ? `<div class="between workbench-top">${tools}
        ${ex.evaluator ? '<button class="runner inline small" data-action="runner" id="runner" aria-haspopup="dialog"></button><span class="sr" id="runner-status" role="status"></span>' : ''}</div>` : ''}
      ${panels.map(([id,,,html],i) => `<div id="${id}" ${tabs ? `role="tabpanel" aria-labelledby="tab-${id}"` : ''}
        class="${id === 'console-tab' ? 'console-panel' : ex.editor === 0 ? 'editor' : 'inputs'}" ${i ? 'hidden' : ''}>${html}</div>`).join('')}
      <div class="row workbench-actions">
        ${button(nextStep(view).label,'next','flat','next')}
        ${problem && ![7,8].includes(ex.editor) ? `<div class="row push">
          ${ex.editor === 0 ? `<span class="small sub" id="editor-help"><kbd>Esc</kbd> sale del editor<span class="shortcut"> · <kbd>${shortcut}</kbd> + <kbd>Enter</kbd> envía</span></span>` : ''}
          <button id="submit" class="btn primary" data-action="test" ${ex.editor === 0 ? 'aria-keyshortcuts="Control+Enter Meta+Enter"' : ''}>${icon('play')}Enviar</button></div>` : ''}
      </div>
    </section></div>`;
}

function initWorkbench(value) {
  const ex = current.exercise;
  if ($('files')) files = sectionEditor($('files'),ex.comment_type,value,queueDraft);
  const config = {mode:({bash:'shell',html:'htmlmixed'})[ex.language] || ex.language,
    lineNumbers:true, lineWrapping:true, theme:'miyuki'};
  if ($('source') && ex.editor === 0) {
    editor = CodeMirror.fromTextArea($('source'),{...config, inputStyle:'textarea',
      extraKeys:{
        'Ctrl-Enter':() => perform('test'), 'Cmd-Enter':() => perform('test'), 'Shift-Tab':false,
        Esc:() => ($('submit').disabled ? main.querySelector('[data-action=next]') : $('submit')).focus()
      }});
    editor.getInputField().setAttribute('aria-label','Editor de la solución');
    editor.getInputField().setAttribute('aria-describedby','editor-help');
    editor.on('change',queueDraft);
  }
  if ($('given-code')) {
    const given = $('given-code'), host = document.createElement('div');
    given.replaceWith(host);
    const code = CodeMirror(host,{...config,value:given.textContent,readOnly:true,inputStyle:'textarea',
      extraKeys:{Tab:false,'Shift-Tab':false}});
    code.getInputField().setAttribute('aria-label','Código ya cargado');
    code.getInputField().setAttribute('aria-readonly','true');
  }
  renderResult();
  if ($('runner')) checkRunner(current);
}

function selectTab(button) {
  for (const tab of main.querySelectorAll('[data-tab]')) {
    const on = tab === button;
    tab.setAttribute('aria-selected',String(on));
    tab.tabIndex = on ? 0 : -1;
    $(tab.dataset.tab).hidden = !on;
  }
  button.focus();
  editor?.refresh();
}
