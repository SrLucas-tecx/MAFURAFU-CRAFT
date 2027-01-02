'use strict';

/* ═══════════════════════════════════════════════════════════
   INICIALIZACIÓN DE TODOS LOS EVENTOS
═══════════════════════════════════════════════════════════ */
let navButtonAnimationRun=0;
let navGroupCloseRun=0;

function replayNavButtonAnimation(button) {
  if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const run=String(++navButtonAnimationRun);
  button.classList.remove('nav-button-pressed');
  button.dataset.pressAnimationRun=run;
  void button.offsetWidth;
  button.classList.add('nav-button-pressed');
  window.setTimeout(()=>{
    if(button.dataset.pressAnimationRun!==run)return;
    button.classList.remove('nav-button-pressed');
    delete button.dataset.pressAnimationRun;
  },280);
}

function closeNavGroup(group,onClosed) {
  const reducedMotion=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(reducedMotion) {
    delete group.dataset.closeAnimationRun;
    delete group.dataset.openAnimationRun;
    group.open=false;
    group.classList.remove('nav-opening','nav-closing');
    onClosed?.();
    return;
  }
  if(group.classList.contains('nav-closing')) {
    group.classList.remove('nav-closing');
    void group.offsetWidth;
  }
  delete group.dataset.openAnimationRun;
  group.classList.remove('nav-opening');
  const run=String(++navGroupCloseRun);
  group.dataset.closeAnimationRun=run;
  group.classList.add('nav-closing');
  window.setTimeout(()=>{
    if(group.dataset.closeAnimationRun!==run)return;
    group.open=false;
    group.classList.remove('nav-closing');
    delete group.dataset.closeAnimationRun;
    onClosed?.();
  },520);
}

