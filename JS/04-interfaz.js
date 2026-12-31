'use strict';

/* ═══════════════════════════════════════════════════════════
   MÓDULO: MODO OSCURO
═══════════════════════════════════════════════════════════ */
function applyDarkMode() {
  document.body.classList.toggle('dark', state.settings.darkMode);
  const btn=document.getElementById('dark-mode-btn');
  if(btn)btn.textContent=state.settings.darkMode?'☀️':'🌙';
}
function toggleDarkMode() {
  state.settings.darkMode=!state.settings.darkMode;
  applyDarkMode();
  saveSettings();
}

/* ═══════════════════════════════════════════════════════════
   MÓDULO: PERSONALIZACIÓN (fuentes, colores, temas)
═══════════════════════════════════════════════════════════ */
function applySettings() {
  const s=state.settings;
  document.documentElement.style.setProperty('--font-display', s.fontDisplay);
  document.documentElement.style.setProperty('--font-body', s.fontBody);
  document.documentElement.style.setProperty('--color-bg', s.colorBg);
  document.documentElement.style.setProperty('--color-accent', s.colorAccent);
  // Texto claro u oscuro sobre el color de acento
  document.documentElement.style.setProperty('--color-on-accent', isLight(s.colorAccent)?'#1c1530':'#ffffff');
  // Calcular accent-dark (10% más oscuro)
  document.documentElement.style.setProperty('--color-accent-soft', hexToSoft(s.colorAccent));
}

function hexToSoft(hex) {
  // genera versión muy clara del acento (mezcla con blanco)
  const c=(hex||'#9b6dff').replace('#','');
  if(c.length!==6)return'#e9dfff';
  const [r,g,b]=[0,2,4].map(i=>parseInt(c.slice(i,i+2),16));
  const mix=(v)=>Math.round(v+(255-v)*0.7).toString(16).padStart(2,'0');
  return '#'+mix(r)+mix(g)+mix(b);
}

