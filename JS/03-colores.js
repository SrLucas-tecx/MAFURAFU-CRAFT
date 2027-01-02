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

function initYarnColorWidget(selected=null) {
  const nameInput=document.getElementById('y-color-name');
  const picker=document.getElementById('y-color-picker');
  const existingTrigger=document.getElementById('yarn-existing-open');
  const existingLabel=document.getElementById('yarn-existing-trigger-label');
  const existingDot=document.getElementById('yarn-existing-trigger-dot');
  const existingSearch=document.getElementById('yarn-existing-search');
  const existingList=document.getElementById('yarn-existing-color-list');
  if(!nameInput||!picker||!existingTrigger||!existingLabel||!existingDot||!existingSearch||!existingList)return null;

  const renderExistingColors=(query='')=>{
    const colors=allColors();
    const matches=colors.map((color,index)=>({color,index}))
      .filter(({color})=>color.name.toLowerCase().includes(query.trim().toLowerCase()));
    if(!matches.length) {
      existingList.innerHTML='<p class="yarn-existing-empty">No se encontraron colores.</p>';
      return;
    }
    existingList.innerHTML=matches.map(({color,index})=>{
      const selectedColor=color.name===nameInput.value.trim()
        &&color.hex.toLowerCase()===picker.value.toLowerCase();
      return `<button type="button" class="yarn-existing-option${selectedColor?' selected':''}" role="option"
        aria-selected="${selectedColor}" data-color-index="${index}">
        <span class="yarn-existing-option-dot" style="background:${escHtml(color.hex)}"></span>
        <span class="yarn-existing-option-info"><strong>${escHtml(color.name)}</strong><small>${color.hex.toUpperCase()}</small></span>
        <span class="yarn-existing-option-check" aria-hidden="true">${selectedColor?'✓':''}</span>
      </button>`;
    }).join('');
  };

  const setColor=(name,hex)=>{
    nameInput.value=name||'';
    picker.value=normHex(hex)||'#ff69b4';
    const match=allColors().find(color=>color.name===name&&color.hex.toLowerCase()===picker.value.toLowerCase());
    existingLabel.textContent=match?`Color existente: ${name}`:'Buscar un color existente';
    existingDot.style.backgroundColor=match?match.hex:'transparent';
  };
  if(selected)setColor(selected.name,selected.hex);
  else setColor('','#ff69b4');

  if(!existingTrigger.dataset.bound) {
    existingTrigger.dataset.bound='1';
    existingTrigger.addEventListener('click',()=>{
      existingSearch.value='';
      renderExistingColors();
      openModal('modal-existing-yarn-color');
      existingSearch.focus();
    });
    existingSearch.addEventListener('input',()=>renderExistingColors(existingSearch.value));
    existingList.addEventListener('click',event=>{
      const option=event.target.closest('[data-color-index]');
      if(!option)return;
      const color=allColors()[Number(option.dataset.colorIndex)];
      if(!color)return;
      setColor(color.name,color.hex);
      closeModal('modal-existing-yarn-color');
    });
    const clearExisting=()=>{
      existingLabel.textContent='Buscar un color existente';
      existingDot.style.backgroundColor='transparent';
    };
    nameInput.addEventListener('input',clearExisting);
    picker.addEventListener('input',clearExisting);
  }

  return{
    get currentSelected() {
      const name=nameInput.value.trim();
      return name?{name,hex:picker.value}:null;
    },
    selectColor:setColor,
  };
}

function toEmbedUrl(url) {
  if(!url||!url.trim())return'';
  const m=url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m?`https://www.youtube.com/embed/${m[1]}?rel=0`:'';
}

