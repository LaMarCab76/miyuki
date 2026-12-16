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

  // Use the recorded corrections, never run evaluator code in a file:// preview.
  const exam = copy(sample.exam), attempts = new Map([[exam.assessed.attempt,exam.assessed]]);
  let running, grading, next = exam.view.attempt;
  const items = a => a.parts.flatMap(p => p.items);
  function previewResult(result) {
    const {attempt,exam:card,submitted_at,auto,graded_at,outcome,started_at} = result;
    attempts.set(attempt,copy(result));
    exam.list.history = exam.list.history.filter(row => row.attempt !== attempt);
    exam.list.history.unshift({attempt,exam:card.id,name:card.name,based_on:card.based_on,
      started_at,submitted_at,auto,graded_at,outcome});
    return copy(result);
  }
  function previewExam(command,args) {
    const {attempt,item,content,note,marks} = args;
    switch (command) {
      case 'exam_list': return copy(exam.list);
      case 'exam_status': {
        const current = running || grading ? copy(exam.status.current) : null;
        if (running) {
          current.attempt = running.attempt;
          current.answered = items(running).filter(q => q.saved?.content || q.saved?.note).map(q => q.id);
        }
        if (grading) Object.assign(current,grading);
        return {current,now:exam.status.now};
      }
      case 'start_exam':
        running = copy(exam.view);
        running.attempt = next++;
        running.started_at = running.now;
        running.deadline = running.now+running.exam.minutes*60;
        for (const q of items(running)) q.saved = null;
        return copy(running);
      case 'exam_view': return copy(running);
      case 'save_exam_answer':
        items(running).find(q => q.id === item).saved = {content,note,saved_at:running.now};
        return;
      case 'check_compiles': return copy(content.trim() ? exam.compile.ok : exam.compile.error);
      case 'abandon_exam': running = null; return;
      case 'submit_exam': {
        const result = {...copy(exam.result),attempt,graded_at:null};
        result.outcome.state = 'grading';
        grading = {state:'grading',attempt,submitted_at:result.submitted_at,
          progress:{total:3,done:0,failed:[],errors:[]}};
        running = null;
        return previewResult(result);
      }
      case 'grade_exam':
        if (!args.retry) {
          grading.progress = {total:3,done:2,failed:['wollok'],errors:['No pudimos iniciar el evaluador de Wollok.']};
          const result = attempts.get(attempt);
          const q = items(result).find(q => q.language === 'wollok');
          Object.assign(q,{state:'runner_error',result:{error:grading.progress.errors[0]},earned:null});
          return previewResult(result);
        }
        grading = null;
        return previewResult({...copy(exam.result),attempt});
      case 'exam_result': return copy(attempts.get(attempt));
      case 'save_self_assessment': {
        const n = marks.filter(Boolean).length;
        const result = copy(n ? exam.assessed : exam.result);
        const q = items(result).find(row => row.id === item);
        q.marks = marks;
        q.self_score = n*50;
        const o = result.outcome, part = o.parts.find(p => p.paradigm === 'objetos');
        o.pending = part.pending = 0;
        o.self = q.self_score;
        o.obtained = o.auto+o.self;
        part.obtained = 166+o.self;
        o.definitive = true;
        if (!n) o.state = 'failed';
        return previewResult({...result,attempt});
      }
      default: unsupported();
    }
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
      case 'runner_status':
      case 'prepare_runners': return args.languages.map(language => ({language,state:'ready',detail:'Vista previa sin Docker.'}));
      default: return previewExam(command,args);
    }
  }
  window.__TAURI__ = {core:{invoke}};
})();
