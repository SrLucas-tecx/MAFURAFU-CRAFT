'use strict';

/* ═══════════════════════════════════════════════════════════
   MÓDULO: ESTAMBRES
═══════════════════════════════════════════════════════════ */
function renderYarns() {
  const grid=document.getElementById('yarn-inventory-grid');
  const countEl=document.getElementById('yarn-count');
  if(!grid)return;
  const q=state.ui.searchQuery.toLowerCase();
  const list=state.yarns.filter(y=>!q||`${y.nombre} ${y.color}`.toLowerCase().includes(q));
  if(countEl)countEl.textContent=`${list.length} tipo${list.length!==1?'s':''}`;
  if(!list.length){grid.innerHTML=`<div class="catalog-empty"><span class="catalog-empty-icon">🧶</span><h3>Sin estambres</h3><p>Agrega tu inventario con el botón +</p></div>`;return;}

  const levelLabel={100:'🟢 Completo',75:'🟡 Sobra mucho',50:'🟠 Sobra poco',25:'🔴 Casi sin estambre',0:'⚫ Agotado'};
  const levelColor={100:'#6bcb77',75:'#f9d423',50:'#ff9a3c',25:'#e05c6e',0:'#3d3d3d'};

  grid.innerHTML=list.map(y=>{
    const hex=y.colorHex||getHex(y.color);
    const closestLevel=[100,75,50,25,0].reduce((prev,curr)=>Math.abs(curr-y.level)<Math.abs(prev-y.level)?curr:prev);
    return `<div class="yarn-ball-card">
      <div class="yarn-ball-top">
        <div class="yarn-ball-icon" style="background:${hex}25;border-color:${hex}40">
          <span style="filter:drop-shadow(0 1px 2px rgba(0,0,0,.2))">🧶</span>
        </div>
        <div class="yarn-ball-info">
          <div class="yarn-ball-name">${escHtml(y.nombre)}</div>
          <div class="yarn-ball-meta">
            <span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${hex};margin-right:4px;vertical-align:middle"></span>
            ${escHtml(y.color)} · ${y.gramaje||'?'}g · ${y.cantidad||1} bola${y.cantidad!==1?'s':''}
          </div>
        </div>
      </div>
      <div class="yarn-level-bar">
        <div class="yarn-level-fill" style="width:${y.level||0}%;background:${levelColor[closestLevel]||'#6bcb77'}"></div>
      </div>
      <div class="yarn-card-bottom">
        <span class="yarn-level-label">${levelLabel[closestLevel]||'Nivel desconocido'}</span>
        <div class="yarn-card-actions">
          <button class="btn-icon" data-yid="${y.id}" data-action="edit" title="Editar estambre" aria-label="Editar estambre" style="width:28px;height:28px;font-size:.8rem">✏️</button>
          <button class="btn-icon" data-yid="${y.id}" data-action="up" title="Subir nivel" style="width:28px;height:28px;font-size:.8rem">+</button>
          <button class="btn-icon" data-yid="${y.id}" data-action="down" title="Bajar nivel" style="width:28px;height:28px;font-size:.8rem">−</button>
          <button class="btn-danger" data-yid="${y.id}" data-action="del" style="font-size:var(--fs-xs);padding:2px 8px">🗑</button>
        </div>
        <button type="button" class="btn-secondary yarn-details-btn" data-yid="${y.id}">Ver más</button>
      </div>
    </div>`;
  }).join('');

  grid.querySelectorAll('[data-action]').forEach(b=>{
    b.addEventListener('click',async()=>{
      const yarn=state.yarns.find(x=>x.id===b.dataset.yid);
      if(!yarn)return;
      if(b.dataset.action==='edit') {
        openYarnEditModal(yarn.id);
        return;
      }
      if(b.dataset.action==='up') yarn.level=Math.min(100,yarn.level+25);
      if(b.dataset.action==='down') yarn.level=Math.max(0,yarn.level-25);
      if(b.dataset.action==='del'){
        if(!await showConfirmDialog(`¿Eliminar "${yarn.nombre}"?`))return;
        state.yarns=state.yarns.filter(x=>x.id!==b.dataset.yid);
      }
      saveYarns(); renderYarns();
    });
  });
  grid.querySelectorAll('.yarn-details-btn').forEach(button=>button.addEventListener('click',()=>{
    const yarn=state.yarns.find(item=>item.id===button.dataset.yid);
    if(yarn)openRecordDetails(`Información del estambre: ${yarn.nombre}`,yarn);
  }));
}

