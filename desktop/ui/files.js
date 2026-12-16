// The catalog and the runner exchange multiple files using Mumukit's Sections directive.
function sectionEditor(host, commentType, source, onChange) {
  const [open, close] = ({haskell:['{-','-}'],ruby:['#','#']})[commentType] || ['/*','*/'];
  const escapeRegex = s => s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const section = new RegExp(escapeRegex(open)+'<([^#<>]+)#'+escapeRegex(close)+'([\\s\\S]*?)'+escapeRegex(open)+'#\\1>'+escapeRegex(close),'g');
  const validName = name => name.trim() && !/[#<>\r\n]/.test(name);
  const files = Array.from(source.matchAll(section),m=>({name:m[1],body:m[2]}));
  if (!files.length) files.push({name:'solucion',body:source});
  const draw = () => {
    host.replaceChildren();
    for (const file of files) {
      const title=document.createElement('label'),name=document.createElement('input'),body=document.createElement('textarea');
      name.value=file.name;name.setAttribute('aria-label','Nombre del archivo');title.append(name);
      body.value=file.body;body.setAttribute('aria-label','Contenido del archivo');
      name.addEventListener('input',()=>{file.name=name.value;onChange();});
      body.addEventListener('input',()=>{file.body=body.value;onChange();});
      host.append(title,body);
    }
    const add=document.createElement('button');
    add.className='btn';add.textContent='Agregar archivo';
    add.addEventListener('click',()=>{
      let index=files.length+1;
      while(files.some(f=>f.name==='archivo'+index))index++;
      files.push({name:'archivo'+index,body:''});
      draw();
      host.querySelector('label:last-of-type input').focus();
      onChange();
    });
    host.append(add);
  };
  draw();
  return {
    // Keep draft sections readable even halfway through editing a file name.
    content:()=>{
      const used=new Set(files.filter(f=>validName(f.name)).map(f=>f.name));
      return files.map(file=>{
        let name=file.name;
        if(!validName(name)){
          let index=1;
          while(used.has('archivo'+index))index++;
          name='archivo'+index;used.add(name);
        }
        return open+'<'+name+'#'+close+file.body+open+'#'+name+'>'+close;
      }).join('\n');
    },
    valid:()=>files.every(f=>validName(f.name)) && new Set(files.map(f=>f.name)).size===files.length
  };
}