function renderCustomizePanel() {
  initSettingsTabs();
  renderColorManager();
  // Temas de color
  const tr=document.getElementById('color-themes-row');
  if(tr) {
    tr.innerHTML=COLOR_THEMES.map(t=>
      `<button type="button" class="color-theme-btn" style="background:${t.accent}" title="${t.name}" data-bg="${t.bg}" data-accent="${t.accent}"></button>`
    ).join('');
    tr.querySelectorAll('.color-theme-btn').forEach(b=>{
      b.addEventListener('click',()=>{
        state.settings.colorBg=b.dataset.bg;
        state.settings.colorAccent=b.dataset.accent;
        applySettings(); saveSettings();
        document.getElementById('bg-color-picker').value=b.dataset.bg;
        document.getElementById('accent-color-picker').value=b.dataset.accent;
        showToast('🎨 Tema aplicado','success');
      });
    });
  }

  // Pickers individuales
  const bgP=document.getElementById('bg-color-picker');
  const acP=document.getElementById('accent-color-picker');
  if(bgP) { bgP.value=state.settings.colorBg; bgP.addEventListener('input',()=>{ state.settings.colorBg=bgP.value; applySettings(); saveSettings(); }); }
  if(acP) { acP.value=state.settings.colorAccent; acP.addEventListener('input',()=>{ state.settings.colorAccent=acP.value; applySettings(); saveSettings(); }); }

  // Fuentes display
  const fd=document.getElementById('font-display-options');
  if(fd) {
    fd.innerHTML=DISPLAY_FONTS.map(f=>
      `<button type="button" class="font-option${state.settings.fontDisplay===f.family?' selected':''}" data-family="${f.family}" data-name="${f.name}">
        <div class="font-sample" style="font-family:${f.family}">${f.sample}</div>
        <div class="font-name">${f.name}</div>
      </button>`
    ).join('');
    fd.querySelectorAll('.font-option').forEach(b=>{
      b.addEventListener('click',()=>{
        state.settings.fontDisplay=b.dataset.family;
        applySettings(); saveSettings();
        fd.querySelectorAll('.font-option').forEach(x=>x.classList.remove('selected'));
        b.classList.add('selected');
      });
    });
  }

  // Fuentes body
  const fb=document.getElementById('font-body-options');
  if(fb) {
    fb.innerHTML=BODY_FONTS.map(f=>
      `<button type="button" class="font-option${state.settings.fontBody===f.family?' selected':''}" data-family="${f.family}">
        <div class="font-sample" style="font-family:${f.family};font-size:1rem">${f.name}</div>
      </button>`
    ).join('');
    fb.querySelectorAll('.font-option').forEach(b=>{
      b.addEventListener('click',()=>{
        state.settings.fontBody=b.dataset.family;
        applySettings(); saveSettings();
        fb.querySelectorAll('.font-option').forEach(x=>x.classList.remove('selected'));
        b.classList.add('selected');
      });
    });
  }

  // Tarifa por hora
  const hr=document.getElementById('global-hour-rate');
  if(hr) hr.value=state.settings.hourRate;

  // Cargar fuente personalizada
  const loadBtn=document.getElementById('load-custom-font-btn');
  if(loadBtn && !loadBtn.dataset.bound) {
    loadBtn.dataset.bound='1';
    loadBtn.addEventListener('click',()=>{
      const fontName=document.getElementById('custom-font-input').value.trim();
      const target=document.getElementById('custom-font-target').value;
      if(!fontName){showToast('Escribe el nombre de la fuente','error');return;}
      const link=document.createElement('link');
      const encoded=encodeURIComponent(fontName);
      link.href=`https://fonts.googleapis.com/css2?family=${encoded}:wght@400;700&display=swap`;
      link.rel='stylesheet';
      document.head.appendChild(link);
      const family=`'${fontName}', sans-serif`;
      if(target==='display') { state.settings.fontDisplay=family; }
      else { state.settings.fontBody=family; }
      applySettings(); saveSettings();
      showToast(`✅ Fuente "${fontName}" cargada`,'success');
    });
  }

  // Guardar tarifa
  const saveHR=document.getElementById('save-hour-rate-btn');
  if(saveHR && !saveHR.dataset.bound) {
    saveHR.dataset.bound='1';
    saveHR.addEventListener('click',()=>{
      state.settings.hourRate=Number(hr?.value||200);
      saveSettings();
      // Sincronizar con cotizador
      const qhr=document.getElementById('q-hour-rate');
      if(qhr) qhr.value=state.settings.hourRate;
      showToast('⏱️ Tarifa guardada','success');
    });
  }
}

function initSettingsTabs() {
  const tabs=document.querySelector('.settings-tabs');
  const section=tabs?.closest('.customize-section');
  if(!tabs||!section||tabs.dataset.bound)return;
  tabs.dataset.bound='1';

  const activate=tab=>{
    tabs.querySelectorAll('[role="tab"]').forEach(button=>{
      const selected=button===tab;
      button.setAttribute('aria-selected',String(selected));
      button.tabIndex=selected?0:-1;
    });
    section.querySelectorAll('.settings-panel').forEach(panel=>{
      panel.hidden=panel.id!==tab.getAttribute('aria-controls');
    });
  };

  tabs.addEventListener('click',event=>{
    const tab=event.target.closest('[role="tab"]');
    if(tab&&tabs.contains(tab))activate(tab);
  });
  tabs.addEventListener('keydown',event=>{
    const buttons=[...tabs.querySelectorAll('[role="tab"]')];
    const index=buttons.indexOf(event.target);
    if(index<0)return;
    let next=index;
    if(event.key==='ArrowRight')next=(index+1)%buttons.length;
    else if(event.key==='ArrowLeft')next=(index-1+buttons.length)%buttons.length;
    else if(event.key==='Home')next=0;
    else if(event.key==='End')next=buttons.length-1;
    else return;
    event.preventDefault();
    buttons[next].focus();
    activate(buttons[next]);
  });
}

