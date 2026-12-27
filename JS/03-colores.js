'use strict';

/* ═══════════════════════════════════════════════════════════
   COLORES
═══════════════════════════════════════════════════════════ */
function allColors() { return [...YARN_COLORS_DEFAULT, ...state.customColors]; }

function getHex(name) {
  const c=allColors().find(x=>x.name===name);
  return c?c.hex:'#9b6dff';
}

// Devuelve el hex "representativo" de un tutorial/proyecto con
// varios colores: prioriza el primer color primario, si no hay,
// usa el primero disponible.
function mainColorHex(colorsArr, fallbackName, fallbackHex) {
  if(Array.isArray(colorsArr)&&colorsArr.length) {
    const primary=colorsArr.find(c=>c.type==='primario')||colorsArr[0];
    return primary.hex||getHex(primary.name);
  }
  return fallbackHex||getHex(fallbackName);
}

// Genera los puntitos de color (con distinción primario/secundario)
// usados en tarjetas de tutoriales y proyectos.
function colorsDotsHtml(colorsArr) {
  return (colorsArr||[]).map(c=>{
    const hex=c.hex||getHex(c.name);
    return `<span class="card-color-dot${c.type==='secundario'?' is-secundario':''}" style="background:${hex}" title="${escHtml(c.name)} (${c.type==='secundario'?'secundario':'primario'})"></span>`;
  }).join('');
}

function colorsChipsHtml(colorsArr) {
  return (colorsArr||[]).map(c=>{
    const hex=c.hex||getHex(c.name);
    return `<span class="project-color-chip"><span class="card-color-dot${c.type==='secundario'?' is-secundario':''}" style="background:${hex}"></span>${escHtml(c.name)} <em>(${c.type==='secundario'?'Secundario':'Primario'})</em></span>`;
  }).join('');
}

function toEmbedUrl(url) {
  if(!url||!url.trim())return'';
  const m=url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m?`https://www.youtube.com/embed/${m[1]}?rel=0`:'';
}

/* ═══════════════════════════════════════════════════════════
   MÓDULO: GESTIÓN GLOBAL DE COLORES (página Personalizar)
   Sección independiente para agregar/eliminar colores de
   estambre disponibles en toda la app (tutoriales, proyectos,
   estambres).
═══════════════════════════════════════════════════════════ */
function renderColorManager() {
  const grid=document.getElementById('color-manage-grid');
  if(!grid)return;
  grid.innerHTML=allColors().map((c,i)=>{
    const isDefault=i<YARN_COLORS_DEFAULT.length;
    return `<div class="color-manage-item${isDefault?' is-default':''}">
      <span class="cm-dot" style="background:${c.hex}"></span>
      <span class="cm-name">${escHtml(c.name)}</span>
      ${!isDefault?`<button type="button" class="cm-remove" data-r="${escHtml(c.name)}" title="Eliminar color">×</button>`:''}
    </div>`;
  }).join('');
  grid.querySelectorAll('.cm-remove').forEach(b=>{
    b.addEventListener('click',()=>{
      if(!confirm(`¿Eliminar color "${b.dataset.r}"?`))return;
      state.customColors=state.customColors.filter(c=>c.name!==b.dataset.r);
      saveColors(); renderColorPalette(); renderColorManager();
      showToast('🗑 Color eliminado');
    });
  });

  // Botón "+ Agregar color" — se conecta una sola vez (evita duplicados
  // porque este panel se vuelve a renderizar cada vez que se navega
  // a la página Personalizar)
  const addBtn=document.getElementById('cm-add-btn');
  if(addBtn && !addBtn.dataset.bound) {
    addBtn.dataset.bound='1';
    addBtn.addEventListener('click',()=>{
      const nameInput=document.getElementById('cm-new-name');
      const hexInput=document.getElementById('cm-new-hex');
      const nm=(nameInput?.value||'').trim();
      const hx=hexInput?.value||'#9b6dff';
      if(!nm){showToast('⚠️ Escribe un nombre para el color','error');return;}
      if(allColors().find(c=>c.name.toLowerCase()===nm.toLowerCase())){showToast(`"${nm}" ya existe`,'error');return;}
      state.customColors.push({name:nm,hex:hx,custom:true});
      saveColors(); renderColorPalette(); renderColorManager();
      if(nameInput) nameInput.value='';
      showToast(`✅ Color "${nm}" agregado`,'success');
    });
  }
}

