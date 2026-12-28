'use strict';

/* ═══════════════════════════════════════════════════════════
   MÓDULO: PATRONES SUBIDOS (archivos en cualquier formato)
   Los archivos se guardan como Data URL en localStorage, así
   que conviene subir archivos ligeros (unos pocos MB).
═══════════════════════════════════════════════════════════ */
function fileKindIcon(type,name) {
  const ext=(name.split('.').pop()||'').toLowerCase();
  if(type.includes('pdf')||ext==='pdf') return '📕';
  if(type.includes('word')||['doc','docx'].includes(ext)) return '📘';
  if(type.startsWith('image/')) return '🖼️';
  if(type.includes('text')||ext==='txt') return '📄';
  return '📎';
}

function renderUploadedFiles() {
  const grid=document.getElementById('uploaded-files-grid');
  const countEl=document.getElementById('upload-count');
  if(!grid)return;
  const q=state.ui.searchQuery.toLowerCase();
  const list=state.uploadedPatterns.filter(f=>!q||f.name.toLowerCase().includes(q));
  if(countEl)countEl.textContent=`${list.length} archivo${list.length!==1?'s':''}`;
  if(!list.length){grid.innerHTML=`<div class="catalog-empty"><span class="catalog-empty-icon">📤</span><h3>Sin archivos</h3><p>Sube patrones en PDF, Word, TXT o imagen con el botón de arriba</p></div>`;return;}

  grid.innerHTML=list.map(f=>`<div class="uploaded-file-card">
      <span class="uf-icon">${fileKindIcon(f.type||'',f.name)}</span>
      <span class="uf-name" title="${escHtml(f.name)}">${escHtml(f.name)}</span>
      <span class="uf-meta">${(f.size/1024).toFixed(0)} KB · ${timeAgo(f.fecha)}</span>
      <div class="uf-actions">
        <a class="uf-view" href="${f.dataUrl}" download="${escHtml(f.name)}">⬇️ Descargar</a>
        <button type="button" class="uf-del" data-fid="${f.id}">🗑 Eliminar</button>
      </div>
    </div>`).join('');

  grid.querySelectorAll('.uf-del').forEach(b=>{
    b.addEventListener('click',async()=>{
      const f=state.uploadedPatterns.find(x=>x.id===b.dataset.fid);
      if(!f)return;
      if(!await showConfirmDialog(`¿Eliminar "${f.name}"?`))return;
      state.uploadedPatterns=state.uploadedPatterns.filter(x=>x.id!==b.dataset.fid);
      saveUploads(); renderUploadedFiles();
    });
  });
}

function handlePatternFileUpload(fileList) {
  const files=[...fileList];
  if(!files.length)return;
  let pending=files.length;
  files.forEach(file=>{
    const reader=new FileReader();
    reader.onload=()=>{
      state.uploadedPatterns.unshift({
        id:uid('f'),name:file.name,type:file.type||'',size:file.size,
        dataUrl:reader.result,fecha:Date.now(),
      });
      pending--;
      if(pending===0) { saveUploads(); renderUploadedFiles(); showToast(`✅ ${files.length} archivo${files.length!==1?'s':''} subido${files.length!==1?'s':''}`,'success'); }
    };
    reader.onerror=()=>{
      pending--;
      showToast(`❌ No se pudo leer "${file.name}"`,'error');
      if(pending===0) { saveUploads(); renderUploadedFiles(); }
    };
    reader.readAsDataURL(file);
  });
}

