'use strict';

// Open index.html directly. The catalog, topic 57 and single-choice corrections
// come from the in-memory Rust test preview_fixtures. Reload to start over.
(() => {
  const {library,overview,exercises,results} = sample;
  const saved = new Map();
  const shelf = library.shelves[0];
  const copy = value => structuredClone(value);
  function unsupported() {
    throw Error('Esta vista previa incluye el índice de Final y el tema de Tipos. Usá la app para las demás acciones.');
  }
  function refreshShelf() {
    const list = overview.book.exercises;
    const start = Math.max(0,list.findIndex(e => e.id === Number(overview.last)));
    const next = [...list.slice(start),...list.slice(0,start)].find(e => !overview.progress[e.id]);
    const guide = next && overview.book.guides.find(g => g.id === next.guide);
    shelf.next = next && {...next,guide_name:guide.name,chapter:guide.chapter};
    shelf.complete = !next && list.length > 0;
    shelf.solved = list.filter(e => overview.progress[e.id]).length;
    shelf.started = !!overview.last;
    return copy(library);
  }

  async function invoke(command,args = {}) {
    const {id,action,content} = args;
    switch (command) {
      case 'bootstrap': return {accepted:true,principles:'Vista previa local',license:'',agpl:'',authors:''};
      case 'library': return refreshShelf();
      case 'open_book':
        if (args.shelf !== shelf.shelf) unsupported();
        return copy(overview);
      case 'overview': return copy(overview);
      case 'exercise':
        if (!exercises[id]) unsupported();
        overview.last = String(id);
        return copy({exercise:exercises[id],draft:null,submitted:null,result:null,...saved.get(id)});
      case 'save_draft':
        saved.set(id,{...saved.get(id),draft:content});
        overview.progress[id] ??= false;
        return;
      case 'evaluate': {
        const result = action === 'confirm' ? {status:'passed',tests:[],out:''} : id === 5702 && results[content];
        if (!result) throw Error('La vista previa solo corrige el ejercicio fácil. Para ejecutar código usá Miyuki.');
        saved.set(id,{draft:content,submitted:content,result});
        overview.progress[id] ||= result.status === 'passed';
        overview.failed = overview.failed.filter(n => n !== id);
        if (!overview.progress[id]) overview.failed.push(id);
        return copy(result);
      }
      case 'reset_guide':
        for (const e of overview.book.exercises.filter(e => e.guide === args.guide)) {
          saved.delete(e.id);
          delete overview.progress[e.id];
          overview.failed = overview.failed.filter(n => n !== e.id);
        }
        return;
      case 'runner_status': return [{language:'haskell',state:'ready',detail:'Vista previa sin Docker.'}];
      default: unsupported();
    }
  }
  window.__TAURI__ = {core:{invoke}};
})();