/* ═══════════════════════════════════════════════════════════
   MÓDULO: PALETA DE COLORES (HEADER)
═══════════════════════════════════════════════════════════ */
function renderColorPalette() {
  const pal=document.getElementById('color-palette');
  if(!pal)return;
  pal.innerHTML='<span class="palette-label">🎨 Estambre:</span>';

  const mkBtn=(color,style)=>{
    const b=document.createElement('button');
    b.className='color-btn'+(state.ui.filterColor===color?' active':'');
    b.dataset.color=color; b.title=color;
    if(style) b.style.cssText=style;
    b.addEventListener('click',()=>{ state.ui.filterColor=color; renderColorPalette(); renderCurrentPage(); });
    pal.appendChild(b);
  };
  mkBtn('Todos','background:conic-gradient(#f9d423,#ff8fab,#6bcb77,#4d9de0,#9b6dff,#f9d423)');
  allColors().forEach(({name,hex})=>mkBtn(name,`background:${hex}`));
}

/* ═══════════════════════════════════════════════════════════
   MÓDULO: SELECTOR DE COLOR (CHIPS + RUEDA)
   colorWidgetSetup(config):
   { pickerId, hexId, previewId, nameId, chipGridId, addBtnId, panelId, saveId, swatchId, labelId,
     onSelect: fn(name,hex) }
═══════════════════════════════════════════════════════════ */
function colorWidgetSetup(cfg) {
  const { pickerId, hexId, previewId, nameId, chipGridId, addBtnId, panelId, saveId, swatchId, labelId, onSelect } = cfg;

  function syncCCP(hex) {
    const pk=document.getElementById(pickerId);
    const hx=document.getElementById(hexId);
    const pv=document.getElementById(previewId);
    if(pk) pk.value=hex;
    if(hx) hx.value=hex;
    if(pv) pv.style.backgroundColor=hex;
  }

  function renderChips(selected=null) {
    const grid=document.getElementById(chipGridId);
    if(!grid)return;
    grid.innerHTML=allColors().map(({name,hex},i)=>{
      const isSel=selected&&selected.name===name;
      const isCustom=i>=YARN_COLORS_DEFAULT.length;
      const tc=isLight(hex)?'#2d2040':'#ffffff';
      return `<button type="button" class="color-chip${isSel?' selected':''}"
        data-cn="${escHtml(name)}" data-ch="${escHtml(hex)}"
        style="color:${tc};background:${hex};border-color:${isSel?'#2d2040':'transparent'}">
        <span class="chip-dot" style="background:${hex}"></span>${escHtml(name)}
        ${isCustom?`<button type="button" class="chip-remove" data-r="${escHtml(name)}">×</button>`:''}
      </button>`;
    }).join('');

    grid.querySelectorAll('.color-chip').forEach(ch=>{
      ch.addEventListener('click',e=>{
        if(e.target.closest('.chip-remove'))return;
        selectColor(ch.dataset.cn, ch.dataset.ch);
      });
    });
    grid.querySelectorAll('.chip-remove').forEach(b=>{
      b.addEventListener('click',e=>{
        e.stopPropagation();
        if(!confirm(`¿Eliminar color "${b.dataset.r}"?`))return;
        state.customColors=state.customColors.filter(c=>c.name!==b.dataset.r);
        saveColors(); renderColorPalette();
        renderChips(cfg.currentSelected);
        showToast('🗑 Color eliminado');
      });
    });
  }

  function selectColor(name,hex) {
    cfg.currentSelected={name,hex};
    if(onSelect)onSelect(name,hex);
    const sw=document.getElementById(swatchId);
    const lb=document.getElementById(labelId);
    if(sw)sw.style.backgroundColor=hex;
    if(lb)lb.textContent=name;
    renderChips({name,hex});
  }

  // Inicializar picker
  const pk=document.getElementById(pickerId);
  const hx=document.getElementById(hexId);
  const pv=document.getElementById(previewId);
  if(pk) {
    syncCCP(pk.value);
    pk.addEventListener('input',()=>syncCCP(pk.value));
  }
  if(hx) {
    hx.addEventListener('input',()=>{ const n=normHex(hx.value); if(n){syncCCP(n);} });
  }

  // Botón "Agregar color"
  const addBtn=document.getElementById(addBtnId);
  const panel=document.getElementById(panelId);
  if(addBtn&&panel) {
    addBtn.addEventListener('click',()=>panel.classList.toggle('open'));
  }

  // Guardar color personalizado
  const saveBtn=document.getElementById(saveId);
  if(saveBtn) {
    saveBtn.addEventListener('click',()=>{
      const hxv=normHex(document.getElementById(hexId)?.value)||document.getElementById(pickerId)?.value;
      const nm=(document.getElementById(nameId)?.value||'').trim();
      if(!nm){showToast('⚠️ Escribe un nombre','error');return;}
      if(allColors().find(c=>c.name.toLowerCase()===nm.toLowerCase())){showToast(`"${nm}" ya existe`,'error');return;}
      state.customColors.push({name:nm,hex:hxv,custom:true});
      saveColors(); renderColorPalette();
      selectColor(nm,hxv);
      renderChips({name:nm,hex:hxv});
      if(panel)panel.classList.remove('open');
      if(document.getElementById(nameId)) document.getElementById(nameId).value='';
      showToast(`✅ Color "${nm}" guardado`,'success');
    });
  }

  cfg.renderChips=renderChips;
  cfg.selectColor=selectColor;
  renderChips();
  return cfg;
}

