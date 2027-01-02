'use strict';

let projectWizardStep=1;
const projectWizardStepLabels=['Proyecto','Materiales y colores','Costos y venta','Notas y etiquetas'];

function renderProjectWizardStep() {
  const steps=[...document.querySelectorAll('#modal-proyecto [data-project-step]')];
  if(!steps.length)return;
  projectWizardStep=Math.min(Math.max(projectWizardStep,1),steps.length);
  steps.forEach((step,index)=>{step.hidden=index+1!==projectWizardStep;});

  const label=document.getElementById('project-step-label');
  if(label)label.textContent=projectWizardStepLabels[projectWizardStep-1]||`Paso ${projectWizardStep}`;
  const count=document.getElementById('project-step-count');
  if(count)count.textContent=`Paso ${projectWizardStep} de ${steps.length}`;
  const progress=document.getElementById('project-step-progress');
  if(progress)progress.style.width=`${projectWizardStep/steps.length*100}%`;
  const track=document.querySelector('#modal-proyecto .project-wizard-track');
  if(track)track.setAttribute('aria-valuenow',String(projectWizardStep));

  const previous=document.getElementById('project-prev-btn');
  if(previous)previous.hidden=projectWizardStep===1;
  const next=document.getElementById('project-next-btn');
  if(next)next.hidden=projectWizardStep===steps.length;
  const save=document.getElementById('save-proyecto-btn');
  if(save)save.hidden=projectWizardStep!==steps.length;
}

function moveProjectWizardStep(direction) {
  const nextStep=projectWizardStep+direction;
  if(direction>0&&projectWizardStep===1) {
    const nameInput=document.getElementById('p-nombre');
    if(!nameInput?.value.trim()) {
      showToast('⚠️ El nombre es obligatorio','error');
      nameInput?.focus();
      return;
    }
  }
  const steps=document.querySelectorAll('#modal-proyecto [data-project-step]');
  if(nextStep<1||nextStep>steps.length)return;
  projectWizardStep=nextStep;
  renderProjectWizardStep();
  const modalBox=document.querySelector('#modal-proyecto .modal-box');
  if(modalBox)modalBox.scrollTop=0;
}