function openYarnEditModal(id) {
  const yarn=state.yarns.find(item=>item.id===id);
  if(!yarn)return;
  initModalContext('modal-estambre');
  document.getElementById('y-edit-id').value=yarn.id;
  document.getElementById('yarn-modal-title').textContent='✏️ Editar estambre';
  document.getElementById('save-estambre-btn').textContent='Guardar cambios';
  document.getElementById('y-nombre').value=yarn.nombre||'';
  document.getElementById('y-gramaje').value=yarn.gramaje??'';
  document.getElementById('y-cantidad').value=yarn.cantidad??'';
  state.ui.yarnLevel=Number(yarn.level??100);
  document.querySelectorAll('#modal-estambre [data-level]').forEach(button=>{
    button.classList.toggle('selected',Number(button.dataset.level)===state.ui.yarnLevel);
  });
  window._yarnColorWidget.selectColor(yarn.color,yarn.colorHex||getHex(yarn.color));
  openModal('modal-estambre');
}

/* ═══════════════════════════════════════════════════════════
   MÓDULO: MATERIALES (insumos genéricos: ojitos, relleno, telas…)
   No están atados a un color de estambre, así que se guardan
   con su propia categoría, cantidad y notas.
═══════════════════════════════════════════════════════════ */
const MATERIAL_ICONS = {
  'Ojitos':'👀','Relleno':'☁️','Tela':'🧵','Agujas/ganchos':'🪡',
  'Broches/accesorios':'🔘','Otro':'📦',
};

function renderMaterials() {
  const grid=document.getElementById('material-inventory-grid');
  const countEl=document.getElementById('material-count');
  if(!grid)return;
  const q=state.ui.searchQuery.toLowerCase();
  const list=state.materials.filter(m=>!q||`${m.nombre} ${m.categoria} ${m.notas||''}`.toLowerCase().includes(q));
  if(countEl)countEl.textContent=`${list.length} artículo${list.length!==1?'s':''}`;
  if(!list.length){grid.innerHTML=`<div class="catalog-empty"><span class="catalog-empty-icon">📦</span><h3>Sin materiales</h3><p>Agrega ojitos, relleno, telas y más con el botón +</p></div>`;return;}

  grid.innerHTML=list.map(m=>`<div class="yarn-ball-card material-ball-card">
      <div class="yarn-ball-top">
        <div class="yarn-ball-icon material-card-icon" style="background:var(--color-accent-soft);border-color:var(--color-border)">
          <span>${MATERIAL_ICONS[m.categoria]||'📦'}</span>
        </div>
        <div class="yarn-ball-info">
          <div class="yarn-ball-name">${escHtml(m.nombre)}</div>
          <div class="yarn-ball-meta">${escHtml(m.categoria)} · ${m.cantidad||0} unid.</div>
        </div>
      </div>
      <p class="material-card-notes">${m.notas?escHtml(m.notas):'<span class="project-card-placeholder">Sin notas</span>'}</p>
      <div class="yarn-card-bottom">
        <div class="yarn-card-actions">
          <button class="btn-icon" data-mid="${m.id}" data-action="up" title="Sumar 1" style="width:28px;height:28px;font-size:.8rem">+</button>
          <button class="btn-icon" data-mid="${m.id}" data-action="down" title="Restar 1" style="width:28px;height:28px;font-size:.8rem">−</button>
          <button class="btn-danger" data-mid="${m.id}" data-action="del" style="font-size:var(--fs-xs);padding:2px 8px">🗑</button>
        </div>
        <button type="button" class="btn-secondary material-details-btn" data-mid="${m.id}">Ver más</button>
      </div>
    </div>`).join('');

  grid.querySelectorAll('[data-action]').forEach(b=>{
    b.addEventListener('click',async()=>{
      const mat=state.materials.find(x=>x.id===b.dataset.mid);
      if(!mat)return;
      if(b.dataset.action==='up') mat.cantidad=(mat.cantidad||0)+1;
      if(b.dataset.action==='down') mat.cantidad=Math.max(0,(mat.cantidad||0)-1);
      if(b.dataset.action==='del'){
        if(!await showConfirmDialog(`¿Eliminar "${mat.nombre}"?`))return;
        state.materials=state.materials.filter(x=>x.id!==b.dataset.mid);
      }
      saveMaterials(); renderMaterials();
    });
  });
  grid.querySelectorAll('.material-details-btn').forEach(button=>button.addEventListener('click',()=>{
    const material=state.materials.find(item=>item.id===button.dataset.mid);
    if(material)openRecordDetails(`Información del material: ${material.nombre}`,material);
  }));
}