/* ═══════════════════════════════════════════════════════════
   MÓDULO: SELECTOR MÚLTIPLE DE COLORES (PRIMARIOS/SECUNDARIOS)
   Permite elegir varios colores a la vez, divididos en dos
   grupos: primarios y secundarios. Se usa en tutoriales.
   multiColorWidgetSetup(cfg):
   { tabsId, chipGridId, addBtnId, panelId, pickerId, hexId,
     previewId, nameId, saveId, summaryId,
     countPrimarioId, countSecundarioId, initial:[{name,hex,type}] }
═══════════════════════════════════════════════════════════ */
function multiColorWidgetSetup(cfg) {
  const { tabsId, chipGridId, addBtnId, panelId, pickerId, hexId, previewId, nameId, saveId, summaryId, countPrimarioId, countSecundarioId } = cfg;
  cfg.selected = Array.isArray(cfg.initial) ? cfg.initial.map(c=>({...c})) : [];
  cfg.activeType = 'primario';

  function isSelected(name) { return cfg.selected.find(c=>c.name===name); }

  function toggleColor(name,hex) {
    const existing=isSelected(name);
    if(existing && existing.type===cfg.activeType) {
      // ya estaba en el grupo activo → lo quitamos
      cfg.selected=cfg.selected.filter(c=>c.name!==name);
    } else if(existing) {
      // estaba en el otro grupo → lo movemos al grupo activo
      existing.type=cfg.activeType;
    } else {
      cfg.selected.push({name,hex,type:cfg.activeType});
    }
    renderAll();
  }

  function removeColor(name) {
    cfg.selected=cfg.selected.filter(c=>c.name!==name);
    renderAll();
  }

  function renderTabs() {
    const tabs=document.getElementById(tabsId);
    if(!tabs)return;
    tabs.querySelectorAll('.color-type-tab').forEach(t=>{
      t.classList.toggle('active', t.dataset.type===cfg.activeType);
    });
    const cp=document.getElementById(countPrimarioId);
    const cs=document.getElementById(countSecundarioId);
    if(cp) cp.textContent=cfg.selected.filter(c=>c.type==='primario').length;
    if(cs) cs.textContent=cfg.selected.filter(c=>c.type==='secundario').length;
  }

  function renderChips() {
    const grid=document.getElementById(chipGridId);
    if(!grid)return;
    grid.innerHTML=allColors().map(({name,hex},i)=>{
      const sel=isSelected(name);
      const isCustom=i>=YARN_COLORS_DEFAULT.length;
      const tc=isLight(hex)?'#2d2040':'#ffffff';
      const markedClass=sel?` type-marked-${sel.type}`:'';
      const badge=sel?`<span class="chip-type-badge ${sel.type==='primario'?'p':'s'}">${sel.type==='primario'?'P':'S'}</span>`:'';
      return `<button type="button" class="color-chip${sel?' selected':''}${markedClass}"
        data-cn="${escHtml(name)}" data-ch="${escHtml(hex)}"
        style="color:${tc};background:${hex};border-color:${sel?'#2d2040':'transparent'}">
        <span class="chip-dot" style="background:${hex}"></span>${escHtml(name)}${badge}
        ${isCustom?`<button type="button" class="chip-remove" data-r="${escHtml(name)}">×</button>`:''}
      </button>`;
    }).join('');

    grid.querySelectorAll('.color-chip').forEach(ch=>{
      ch.addEventListener('click',e=>{
        if(e.target.closest('.chip-remove'))return;
        toggleColor(ch.dataset.cn, ch.dataset.ch);
      });
    });
    grid.querySelectorAll('.chip-remove').forEach(b=>{
      b.addEventListener('click',e=>{
        e.stopPropagation();
        if(!confirm(`¿Eliminar color "${b.dataset.r}"?`))return;
        state.customColors=state.customColors.filter(c=>c.name!==b.dataset.r);
        saveColors(); renderColorPalette(); renderColorManager();
        removeColor(b.dataset.r);
        showToast('🗑 Color eliminado');
      });
    });
  }

  function renderSummary() {
    const box=document.getElementById(summaryId);
    if(!box)return;
    const primarios=cfg.selected.filter(c=>c.type==='primario');
    const secundarios=cfg.selected.filter(c=>c.type==='secundario');
    if(!cfg.selected.length) {
      box.innerHTML='<span class="color-empty-hint">Aún no has elegido ningún color.</span>';
      return;
    }
    const grp=(label,list)=>{
      if(!list.length)return'';
      const tags=list.map(c=>`<span class="selected-color-tag is-${c.type}">
        <span class="chip-dot" style="background:${c.hex}"></span>${escHtml(c.name)}
        <button type="button" class="stag-remove" data-r="${escHtml(c.name)}">×</button>
      </span>`).join('');
      return `<div class="selected-colors-group"><span class="selected-colors-group-label">${label}</span>${tags}</div>`;
    };
    box.innerHTML=grp('🎯 Primarios',primarios)+grp('🌈 Secundarios',secundarios);
    box.querySelectorAll('.stag-remove').forEach(b=>{
      b.addEventListener('click',()=>removeColor(b.dataset.r));
    });
  }

  function renderAll() { renderTabs(); renderChips(); renderSummary(); }

  // Pestañas Primario/Secundario
  const tabs=document.getElementById(tabsId);
  if(tabs) {
    tabs.querySelectorAll('.color-type-tab').forEach(t=>{
      t.addEventListener('click',()=>{ cfg.activeType=t.dataset.type; renderAll(); });
    });
  }

  // Rueda de color / hex (para el panel "agregar color personalizado")
  function syncCCP(hex) {
    const pk=document.getElementById(pickerId);
    const hx=document.getElementById(hexId);
    const pv=document.getElementById(previewId);
    if(pk) pk.value=hex;
    if(hx) hx.value=hex;
    if(pv) pv.style.backgroundColor=hex;
  }
  const pk=document.getElementById(pickerId);
  const hx=document.getElementById(hexId);
  if(pk) { syncCCP(pk.value); pk.addEventListener('input',()=>syncCCP(pk.value)); }
  if(hx) { hx.addEventListener('input',()=>{ const n=normHex(hx.value); if(n){syncCCP(n);} }); }

  const addBtn=document.getElementById(addBtnId);
  const panel=document.getElementById(panelId);
  if(addBtn&&panel) addBtn.addEventListener('click',()=>panel.classList.toggle('open'));

  const saveBtn=document.getElementById(saveId);
  if(saveBtn) {
    saveBtn.addEventListener('click',()=>{
      const hxv=normHex(document.getElementById(hexId)?.value)||document.getElementById(pickerId)?.value;
      const nm=(document.getElementById(nameId)?.value||'').trim();
      if(!nm){showToast('⚠️ Escribe un nombre','error');return;}
      if(allColors().find(c=>c.name.toLowerCase()===nm.toLowerCase())){showToast(`"${nm}" ya existe`,'error');return;}
      state.customColors.push({name:nm,hex:hxv,custom:true});
      saveColors(); renderColorPalette(); renderColorManager();
      toggleColor(nm,hxv);
      if(panel)panel.classList.remove('open');
      if(document.getElementById(nameId)) document.getElementById(nameId).value='';
      showToast(`✅ Color "${nm}" guardado`,'success');
    });
  }

  cfg.renderAll=renderAll;
  renderAll();
  return cfg;
}
