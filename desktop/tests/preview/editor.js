// Evaluated by check.mjs on the code exercise, at each size and theme.
(() => {
  const line = main.querySelector('.given-code pre.CodeMirror-line');
  const style = getComputedStyle(line);
  const number = main.querySelector('.given-code .CodeMirror-linenumber');
  if (style.paddingTop !== '0px' || style.borderTopWidth !== '0px' ||
      Math.abs(line.getBoundingClientRect().height-number.getBoundingClientRect().height) > 1) {
    throw Error('Los estilos del enunciado afectan las líneas de CodeMirror');
  }
  const wrap = editor.getWrapperElement(), height = wrap.clientHeight;
  current.result = {status:'passed_with_warnings',out:'Observación de prueba\n'.repeat(40)};
  renderResult();
  if (!$('result').querySelector('.warn') || $('verdict').textContent) throw Error('Aviso restaurado incorrecto');
  if (!height || height !== wrap.clientHeight || !$('result').clientHeight) throw Error('El resultado cambia el alto del editor');
  if (innerWidth <= 900 && $('result').getBoundingClientRect().bottom > main.querySelector('.workbench').getBoundingClientRect().top) {
    throw Error('El resultado debe preceder al editor en ventanas angostas');
  }
})();