/* ═══════════════════════════════════════════════════════════
   MÓDULO: PATRONES ESCRITOS (guardar como TXT / PDF)
═══════════════════════════════════════════════════════════ */
function safeFileName(name) {
  return (name||'patron').trim().replace(/[\\/:*?"<>|]+/g,'-').slice(0,60)||'patron';
}

function exportPatternAsTXT(titulo,texto) {
  const blob=new Blob([`${titulo}\n${'='.repeat(titulo.length)}\n\n${texto}`],{type:'text/plain;charset=utf-8'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url; a.download=`${safeFileName(titulo)}.txt`;
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
  showToast('📝 Patrón guardado como TXT','success');
}

// Convierte un color CSS ("#rrggbb" o "rgb(r,g,b)") en [r,g,b]
function parseCssColor(str) {
  if(!str) return [30,20,50];
  str=String(str).trim();
  if(str.startsWith('#')) {
    let h=str.slice(1);
    if(h.length===3) h=h.split('').map(c=>c+c).join('');
    const num=parseInt(h,16);
    return [(num>>16)&255,(num>>8)&255,num&255];
  }
  const m=str.match(/rgba?\(([^)]+)\)/);
  if(m) {
    const parts=m[1].split(',').map(s=>parseFloat(s.trim()));
    return [parts[0]||0,parts[1]||0,parts[2]||0];
  }
  return [30,20,50];
}

// Recorre el HTML del editor y lo convierte en líneas de
// "runs" (fragmentos de texto con su color/negrita/subrayado),
// para poder dibujarlas con colores en el PDF.
function extractRichRuns(html) {
  const tmp=document.createElement('div');
  tmp.innerHTML=html||'';
  const lines=[[]];
  function pushLine(){ lines.push([]); }
  function walk(node,color,bold,underline){
    node.childNodes.forEach(child=>{
      if(child.nodeType===3) {
        if(child.textContent) lines[lines.length-1].push({text:child.textContent,color,bold,underline});
      } else if(child.nodeType===1) {
        const tag=child.tagName;
        if(tag==='BR'){ pushLine(); return; }
        let c2=color, b2=bold, u2=underline;
        if(child.style&&child.style.color) c2=child.style.color;
        if(tag==='B'||tag==='STRONG'||(child.style&&child.style.fontWeight==='bold')) b2=true;
        if(tag==='U'||(child.style&&/underline/.test(child.style.textDecoration||''))) u2=true;
        const isBlock=(tag==='DIV'||tag==='P');
        if(isBlock&&lines[lines.length-1].length) pushLine();
        walk(child,c2,b2,u2);
        if(isBlock) pushLine();
      }
    });
  }
  walk(tmp,null,false,false);
  while(lines.length>1&&!lines[lines.length-1].length) lines.pop();
  return lines;
}

function exportPatternAsPDF(titulo,html) {
  const JsPDFCtor=window.jspdf&&window.jspdf.jsPDF;
  if(!JsPDFCtor) { showToast('⚠️ No se pudo cargar el generador de PDF','error'); return; }
  const doc=new JsPDFCtor({ unit:'pt', format:'a4' });
  const marginX=48, marginY=56, maxWidth=500;
  doc.setFont('helvetica','bold'); doc.setFontSize(16); doc.setTextColor(30,20,50);
  const titleLines=doc.splitTextToSize(titulo,maxWidth);
  doc.text(titleLines,marginX,marginY);
  let y=marginY+titleLines.length*20+14, x=marginX;
  const lineHeight=15, pageHeight=doc.internal.pageSize.getHeight();
  doc.setFontSize(11);
  extractRichRuns(html).forEach(runs=>{
    if(!runs.length){ y+=lineHeight; return; }
    if(y>pageHeight-marginY){ doc.addPage(); y=marginY; }
    x=marginX;
    runs.forEach(run=>{
      run.text.split(/(\s+)/).forEach(word=>{
        if(!word)return;
        doc.setFont('helvetica',run.bold?'bold':'normal');
        const w=doc.getTextWidth(word);
        if(x+w>marginX+maxWidth&&word.trim()){ y+=lineHeight; x=marginX; if(y>pageHeight-marginY){doc.addPage();y=marginY;} }
        const [r,g,b]=parseCssColor(run.color);
        doc.setTextColor(r,g,b);
        doc.text(word,x,y);
        if(run.underline) doc.line(x,y+2,x+w,y+2);
        x+=w;
      });
    });
    y+=lineHeight;
  });
  doc.save(`${safeFileName(titulo)}.pdf`);
  showToast('📄 Patrón guardado como PDF (con colores)','success');
}

// Barra de herramientas del editor de patrón escrito: negrita,
// subrayado y colores de texto (para marcar cambios de estambre)
function setupPatternToolbars() {
  document.querySelectorAll('.pattern-toolbar').forEach(tb=>{
    if(tb.dataset.bound)return;
    tb.dataset.bound='1';
    const targetId=tb.dataset.target;
    // Evita que el editor pierda la selección de texto al hacer clic
    // en un botón de la barra
    tb.addEventListener('mousedown',e=>{
      if(e.target.closest('.pt-btn,.pt-color,.pt-color-dyn,.pt-color-custom')) e.preventDefault();
    });
    tb.querySelectorAll('.pt-btn').forEach(b=>{
      b.addEventListener('click',()=>{
        const editor=document.getElementById(targetId);
        if(!editor)return;
        editor.focus();
        document.execCommand(b.dataset.cmd,false,null);
      });
    });
    tb.addEventListener('click',e=>{
      const b=e.target.closest('.pt-color');
      if(!b)return;
        const editor=document.getElementById(targetId);
        if(!editor)return;
        editor.focus();
        document.execCommand('styleWithCSS',true,null);
        document.execCommand('foreColor',false,b.dataset.color);
    });
    const custom=tb.querySelector('.pt-color-custom');
    if(custom) {
      custom.addEventListener('input',()=>{
        const editor=document.getElementById(targetId);
        if(!editor)return;
        editor.focus();
        document.execCommand('styleWithCSS',true,null);
        document.execCommand('foreColor',false,custom.value);
      });
    }
  });
}

// Rellena la barra de patrón con los colores YA REGISTRADOS en la
// app (los predefinidos + los que agregaste en "Gestión de colores"),
// para marcar el cambio de estambre con el color real que usas.
function renderPatternColorSwatches(containerId,targetId) {
  const box=document.getElementById(containerId);
  if(!box)return;
  box.innerHTML=allColors().map(c=>
    `<button type="button" class="pt-color-dyn" data-color="${c.hex}" title="${escHtml(c.name)}" style="background:${c.hex}"></button>`
  ).join('');
  box.querySelectorAll('.pt-color-dyn').forEach(b=>{
    b.addEventListener('click',()=>{
      const editor=document.getElementById(targetId);
      if(!editor)return;
      editor.focus();
      document.execCommand('styleWithCSS',true,null);
      document.execCommand('foreColor',false,b.dataset.color);
    });
  });
}

// Modal para ver/editar/exportar el patrón escrito guardado en un tutorial
function openViewPattern(id) {
  const p=state.patterns.find(x=>x.id===id);
  if(!p)return;
  document.getElementById('vp-pattern-id').value=id;
  document.getElementById('vp-title').textContent=`📝 ${p.titulo}`;
  document.getElementById('vp-text-editor').innerHTML=p.patronEscrito||'';
  renderPatternColorSwatches('vp-text-colors','vp-text-editor');
  openModal('modal-view-pattern');
}

function openPatternFile(file) {
  const extension=file.name.split('.').pop()?.toLowerCase();
  if(!['txt','md','html','htm','pdf','docx'].includes(extension)) {
    showToast('⚠️ Formato no compatible. Usa TXT, Markdown, HTML, PDF o Word (.docx)','error');
    return;
  }
  if(extension==='pdf') { openPatternPDF(file); return; }
  if(extension==='docx') { openPatternDOCX(file); return; }
  const reader=new FileReader();
  reader.onload=()=>{
    const editor=document.getElementById('cp-editor');
    if(!editor)return;
    if(extension==='html'||extension==='htm') {
      const doc=new DOMParser().parseFromString(String(reader.result||''),'text/html');
      doc.querySelectorAll('script,style,iframe,object,embed').forEach(el=>el.remove());
      doc.querySelectorAll('*').forEach(el=>[...el.attributes].forEach(attr=>{
        if(attr.name.toLowerCase().startsWith('on'))el.removeAttribute(attr.name);
      }));
      editor.innerHTML=doc.body?.innerHTML||'';
    } else {
      editor.textContent=String(reader.result||'');
    }
    const title=document.getElementById('cp-title');
    if(title&&!title.value.trim()) title.value=file.name.replace(/\.[^.]+$/,'');
    showToast(`✅ Archivo "${file.name}" abierto`,'success');
  };
  reader.onerror=()=>showToast('❌ No se pudo abrir el archivo','error');
  reader.readAsText(file);
}

function sanitizePatternHTML(html) {
  const doc=new DOMParser().parseFromString(String(html||''),'text/html');
  doc.querySelectorAll('script,style,iframe,object,embed').forEach(el=>el.remove());
  doc.querySelectorAll('*').forEach(el=>[...el.attributes].forEach(attr=>{
    if(attr.name.toLowerCase().startsWith('on')) el.removeAttribute(attr.name);
  }));
  return doc.body?.innerHTML||'';
}

async function openPatternPDF(file) {
  try {
    const pdfModule=await (window.pdfjsReady||import('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs'));
    const pdfjs=pdfModule.default||pdfModule;
    if(pdfjs.GlobalWorkerOptions) {
      pdfjs.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs';
    }
    const data=new Uint8Array(await file.arrayBuffer());
    const pdf=await pdfjs.getDocument({data}).promise;
    const pages=[];
    for(let pageNumber=1;pageNumber<=pdf.numPages;pageNumber++) {
      const page=await pdf.getPage(pageNumber);
      const content=await page.getTextContent();
      pages.push(content.items.map(item=>item.str).join(' '));
    }
    const editor=document.getElementById('cp-editor');
    if(editor) editor.textContent=pages.join('\n\n');
    setPatternTitleFromFile(file);
    showToast(`✅ PDF "${file.name}" abierto`,'success');
  } catch(error) {
    console.error('Error al leer PDF:',error);
    showToast('❌ No se pudo leer el PDF. Si es una imagen escaneada, necesitarás OCR.','error');
  }
}

async function openPatternDOCX(file) {
  if(!window.mammoth) {
    showToast('❌ No se cargó el lector de Word. Revisa tu conexión a internet.','error');
    return;
  }
  try {
    const result=await window.mammoth.convertToHtml({arrayBuffer:await file.arrayBuffer()});
    const editor=document.getElementById('cp-editor');
    if(editor) editor.innerHTML=sanitizePatternHTML(result.value);
    setPatternTitleFromFile(file);
    showToast(`✅ Word "${file.name}" abierto`,'success');
  } catch(error) {
    console.error('Error al leer Word:',error);
    showToast('❌ No se pudo leer el archivo Word. Usa un archivo .docx válido.','error');
  }
}

function setPatternTitleFromFile(file) {
  const title=document.getElementById('cp-title');
  if(title&&!title.value.trim()) title.value=file.name.replace(/\.[^.]+$/,'');
}