function openNavGroup(group) {
  delete group.dataset.closeAnimationRun;
  delete group.dataset.openAnimationRun;
  group.classList.remove('nav-closing','nav-opening');
  group.open=true;
  if(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const run=String(++navGroupCloseRun);
  group.dataset.openAnimationRun=run;
  void group.offsetWidth;
  group.classList.add('nav-opening');
  window.setTimeout(()=>{
    if(group.dataset.openAnimationRun!==run)return;
    group.classList.remove('nav-opening');
    delete group.dataset.openAnimationRun;
  },680);
}

async function addTestData() {
  const confirmed=await showConfirmDialog('Se agregarán proyectos y estambres de ejemplo. Tus registros existentes se conservarán.');
  if(!confirmed)return;

  const now=Date.now();
  const sampleProjects=[
    {
      id:'demo-project-001',nombre:'Conejita de primavera — edición de muestra',cliente:'Cliente de prueba',
      estado:'progreso',metros:180,costoMaterial:240,horas:6,detalle:35,
      notas:'Registro de prueba con notas suficientemente largas para revisar el recorte de la tarjeta y la información completa en Ver más.',
      colors:[{name:'Rosa',hex:'#ff8fab',type:'primario'},{name:'Verde',hex:'#6bcb77',type:'secundario'}],
      extras:['Ojos de seguridad','Relleno siliconado'],tags:['pedido','regalo'],photos:[],
      suggestedPrice:600,fecha:now,
    },
    {
      id:'demo-project-002',nombre:'Manta de granny squares multicolor para habitación infantil',
      cliente:'Familia de muestra',estado:'pendiente',metros:320,costoMaterial:480,horas:12,detalle:30,
      notas:'Ejemplo de proyecto pendiente con varios colores y una descripción larga para comprobar el diseño uniforme de las tarjetas.',
      colors:[{name:'Azul',hex:'#4d9de0',type:'primario'},{name:'Amarillo',hex:'#f9d423',type:'secundario'}],
      extras:['Borde tejido'],tags:['urgente'],photos:[],fecha:now-60000,
    },
    {
      id:'demo-project-003',nombre:'Osito mini',cliente:'Sin asignar',estado:'terminado',
      metros:45,costoMaterial:90,horas:3,detalle:25,notas:'Ejemplo breve de proyecto terminado.',
      colors:[{name:'Café',hex:'#8b5e3c',type:'primario'}],extras:[],tags:['regalo'],photos:[],
      soldPrice:240,tiempoReal:3,notasFinales:'Listo para entregar.',fecha:now-120000,fechaFin:now-30000,
    },
  ];
  const sampleYarns=[
    {id:'demo-yarn-001',nombre:'Algodón suave para amigurumi',color:'Rosa',colorHex:'#ff8fab',gramaje:100,cantidad:4,level:75},
    {id:'demo-yarn-002',nombre:'Acrílico azul cielo',color:'Azul',colorHex:'#4d9de0',gramaje:150,cantidad:2,level:50},
    {id:'demo-yarn-003',nombre:'Estambre amarillo (muestra)',color:'Amarillo',colorHex:'#f9d423',gramaje:100,cantidad:1,level:25},
  ];
  const addedProjects=sampleProjects.filter(sample=>!state.projects.some(item=>item.id===sample.id));
  const addedYarns=sampleYarns.filter(sample=>!state.yarns.some(item=>item.id===sample.id));
  if(!addedProjects.length&&!addedYarns.length) {
    showToast('Los datos de prueba ya están agregados');
    return;
  }

  const previousProjects=state.projects;
  const nextProjects=[...addedProjects,...previousProjects];
  const nextYarns=[...addedYarns,...state.yarns];
  if(!save(SK.projects,nextProjects))return;
  if(!save(SK.yarns,nextYarns)) {
    if(!save(SK.projects,previousProjects)) {
      state.projects=nextProjects;
      renderProjects();
      showToast('Los proyectos de prueba se guardaron, pero no se pudieron guardar los estambres.','error');
    }
    return;
  }

  state.projects=nextProjects;
  state.yarns=nextYarns;
  renderProjects();
  renderYarns();
  showToast(`✅ Se agregaron ${addedProjects.length} proyectos y ${addedYarns.length} estambres de prueba`,'success');
}

function initEvents() {

  setupPatternToolbars();
  initColorAddDialog();
  document.getElementById('add-test-data-btn')?.addEventListener('click',addTestData);

  document.querySelectorAll('.topbar-nav .nav-group > summary, .topbar-nav .nav-item').forEach(button=>{
    button.addEventListener('click',()=>replayNavButtonAnimation(button));
  });
  document.querySelectorAll('.topbar-nav .nav-group > summary').forEach(summary=>{
    summary.addEventListener('click',event=>{
      event.preventDefault();
      const group=summary.parentElement;
      if(group.classList.contains('nav-closing')) {
        openNavGroup(group);
        return;
      }
      if(group.open) {
        closeNavGroup(group);
        return;
      }
      const openGroup=document.querySelector('.topbar-nav .nav-group[open]');
      if(openGroup&&openGroup!==group)closeNavGroup(openGroup,()=>openNavGroup(group));
      else openNavGroup(group);
    });
  });

  // Navegación sidebar
  document.querySelectorAll('.nav-item[data-page]').forEach(b=>{
    b.addEventListener('click',()=>{
      navigateTo(b.dataset.page);
      // Cerrar sidebar en móvil
      document.getElementById('sidebar')?.classList.remove('open');
      document.getElementById('sidebar-overlay')?.classList.remove('open');
    });
  });

  // Búsqueda global
  document.getElementById('search-input')?.addEventListener('input',e=>{
    state.ui.searchQuery=e.target.value;
    renderCurrentPage();
  });

  // Filtros
  document.getElementById('filter-tags-tut')?.addEventListener('change',e=>{state.ui.filterTagTut=e.target.value;renderCatalog();});
  document.getElementById('filter-status-proj')?.addEventListener('change',e=>{state.ui.filterStatus=e.target.value;renderProjects();});
  document.getElementById('filter-tags-proj')?.addEventListener('change',e=>{state.ui.filterTagProj=e.target.value;renderProjects();});

  // FAB contextual
  document.getElementById('fab-btn')?.addEventListener('click',()=>{
    if(state.ui.currentPage==='cronometros') {
      addTimer();
      return;
    }
    if(state.ui.currentPage==='patrones-subidos') {
      document.getElementById('pattern-file-input')?.click();
      return;
    }
    const map={tutoriales:'modal-tutorial',proyectos:'modal-proyecto',estambres:'modal-estambre',materiales:'modal-material',clientes:'modal-cliente',cotizaciones:null};
    const m=map[state.ui.currentPage];
    if(m){
      initModalContext(m);
      openModal(m);
    }
  });

  // Subida de archivos de patrones (cualquier formato)
  document.getElementById('pattern-file-input')?.addEventListener('change',e=>{
    handlePatternFileUpload(e.target.files);
    e.target.value='';
  });
  document.getElementById('upload-dropzone')?.addEventListener('dragover',e=>e.preventDefault());
  document.getElementById('upload-dropzone')?.addEventListener('drop',e=>{
    e.preventDefault();
    if(e.dataTransfer?.files?.length) handlePatternFileUpload(e.dataTransfer.files);
  });

  // Cerrar modales (botones X y fondo)
  document.querySelectorAll('.modal-close,[data-modal]').forEach(b=>{
    b.addEventListener('click',()=>closeModal(b.dataset.modal||b.closest('.modal-overlay')?.id));
  });
  document.querySelectorAll('.modal-overlay').forEach(m=>{
    m.addEventListener('click',e=>{if(e.target===m)closeModal(m.id);});
  });
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape')return;
    const open=[...document.querySelectorAll('.modal-overlay.open')];
    const top=open[open.length-1];
    if(top&&!top.classList.contains('app-dialog-overlay'))closeModal(top.id);
  });

  // GUARDAR TUTORIAL
  document.getElementById('save-tutorial-btn')?.addEventListener('click',()=>{
    const titulo=document.getElementById('t-titulo').value.trim();
    const personaje=document.getElementById('t-personaje').value.trim();
    const saga=document.getElementById('t-saga').value.trim();
    const url=document.getElementById('t-url').value.trim();
    const linkType=document.getElementById('t-link-type').value;
    const patronEscrito=document.getElementById('t-patron-editor')?.innerHTML.trim()||'';
    if(!titulo||!personaje){showToast('⚠️ Título y personaje son obligatorios','error');return;}
    const colorsSel=tutColorWidget?.selected||[];
    if(!colorsSel.length){showToast('⚠️ Elige al menos un color de estambre','error');return;}
    const primary=colorsSel.find(c=>c.type==='primario')||colorsSel[0];
    const tags=[...document.querySelectorAll('#tut-tag-selector input:checked')].map(x=>x.value);
    state.patterns.unshift({
      id:uid('t'),titulo,personaje,saga,
      colors:colorsSel.map(c=>({...c})),
      color:primary.name, colorHex:primary.hex,
      patronEscrito,
      linkType,url,fecha:Date.now(),vistas:0,tags
    });
    savePatterns();renderCarousel();renderCatalog();closeModal('modal-tutorial');
    showToast('✅ Tutorial guardado','success');
  });

  // EXPORTAR PATRÓN ESCRITO (desde el formulario de nuevo tutorial)
  document.getElementById('tut-export-txt-btn')?.addEventListener('click',()=>{
    const titulo=document.getElementById('t-titulo')?.value.trim()||'patron';
    const editor=document.getElementById('t-patron-editor');
    const texto=editor?.innerText.trim()||'';
    if(!texto){showToast('⚠️ Escribe el patrón primero','error');return;}
    exportPatternAsTXT(titulo,texto);
  });
  document.getElementById('tut-export-pdf-btn')?.addEventListener('click',()=>{
    const titulo=document.getElementById('t-titulo')?.value.trim()||'patron';
    const editor=document.getElementById('t-patron-editor');
    if(!editor?.innerText.trim()){showToast('⚠️ Escribe el patrón primero','error');return;}
    exportPatternAsPDF(titulo,editor.innerHTML);
  });

  document.getElementById('project-next-btn')?.addEventListener('click',()=>moveProjectWizardStep(1));
  document.getElementById('project-prev-btn')?.addEventListener('click',()=>moveProjectWizardStep(-1));
  document.addEventListener('click',handleProjectStatusMenuClick);
  document.addEventListener('keydown',handleProjectStatusMenuKeydown);
  document.addEventListener('scroll',()=>closeProjectStatusMenu(false),true);
  window.addEventListener('resize',()=>closeProjectStatusMenu(false));

  // GUARDAR PROYECTO
  document.getElementById('save-proyecto-btn')?.addEventListener('click',()=>{
    const nombre=document.getElementById('p-nombre').value.trim();
    if(!nombre){showToast('⚠️ El nombre es obligatorio','error');return;}
    const extras=[...document.querySelectorAll('.extra-input')].map(i=>i.value.trim()).filter(Boolean);
    const pColors=[...document.querySelectorAll('.project-color-slot')].map(el=>{
      const name=el.querySelector('.slot-color-name')?.textContent||'';
      const hex=el.querySelector('.slot-color-dot')?.style.background||getHex(name);
      const type=el.querySelector('.slot-type-btn.active')?.dataset.type||'primario';
      return{name,hex,type};
    }).filter(c=>c.name&&c.name!=='Ninguno');
    const tags=[...document.querySelectorAll('#proj-tag-selector input:checked')].map(x=>x.value);
    const photo=document.getElementById('p-photo-preview-img')?.getAttribute('src')||'';
    const precio=Number(document.getElementById('p-precio')?.value||0);
    const editId=document.getElementById('p-edit-id')?.value||'';
    const datos={
      nombre,
      cliente:document.getElementById('p-cliente').value.trim(),
      estado:document.getElementById('p-estado').value,
      metros:Number(document.getElementById('p-metros').value||0),
      costoMaterial:Number(document.getElementById('p-costo-material').value||0),
      horas:Number(document.getElementById('p-horas').value||0),
      detalle:Number(document.getElementById('p-detalle').value||30),
      notas:document.getElementById('p-notas').value.trim(),
      colors:pColors,extras,tags,photos:photo?[photo]:[],
    };

    if(editId){
      const existing=state.projects.find(x=>x.id===editId);
      if(!existing){showToast('⚠️ No se encontró el proyecto','error');return;}
      Object.assign(existing,datos);
      if(precio>0) existing.suggestedPrice=precio; else delete existing.suggestedPrice;
      saveProjects();renderProjects();closeModal('modal-proyecto');
      showToast('✅ Cambios guardados','success');
    } else {
      const nuevoProyecto={id:uid('p'),...datos,fecha:Date.now()};
      if(precio>0) nuevoProyecto.suggestedPrice=precio;
      state.projects.unshift(nuevoProyecto);
      saveProjects();renderProjects();closeModal('modal-proyecto');
      showToast('✅ Proyecto guardado','success');
    }
  });

  // GUARDAR MATERIAL
  document.getElementById('save-material-btn')?.addEventListener('click',()=>{
    const nombre=document.getElementById('m-nombre').value.trim();
    if(!nombre){showToast('⚠️ El nombre es obligatorio','error');return;}
    state.materials.unshift({
      id:uid('mat'),
      nombre,
      categoria:document.getElementById('m-categoria').value,
      cantidad:Number(document.getElementById('m-cantidad').value||0),
      notas:document.getElementById('m-notas').value.trim(),
      fecha:Date.now(),
    });
    saveMaterials(); renderMaterials(); closeModal('modal-material');
    showToast('✅ Material guardado','success');
  });

  // GUARDAR ESTAMBRE
  document.getElementById('save-estambre-btn')?.addEventListener('click',()=>{
    const nombre=document.getElementById('y-nombre').value.trim();
    if(!nombre){showToast('⚠️ El nombre es obligatorio','error');return;}
    const yarnWidget=window._yarnColorWidget;
    if(!yarnWidget?.currentSelected){showToast('⚠️ Elige un color','error');return;}
    const selectedColor=yarnWidget.currentSelected;
    if(!ensureColorExists(selectedColor.name,selectedColor.hex))return;
    const globalColor=allColors().find(color=>color.name.toLowerCase()===selectedColor.name.toLowerCase());
    if(!globalColor){showToast('⚠️ No se pudo registrar el color','error');return;}
    const values={
      nombre,
      color:globalColor.name,
      colorHex:globalColor.hex,
      gramaje:Number(document.getElementById('y-gramaje').value||100),
      cantidad:Number(document.getElementById('y-cantidad').value||1),
      level:state.ui.yarnLevel
    };
    const editId=document.getElementById('y-edit-id').value;
    if(editId) {
      const yarn=state.yarns.find(item=>item.id===editId);
      if(!yarn){showToast('⚠️ No se encontró el estambre para editar','error');return;}
      const previousYarn={...yarn};
      Object.assign(yarn,values);
      if(!saveYarns()){Object.assign(yarn,previousYarn);return;}
    } else {
      const yarn={id:uid('y'),...values};
      state.yarns.unshift(yarn);
      if(!saveYarns()){state.yarns=state.yarns.filter(item=>item!==yarn);return;}
    }
    renderYarns();closeModal('modal-estambre');
    showToast(editId?'✅ Estambre actualizado':'✅ Estambre guardado','success');
  });

  // GUARDAR CLIENTE
  document.getElementById('save-cliente-btn')?.addEventListener('click',()=>{
    const nombre=document.getElementById('c-nombre').value.trim();
    if(!nombre){showToast('⚠️ El nombre es obligatorio','error');return;}
    state.clients.unshift({id:uid('c'),nombre,tel:document.getElementById('c-tel').value.trim(),notas:document.getElementById('c-notas').value.trim(),saldo:0});
    saveClients();renderClients();closeModal('modal-cliente');
    showToast('✅ Cliente guardado','success');
    updateClientsDatalist();
  });

  // GUARDAR EDICIÓN DE ENLACE
  document.getElementById('save-edit-link-btn')?.addEventListener('click',()=>{
    const id=document.getElementById('edit-link-id').value;
    const p=state.patterns.find(x=>x.id===id);
    if(!p)return;
    p.linkType=document.getElementById('el-type').value;
    p.url=document.getElementById('el-url').value.trim();
    savePatterns();renderCatalog();closeModal('modal-edit-link');
    showToast('✅ Enlace actualizado','success');
  });

  // CONFIRMAR TERMINADO
  document.getElementById('confirm-finish-btn')?.addEventListener('click',()=>{
    const id=document.getElementById('finish-project-id').value;
    const p=state.projects.find(x=>x.id===id);
    if(!p)return;
    const precio=Number(document.getElementById('f-precio-real')?.value||0);
    const tiempoReal=document.getElementById('f-tiempo-real')?.value.trim()||'';
    const notasFinales=document.getElementById('f-notas')?.value.trim()||'';
    if(precio>0) p.soldPrice=precio;
    p.tiempoReal=tiempoReal;
    p.notasFinales=notasFinales;
    p.estado=p.estado==='terminado'?'entregado':'terminado';
    p.fechaFin=Date.now();
    saveProjects();renderProjects();closeModal('modal-finish');
    showToast(`✅ Proyecto marcado como ${p.estado}`,'success');
  });

  // COTIZADOR — todo se recalcula en tiempo real al escribir
  document.getElementById('quote-layout')?.addEventListener('input',e=>{
    if(e.target.classList.contains('q-calc'))calcQuote();
  });
  document.getElementById('q-yarn-mode')?.addEventListener('change',()=>{
    syncYarnMode();
    calcQuote();
  });
  document.getElementById('q-add-insumo-btn')?.addEventListener('click',()=>addInsumoRow());
  document.getElementById('save-quote-btn')?.addEventListener('click',()=>saveActiveQuote());

  // MODO OSCURO
  document.getElementById('dark-mode-btn')?.addEventListener('click',toggleDarkMode);

  // RESPALDO
  document.getElementById('backup-btn')?.addEventListener('click',e=>{e.stopPropagation();toggleBackupMenu();});
  document.getElementById('export-btn')?.addEventListener('click',exportAll);
  document.querySelectorAll('[data-export-section]').forEach(b=>b.addEventListener('click',()=>exportBackupSection(b.dataset.exportSection)));
  document.getElementById('import-btn')?.addEventListener('click',()=>{document.getElementById('import-file-input')?.click();closeBackupMenu();});
  document.getElementById('import-file-input')?.addEventListener('change',e=>{if(e.target.files[0])importFile(e.target.files[0]);e.target.value='';});
  document.addEventListener('click',e=>{
    if(!e.target.closest('#backup-btn')&&!e.target.closest('#backup-menu'))closeBackupMenu();
  });

  // Foto de referencia del nuevo proyecto
  document.getElementById('p-photo-input')?.addEventListener('change',e=>{
    const file=e.target.files?.[0];
    if(!file||!file.type.startsWith('image/')) {
      if(file) showToast('⚠️ Selecciona un archivo de imagen','error');
      return;
    }
    const reader=new FileReader();
    reader.onload=ev=>{
      const preview=document.getElementById('p-photo-preview');
      const image=document.getElementById('p-photo-preview-img');
      if(image) image.src=ev.target.result;
      if(preview) preview.hidden=false;
    };
    reader.readAsDataURL(file);
    e.target.value='';
  });
  document.getElementById('p-photo-remove')?.addEventListener('click',()=>{
    const preview=document.getElementById('p-photo-preview');
    const image=document.getElementById('p-photo-preview-img');
    if(image) image.removeAttribute('src');
    if(preview) preview.hidden=true;
  });

  // LIGHTBOX
  document.getElementById('lightbox-close')?.addEventListener('click',closeLightbox);
  document.getElementById('lightbox')?.addEventListener('click',e=>{if(e.target===e.currentTarget)closeLightbox();});

  // Etiquetas tag selector (tutoriales y proyectos)
  document.querySelectorAll('#tut-tag-selector label, #proj-tag-selector label').forEach(lbl=>{
    const cb=lbl.querySelector('input[type="checkbox"]');
    lbl.addEventListener('click',()=>{
      setTimeout(()=>lbl.classList.toggle('selected',cb?.checked),0);
    });
  });

  // Nivel de estambre en modal
  document.querySelectorAll('[data-level]').forEach(b=>{
    b.addEventListener('click',()=>{
      document.querySelectorAll('[data-level]').forEach(x=>x.classList.remove('selected'));
      b.classList.add('selected');
      state.ui.yarnLevel=Number(b.dataset.level);
    });
  });

  // Colores del proyecto (slots dinámicos)
  document.getElementById('p-num-colors')?.addEventListener('input',e=>renderColorSlots(Number(e.target.value)||1));

  // Extras del proyecto
  document.getElementById('p-add-extra-btn')?.addEventListener('click',()=>addExtraRow());

  // MODAL: VER / EXPORTAR PATRÓN ESCRITO
  document.getElementById('vp-export-txt-btn')?.addEventListener('click',()=>{
    const titulo=document.getElementById('vp-title')?.textContent.replace(/^📝\s*/,'')||'patron';
    const editor=document.getElementById('vp-text-editor');
    const texto=editor?.innerText.trim()||'';
    if(!texto){showToast('⚠️ Este tutorial no tiene patrón escrito','error');return;}
    exportPatternAsTXT(titulo,texto);
  });
  document.getElementById('vp-export-pdf-btn')?.addEventListener('click',()=>{
    const titulo=document.getElementById('vp-title')?.textContent.replace(/^📝\s*/,'')||'patron';
    const editor=document.getElementById('vp-text-editor');
    if(!editor?.innerText.trim()){showToast('⚠️ Este tutorial no tiene patrón escrito','error');return;}
    exportPatternAsPDF(titulo,editor.innerHTML);
  });
  document.getElementById('vp-save-btn')?.addEventListener('click',()=>{
    const id=document.getElementById('vp-pattern-id')?.value;
    const p=state.patterns.find(x=>x.id===id);
    if(!p)return;
    p.patronEscrito=document.getElementById('vp-text-editor')?.innerHTML.trim()||'';
    savePatterns(); renderCatalog();
    closeModal('modal-view-pattern');
    showToast('✅ Patrón actualizado','success');
  });

  // CREAR PATRÓN ESCRITO
  document.getElementById('cp-save-btn')?.addEventListener('click',()=>{
    const titulo=document.getElementById('cp-title')?.value.trim()||'Patrón sin nombre';
    const editor=document.getElementById('cp-editor');
    if(!editor?.innerText.trim()){showToast('⚠️ Escribe el patrón primero','error');return;}
    const saved=load('mafurafu_created_patterns',[]);
    saved.unshift({id:uid('cp'),titulo,html:editor.innerHTML,fecha:Date.now()});
    save('mafurafu_created_patterns',saved);
    showToast('✅ Patrón guardado en tu navegador','success');
  });
  document.getElementById('cp-export-txt-btn')?.addEventListener('click',()=>{
    const titulo=document.getElementById('cp-title')?.value.trim()||'patron';
    const texto=document.getElementById('cp-editor')?.innerText.trim()||'';
    if(!texto){showToast('⚠️ Escribe el patrón primero','error');return;}
    exportPatternAsTXT(titulo,texto);
  });
  document.getElementById('cp-export-pdf-btn')?.addEventListener('click',()=>{
    const titulo=document.getElementById('cp-title')?.value.trim()||'patron';
    const editor=document.getElementById('cp-editor');
    if(!editor?.innerText.trim()){showToast('⚠️ Escribe el patrón primero','error');return;}
    exportPatternAsPDF(titulo,editor.innerHTML);
  });
  document.getElementById('cp-file-input')?.addEventListener('change',e=>{
    const file=e.target.files?.[0];
    if(file) openPatternFile(file);
    e.target.value='';
  });
}