/* ═══════════════════════════════════════════════════════════
   MÓDULO: NAVEGACIÓN
═══════════════════════════════════════════════════════════ */
function navigateTo(page) {
  state.ui.currentPage=page;
  document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.page===page));
  document.querySelectorAll('.page-section').forEach(s=>s.classList.toggle('active',s.id===`page-${page}`));

  const titles={tutoriales:'Tutoriales',proyectos:'Proyectos',cotizaciones:'Cotizaciones',estambres:'Estambres',materiales:'Materiales','patrones-subidos':'Patrones subidos','crear-patrones':'Crear patrones',clientes:'Clientes',cronometros:'Cronómetros',personalizar:'Personalizar',crochet3d:'Diseño 3D'};
  // Diseño 3D no usa el botón flotante
  const fab=document.getElementById('fab-btn');
  if(fab) fab.hidden=page==='crochet3d';
  const el=document.getElementById('header-page-title');
  if(el) el.textContent=titles[page]||page;

  const palette=document.getElementById('color-palette');
  if(palette) palette.style.display=(page==='tutoriales'||page==='proyectos')?'flex':'none';

  // Actualizar búsqueda placeholder
  const si=document.getElementById('search-input');
  if(si) si.placeholder={tutoriales:'Buscar tutoriales…',proyectos:'Buscar proyectos…',cotizaciones:'Buscar cotizaciones…',estambres:'Buscar estambres…',materiales:'Buscar materiales…','patrones-subidos':'Buscar archivos…',clientes:'Buscar clientes…',cronometros:'Buscar cronómetros…',personalizar:'',crochet3d:''}[page]||'Buscar…';

  renderCurrentPage();
}

function renderCurrentPage() {
  const p=state.ui.currentPage;
  if(p==='tutoriales')  { renderColorPalette(); renderCarousel(); renderCatalog(); }
  if(p==='proyectos')   { renderColorPalette(); renderProjects(); }
  if(p==='cotizaciones'){ renderQuotes(); }
  if(p==='estambres')   { renderYarns(); }
  if(p==='materiales')  { renderMaterials(); }
  if(p==='patrones-subidos'){ renderUploadedFiles(); }
  if(p==='crear-patrones'){ renderPatternColorSwatches('cp-colors','cp-editor'); }
  if(p==='clientes')    { renderClients(); }
  if(p==='cronometros') { renderTimers(); }
  if(p==='personalizar'){ renderCustomizePanel(); }
}

/* ═══════════════════════════════════════════════════════════
   MÓDULO: LIGHTBOX
═══════════════════════════════════════════════════════════ */
function openLightbox(src) {
  const lb=document.getElementById('lightbox');
  const img=document.getElementById('lightbox-img');
  if(lb&&img){img.src=src;lb.classList.add('open');}
}
function closeLightbox() {
  const lb=document.getElementById('lightbox');
  if(lb)lb.classList.remove('open');
}

/* ═══════════════════════════════════════════════════════════
   MÓDULO: MODALES
═══════════════════════════════════════════════════════════ */
function openModal(id) {
  const m=document.getElementById(id);
  if(m){m.classList.add('open');document.body.style.overflow='hidden';}
}
function closeModal(id) {
  const m=document.getElementById(id);
  if(m) {
    m.classList.remove('open');
    document.body.style.overflow=document.querySelector('.modal-overlay.open')?'hidden':'';
  }
}
function closeAllModals() {
  document.querySelectorAll('.modal-overlay.open').forEach(m=>{m.classList.remove('open');});
  document.body.style.overflow='';
}

/* ═══════════════════════════════════════════════════════════
   MÓDULO: SIDEBAR (MÓVIL)
═══════════════════════════════════════════════════════════ */
function initSidebarMobile() {
  const toggle=document.getElementById('sidebar-toggle');
  const sidebar=document.getElementById('sidebar');
  const overlay=document.getElementById('sidebar-overlay');
  if(!toggle)return;
  toggle.style.display='';
  toggle.addEventListener('click',()=>{
    sidebar.classList.toggle('open');
    overlay.classList.toggle('open');
  });
  overlay?.addEventListener('click',()=>{
    sidebar.classList.remove('open');
    overlay.classList.remove('open');
  });
}