function renderColorManager() {
  const grid=document.getElementById('color-manage-grid');
  if(!grid)return;
  grid.innerHTML=allColors().map((color,index)=>{
    const isCustom=index>=YARN_COLORS_DEFAULT.length;
    return `<div class="color-manage-item${isCustom?'':' is-default'}">
      <span class="cm-dot" style="background:${escHtml(color.hex)}"></span>
      <span class="cm-name" title="${escHtml(color.name)}">${escHtml(color.name)}</span>
      ${isCustom?`<button type="button" class="cm-edit" data-name="${escHtml(color.name)}" aria-label="Editar ${escHtml(color.name)}" title="Editar">✏️</button>
      <button type="button" class="cm-remove" data-name="${escHtml(color.name)}" aria-label="Eliminar ${escHtml(color.name)}" title="Eliminar">×</button>`:'<span class="cm-default-label">Base</span>'}
    </div>`;
  }).join('');
  grid.querySelectorAll('.cm-edit').forEach(button=>{
    button.addEventListener('click',()=>openColorEditor(button.dataset.name));
  });
  grid.querySelectorAll('.cm-remove').forEach(button=>{
    button.addEventListener('click',async()=>{
      const color=state.customColors.find(item=>item.name===button.dataset.name);
      if(!color||!await showConfirmDialog(`¿Eliminar el color "${color.name}"?`))return;
      const previousColors=state.customColors;
      state.customColors=previousColors.filter(item=>item!==color);
      if(!saveColors()) {
        state.customColors=previousColors;
        return;
      }
      if(state.ui.filterColor===color.name)state.ui.filterColor='Todos';
      renderColorManager();
      renderColorPalette();
      if(state.ui.currentPage==='tutoriales'||state.ui.currentPage==='proyectos')renderCurrentPage();
      showToast(`🗑 Color "${color.name}" eliminado`);
    });
  });
}

function openColorEditor(originalName='') {
  const form=document.getElementById('palette-color-form');
  const nameInput=document.getElementById('palette-color-name');
  const hexInput=document.getElementById('palette-color-hex');
  const originalInput=document.getElementById('palette-color-original-name');
  const title=document.getElementById('palette-color-modal-title');
  const saveButton=document.getElementById('palette-color-save-btn');
  if(!form||!nameInput||!hexInput||!originalInput||!title||!saveButton) {
    throw new Error('No se encontró el formulario para gestionar colores.');
  }
  form.reset();
  originalInput.value=originalName;
  if(originalName) {
    const color=state.customColors.find(item=>item.name===originalName);
    if(!color)return;
    nameInput.value=color.name;
    hexInput.value=color.hex;
    title.textContent='✏️ Editar color de estambre';
    saveButton.textContent='Guardar cambios';
  } else {
    title.textContent='🎨 Agregar color de estambre';
    saveButton.textContent='Agregar';
  }
  openModal('modal-add-color');
  nameInput.focus();
}

function ensureColorExists(name,hex) {
  const existing=allColors().find(color=>color.name.toLowerCase()===name.toLowerCase());
  if(existing) {
    if(existing.hex.toLowerCase()===hex.toLowerCase())return true;
    showToast(`Ya existe un color llamado "${existing.name}". Elige ese color o usa otro nombre.`,'error');
    return false;
  }
  const color={name,hex,custom:true};
  state.customColors.push(color);
  if(!saveColors()) {
    state.customColors.pop();
    return false;
  }
  renderColorManager();
  renderColorPalette();
  return true;
}

function initColorAddDialog() {
  const form=document.getElementById('palette-color-form');
  const nameInput=document.getElementById('palette-color-name');
  const hexInput=document.getElementById('palette-color-hex');
  const originalInput=document.getElementById('palette-color-original-name');
  const manageAddButton=document.getElementById('manage-add-color-btn');
  if(!form||!nameInput||!hexInput||!originalInput||form.dataset.bound)return;
  form.dataset.bound='1';
  manageAddButton?.addEventListener('click',()=>openColorEditor());
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const name=nameInput.value.trim();
    if(!name) {
      showToast('⚠️ Escribe un nombre para el color','error');
      nameInput.focus();
      return;
    }
    const originalName=originalInput.value;
    const existing=originalName?state.customColors.find(color=>color.name===originalName):null;
    if(originalName&&!existing) {
      showToast('⚠️ El color que intentas editar ya no existe','error');
      closeModal('modal-add-color');
      return;
    }
    if(allColors().some(color=>color.name.toLowerCase()===name.toLowerCase()&&color!==existing)) {
      showToast(`"${name}" ya existe`,'error');
      nameInput.focus();
      return;
    }
    const previousName=existing?.name;
    const previousHex=existing?.hex;
    if(existing)Object.assign(existing,{name,hex:hexInput.value});
    else state.customColors.push({name,hex:hexInput.value,custom:true});
    if(!saveColors()) {
      if(existing)Object.assign(existing,{name:previousName,hex:previousHex});
      else state.customColors.pop();
      return;
    }
    if(previousName&&state.ui.filterColor===previousName)state.ui.filterColor=name;
    renderColorManager();
    renderColorPalette();
    closeModal('modal-add-color');
    form.reset();
    showToast(existing?`✅ Color "${name}" actualizado`:`✅ Color "${name}" agregado`,'success');
  });
}