/* ═══════════════════════════════════════════════════════════
   HELPERS DE MODALES
═══════════════════════════════════════════════════════════ */
function initModalContext(modalId) {
  if(modalId==='modal-tutorial') {
    // Limpiar form
    ['t-titulo','t-personaje','t-saga','t-url'].forEach(id=>{ const el=document.getElementById(id);if(el)el.value=''; });
    const patronEditor=document.getElementById('t-patron-editor');
    if(patronEditor) patronEditor.innerHTML='';
    renderPatternColorSwatches('t-patron-colors','t-patron-editor');
    document.querySelectorAll('#tut-tag-selector input').forEach(cb=>{cb.checked=false;});
    document.querySelectorAll('#tut-tag-selector label').forEach(l=>l.classList.remove('selected'));
    document.getElementById('tut-color-panel')?.classList.remove('open');

    // Inicializar widget de colores múltiples (primarios/secundarios)
    tutColorWidget=multiColorWidgetSetup({
      tabsId:'tut-color-tabs',chipGridId:'tut-color-chips',addBtnId:'tut-btn-add-color',
      panelId:'tut-color-panel',pickerId:'tut-cpicker',hexId:'tut-chex',previewId:'tut-cpreview',
      nameId:'tut-cname',saveId:'tut-csave',summaryId:'tut-selected-summary',
      countPrimarioId:'tut-count-primario',countSecundarioId:'tut-count-secundario',
      initial:[],
    });
  }

  if(modalId==='modal-estambre') {
    ['y-nombre','y-gramaje','y-cantidad'].forEach(id=>{ const el=document.getElementById(id);if(el)el.value=''; });
    document.getElementById('y-edit-id').value='';
    document.getElementById('yarn-modal-title').textContent='🧶 Agregar estambre';
    document.getElementById('save-estambre-btn').textContent='Guardar estambre';
    window._yarnColorWidget=initYarnColorWidget();
  }

  if(modalId==='modal-material') {
    ['m-nombre','m-cantidad','m-notas'].forEach(id=>{ const el=document.getElementById(id);if(el)el.value=''; });
    const cat=document.getElementById('m-categoria'); if(cat) cat.selectedIndex=0;
  }

  if(modalId==='modal-proyecto') {
    ['p-nombre','p-cliente','p-metros','p-costo-material','p-horas','p-precio','p-notas'].forEach(id=>{ const el=document.getElementById(id);if(el)el.value=''; });
    document.querySelectorAll('#proj-tag-selector input').forEach(cb=>{cb.checked=false;});
    document.querySelectorAll('#proj-tag-selector label').forEach(l=>l.classList.remove('selected'));
    document.getElementById('p-extras-list').innerHTML='';
    document.getElementById('p-photo-preview')?.setAttribute('hidden','');
    document.getElementById('p-photo-preview-img')?.removeAttribute('src');
    const estadoSel=document.getElementById('p-estado'); if(estadoSel) estadoSel.value='pendiente';
    const numColorsInput=document.getElementById('p-num-colors'); if(numColorsInput) numColorsInput.value=1;
    const detalleSel=document.getElementById('p-detalle'); if(detalleSel) detalleSel.value='30';
    const editIdInput=document.getElementById('p-edit-id'); if(editIdInput) editIdInput.value='';
    const titleEl=document.getElementById('proyecto-modal-title'); if(titleEl) titleEl.textContent='🧶 Nuevo proyecto';
    const saveBtn=document.getElementById('save-proyecto-btn'); if(saveBtn) saveBtn.textContent='Guardar proyecto 🧶';
    projectWizardStep=1;
    renderProjectWizardStep();
    renderColorSlots(1);
    updateClientsDatalist();
  }

  if(modalId==='modal-cliente') {
    ['c-nombre','c-tel','c-notas'].forEach(id=>{ const el=document.getElementById(id);if(el)el.value=''; });
  }
}

function openProjectEditModal(id) {
  const p=state.projects.find(x=>x.id===id);
  if(!p)return;
  initModalContext('modal-proyecto');

  document.getElementById('p-edit-id').value=p.id;
  document.getElementById('p-nombre').value=p.nombre||'';
  document.getElementById('p-cliente').value=p.cliente||'';
  const estadoSel=document.getElementById('p-estado'); if(estadoSel) estadoSel.value=p.estado||'pendiente';

  const numColors=(p.colors&&p.colors.length)||1;
  document.getElementById('p-num-colors').value=numColors;
  renderColorSlots(numColors, p.colors||[]);

  if(p.photos&&p.photos[0]){
    const img=document.getElementById('p-photo-preview-img');
    if(img)img.src=p.photos[0];
    document.getElementById('p-photo-preview')?.removeAttribute('hidden');
  }

  (p.extras||[]).forEach(val=>addExtraRow(val));

  document.getElementById('p-metros').value=p.metros||0;
  document.getElementById('p-costo-material').value=p.costoMaterial||0;
  document.getElementById('p-horas').value=p.horas||0;
  const detalleSel=document.getElementById('p-detalle'); if(detalleSel) detalleSel.value=String(p.detalle||30);
  document.getElementById('p-precio').value=p.suggestedPrice||'';
  document.getElementById('p-notas').value=p.notas||'';

  document.querySelectorAll('#proj-tag-selector input').forEach(cb=>{
    cb.checked=(p.tags||[]).includes(cb.value);
    cb.closest('label')?.classList.toggle('selected',cb.checked);
  });

  const titleEl=document.getElementById('proyecto-modal-title'); if(titleEl) titleEl.textContent='✏️ Editar proyecto';
  const saveBtn=document.getElementById('save-proyecto-btn'); if(saveBtn) saveBtn.textContent='💾 Guardar cambios';

  openModal('modal-proyecto');
}

