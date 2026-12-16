// One isolated worker process per submission. Only the catalog's test file supplies test targets.
const fs = require('node:fs');
const {buildEnvironment, validate, interpret, interprete, natives, REPL, Test, Reference,
  Class, Method, Field, getMessage} = require('wollok-ts');

function inspect(solution, expectation) {
  const binding = expectation.binding;
  const root = binding === '*' ? solution : solution.descendants.find(node => node.name === binding);
  const nodes = root ? [root, ...root.descendants] : [];
  const parts = expectation.inspection.split(':');
  const negative = parts[0] === 'Not';
  if (negative) parts.shift();
  const [kind, name] = parts;
  let found;
  switch (kind) {
    case 'HasBinding': found = Boolean(root); break;
    case 'Uses': found = nodes.some(n => n instanceof Reference && n.name === name); break;
    case 'DeclaresClass': found = nodes.some(n => n instanceof Class && n.name === name); break;
    case 'Inherits': found = Boolean(root?.supertypes?.some(t => t.reference.name === name)); break;
    case 'DeclaresMethod': found = Boolean(root?.members?.some(n => n instanceof Method && n.name === name)); break;
    case 'DeclaresAttribute': found = Boolean(root?.members?.some(n => n instanceof Field && n.name === name)); break;
    default: throw Error('Inspección Wollok desconocida: '+expectation.inspection);
  }
  return {expectation, result: negative ? Boolean(root) && !found : found};
}

// What the answer prints (console.println) goes to stderr: stdout carries only the result.
console.log = console.info = (...args) => process.stderr.write(args.join(' ')+'\n');

function run(req) {
  const files = [{name:'solucion.wlk', content:req.extra+'\n'+req.content}];
  if (req.action === 'test') files.push({name:'pruebas.wtest',content:'import solucion.*\n'+req.test});
  const env = buildEnvironment(files);
  // Only the answer's own errors stop the run. A test that calls a method the answer lacks
  // fails on its own, so the other tests still count.
  const errors = validate(env).filter(p => p.level === 'error' && p.node.sourceFileName !== 'pruebas.wtest');
  if (errors.length) throw Error(errors.map(p=>getMessage({message:p.code,values:p.values,language:'es'})).join('\n'));
  const solution = env.getNodeByFQN('solucion');
  env.scope.register([REPL, solution]);
  const interpreter = interpret(env, natives());
  if (req.action === 'query') {
    for (const prior of req.cookie || []) interprete(interpreter,prior);
    const r = interprete(interpreter,req.query);
    return {exit:r.errored?'failed':'passed',out:r.result};
  }
  if (req.custom_expectations?.trim()) throw Error('Este ejercicio requiere inspecciones personalizadas.');
  const tests = env.getNodeByFQN('pruebas').descendants.filter(n=>n instanceof Test);
  if (!tests.length && !req.expectations?.length) throw Error('El catálogo no contiene criterios de evaluación.');
  const testResults = tests.map(test => {
    try {interpreter.fork().exec(test);return {title:test.name,status:'passed',result:''};}
    catch(e){return {title:test.name,status:'failed',result:e.message};}
  });
  return {testResults,expectationResults:(req.expectations||[]).map(e=>inspect(solution,e)),
    exit:testResults.every(t=>t.status==='passed')?'passed':'failed'};
}
try {process.stdout.write(JSON.stringify(run(JSON.parse(fs.readFileSync(0,'utf8')))));}
catch(e){process.stdout.write(JSON.stringify({exit:'errored',out:String(e.message || e)}));}
