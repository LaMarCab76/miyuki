// The catalog and the runner exchange multiple files using Mumukit's Sections directive.
function sectionEditor(host, commentType, source, onChange) {
  const [open, close] = ({haskell:['{-','-}'],ruby:['#','#']})[commentType] || ['/*','*/'];
  const escapeRegex = s => s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const section = new RegExp(escapeRegex(open)+'<([^#<>]+)#'+escapeRegex(close)+'([\\s\\S]*?)'+escapeRegex(open)+'#\\1>'+escapeRegex(close),'g');
  const files = Array.from(source.matchAll(section),m=>({name:m[1],body:m[2]}));
  if (!files.length) files.push({name:'solucion',body:source});
  const draw = () => {
    host.replaceChildren();
    for (const file of files) {
      const title=document.createElement('label'),name=document.createElement('input'),body=document.createElement('textarea');
      name.value=file.name;name.setAttribute('aria-label','Nombre del archivo');title.append(name);
      body.value=file.body;body.setAttribute('aria-label','Contenido del archivo');
      name.oninput=()=>{file.name=name.value;onChange();};
      body.oninput=()=>{file.body=body.value;onChange();};
      host.append(title,body);
    }
    const add=document.createElement('button');
    add.className='btn btn-secondary';add.textContent='Agregar archivo';
    add.onclick=()=>{let index=files.length+1;while(files.some(f=>f.name==='archivo'+index))index++;files.push({name:'archivo'+index,body:''});draw();onChange();};
    host.append(add);
  };
  draw();
  return {
    content:()=>files.map(f=>open+'<'+f.name+'#'+close+f.body+open+'#'+f.name+'>'+close).join('\n'),
    valid:()=>files.every(f=>f.name.trim()&&!/[#<>\r\n]/.test(f.name)) && new Set(files.map(f=>f.name)).size===files.length
  };
}