/* ═══════════════════════════════════════════════════════════
   MÓDULO: PALETA DE COLORES (HEADER)
═══════════════════════════════════════════════════════════ */
function renderColorPalette() {
  const pal=document.getElementById('color-palette');
  if(!pal)return;
  const previousOptions=pal.querySelector('.color-options');
  const previousScrollLeft=previousOptions?.scrollLeft||0;
  pal.innerHTML=`<span class="palette-label">🎨 Estambre:</span>
    <button type="button" class="color-scroll-arrow" data-step="-1" aria-label="Seleccionar color anterior" title="Color anterior">‹</button>
    <div class="color-options" id="color-options" role="group" aria-label="Filtrar por color" tabindex="0"></div>
    <button type="button" class="color-scroll-arrow" data-step="1" aria-label="Seleccionar color siguiente" title="Color siguiente">›</button>`;
  const options=pal.querySelector('.color-options');

  const selectColor=color=>{
    state.ui.filterColor=color;
    renderColorPalette();
    renderCurrentPage();
  };
  const mkBtn=(color,style)=>{
    const b=document.createElement('button');
    b.className='color-btn'+(state.ui.filterColor===color?' active':'');
    b.dataset.color=color; b.title=color;
    if(style) b.style.cssText=style;
    b.addEventListener('click',()=>selectColor(color));
    options.appendChild(b);
  };
  mkBtn('Todos','background:conic-gradient(#f9d423,#ff8fab,#6bcb77,#4d9de0,#9b6dff,#f9d423)');
  allColors().forEach(({name,hex})=>mkBtn(name,`background:${hex}`));
  const addBtn=document.createElement('button');
  addBtn.type='button';
  addBtn.className='color-btn color-btn-add';
  addBtn.textContent='+';
  addBtn.title='Agregar color';
  addBtn.setAttribute('aria-label','Agregar color de estambre');
  addBtn.addEventListener('click',()=>openColorEditor());
  options.appendChild(addBtn);

  const arrows=pal.querySelectorAll('.color-scroll-arrow');
  const updateArrows=()=>{
    const colorButtons=[...options.querySelectorAll('.color-btn:not(.color-btn-add)')];
    const selectedIndex=colorButtons.findIndex(button=>button.dataset.color===state.ui.filterColor);
    arrows[0].disabled=selectedIndex<=0;
    arrows[1].disabled=selectedIndex<0||selectedIndex>=colorButtons.length-1;
  };
  arrows.forEach(arrow=>arrow.addEventListener('click',()=>{
    const colorButtons=[...options.querySelectorAll('.color-btn:not(.color-btn-add)')];
    const selectedIndex=colorButtons.findIndex(button=>button.dataset.color===state.ui.filterColor);
    const nextIndex=selectedIndex+Number(arrow.dataset.step);
    if(nextIndex<0||nextIndex>=colorButtons.length)return;
    const nextColor=colorButtons[nextIndex].dataset.color;
    selectColor(nextColor);
    const currentOptions=pal.querySelector('.color-options');
    const selectedButton=[...currentOptions.querySelectorAll('.color-btn:not(.color-btn-add)')]
      .find(button=>button.dataset.color===nextColor);
    selectedButton?.scrollIntoView({behavior:'smooth',block:'nearest',inline:'nearest'});
  }));
  options.scrollLeft=previousScrollLeft;
  updateArrows();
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
      b.addEventListener('click',async e=>{
        e.stopPropagation();
        if(!await showConfirmDialog(`¿Eliminar color "${b.dataset.r}"?`))return;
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
      b.addEventListener('click',async e=>{
        e.stopPropagation();
        if(!await showConfirmDialog(`¿Eliminar color "${b.dataset.r}"?`))return;
        state.customColors=state.customColors.filter(c=>c.name!==b.dataset.r);
        saveColors(); renderColorPalette();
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
      saveColors(); renderColorPalette();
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