function renderColorSlots(n, prefill) {
  const container=document.getElementById('p-colors-slots');
  if(!container)return;
  container.innerHTML='';
  for(let i=0;i<n;i++){
    const existing=prefill&&prefill[i];
    const div=document.createElement('div');
    div.className='project-color-slot';
    div.style.cssText='display:flex;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap';
    const dot=document.createElement('span');
    dot.className='slot-color-dot';
    dot.style.cssText='width:18px;height:18px;border-radius:50%;background:#ddd;border:1.5px solid rgba(0,0,0,.1);flex-shrink:0';
    const lbl=document.createElement('span');
    lbl.className='slot-color-name';
    lbl.style.cssText='font-size:var(--fs-xs);font-weight:700;min-width:60px';
    lbl.textContent='Ninguno';
    const sel=document.createElement('select');
    sel.className='form-select';
    sel.style.cssText='flex:1;min-width:120px';
    sel.innerHTML=`<option value="">— elige color ${i+1} —</option>`+allColors().map(c=>`<option value="${c.name}" data-hex="${c.hex}">${c.name}</option>`).join('');
    sel.addEventListener('change',()=>{
      const opt=sel.selectedOptions[0];
      const hex=opt?.dataset.hex||getHex(opt?.value);
      dot.style.background=hex;
      lbl.textContent=opt?.value||'Ninguno';
    });
    const editBtn=document.createElement('button');
    editBtn.type='button';
    editBtn.className='slot-edit-yarn';
    editBtn.title='Editar este estambre';
    editBtn.setAttribute('aria-label',`Editar estambre ${i+1}`);
    editBtn.textContent='✏️';
    editBtn.addEventListener('click',()=>{
      sel.focus();
      sel.showPicker?.();
    });
    // Toggle Primario / Secundario
    const typeToggle=document.createElement('div');
    typeToggle.className='slot-type-toggle';
    const btnP=document.createElement('button');
    btnP.type='button'; btnP.className='slot-type-btn'+(existing?.type==='secundario'?'':' active'); btnP.dataset.type='primario'; btnP.textContent='Primario';
    const btnS=document.createElement('button');
    btnS.type='button'; btnS.className='slot-type-btn'+(existing?.type==='secundario'?' active':''); btnS.dataset.type='secundario'; btnS.textContent='Secundario';
    const selectType=(btn)=>{
      typeToggle.querySelectorAll('.slot-type-btn').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
    };
    btnP.addEventListener('click',()=>selectType(btnP));
    btnS.addEventListener('click',()=>selectType(btnS));
    typeToggle.appendChild(btnP); typeToggle.appendChild(btnS);

    div.appendChild(dot);div.appendChild(lbl);div.appendChild(sel);div.appendChild(editBtn);div.appendChild(typeToggle);
    container.appendChild(div);

    if(existing&&existing.name){
      sel.value=existing.name;
      const hex=existing.hex||getHex(existing.name);
      dot.style.background=hex;
      lbl.textContent=existing.name;
    }
  }
}

function addExtraRow(value) {
  const list=document.getElementById('p-extras-list');
  if(!list)return;
  const row=document.createElement('div');
  row.style.cssText='display:flex;gap:8px;margin-bottom:8px;align-items:center';
  row.innerHTML=`<input class="form-input extra-input" type="text" placeholder="🪡 material o 👀 ojitos…" style="flex:1" value="${value?escHtml(value):''}"/>
  <button type="button" class="btn-danger" style="font-size:.7rem;padding:4px 8px">×</button>`;
  row.querySelector('.btn-danger').addEventListener('click',()=>row.remove());
  list.appendChild(row);
}

function updateClientsDatalist() {
  const dl=document.getElementById('clients-datalist');
  if(dl) dl.innerHTML=state.clients.map(c=>`<option value="${escHtml(c.nombre)}">`).join('');
}
