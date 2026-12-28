'use strict';

/* ═══════════════════════════════════════════════════════════
   MÓDULO: PROYECTOS
═══════════════════════════════════════════════════════════ */
function calcProjectPrice(material, hours, hourRate, pct) {
  const labor=hours*hourRate;
  const base=Number(material)+labor;
  return base+(base*pct/100);
}

function renderProjects() {
  const grid=document.getElementById('projects-grid');
  const countEl=document.getElementById('projects-count');
  if(!grid)return;
  const q=state.ui.searchQuery.toLowerCase().trim();
  const st=state.ui.filterStatus;
  const tg=state.ui.filterTagProj;
  const list=state.projects.filter(p=>{
    const colorNames=(p.colors||[]).map(c=>c.name);
    if(state.ui.filterColor!=='Todos'&&!colorNames.includes(state.ui.filterColor))return false;
    if(st&&p.estado!==st)return false;
    if(tg&&!(p.tags||[]).includes(tg))return false;
    if(q&&!`${p.nombre} ${p.cliente||''} ${p.notas||''} ${colorNames.join(' ')}`.toLowerCase().includes(q))return false;
    return true;
  }).sort((a,b)=>b.fecha-a.fecha);

  if(countEl)countEl.textContent=`${list.length} proyecto${list.length!==1?'s':''}`;
  if(!list.length){
    grid.innerHTML=`<div class="catalog-empty"><span class="catalog-empty-icon">📋</span><h3>Sin proyectos</h3><p>Agrega tu primer proyecto con el botón +</p></div>`;
    return;
  }
  grid.innerHTML=list.map(p=>renderProjectCard(p)).join('');
  grid.querySelectorAll('.project-status-select').forEach(select=>select.addEventListener('change',()=>{
    setProjectStatus(select.dataset.id,select.value);
  }));
  grid.querySelectorAll('.btn-finish').forEach(b=>b.addEventListener('click',()=>{
    setProjectStatus(b.dataset.id,b.dataset.nextStatus||'terminado');
  }));
  grid.querySelectorAll('.btn-delete-proj').forEach(b=>b.addEventListener('click',async()=>{
    const pr=state.projects.find(x=>x.id===b.dataset.id);
    if(!pr||!await showConfirmDialog(`¿Eliminar proyecto "${pr.nombre}"?`))return;
    state.projects=state.projects.filter(x=>x.id!==b.dataset.id);
    saveProjects(); renderProjects(); showToast('🗑 Proyecto eliminado');
  }));
  grid.querySelectorAll('.project-avatar img').forEach(img=>img.addEventListener('click',()=>openLightbox(img.src)));
  grid.querySelectorAll('.project-avatar-edit-btn').forEach(b=>b.addEventListener('click',()=>{
    openProjectEditModal(b.dataset.id);
  }));
}

function setProjectStatus(id,status) {
  const project=state.projects.find(x=>x.id===id);
  if(!project)return;
  project.estado=status;
  if(status==='terminado'||status==='entregado') project.fechaFin=Date.now();
  saveProjects();
  renderProjects();
  showToast(`✅ Estado actualizado: ${projectStatusLabel(status)}`,'success');
}

function projectStatusLabel(status) {
  return {pendiente:'Pendiente',progreso:'En progreso',terminado:'Terminado',entregado:'Entregado'}[status]||status;
}

function renderProjectCard(p) {
  const statusOptions=[
    ['pendiente','⏳ Pendiente'],
    ['progreso','🔧 En progreso'],
    ['terminado','✅ Terminado'],
    ['entregado','📦 Entregado'],
  ];
  const statusSelect=`<label class="project-status-control" title="Cambiar estado">
    <span class="sr-only">Estado del proyecto</span>
    <select class="project-status-select status-${p.estado||'pendiente'}" data-id="${p.id}">
      ${statusOptions.map(([value,label])=>`<option value="${value}"${(p.estado||'pendiente')===value?' selected':''}>${label}</option>`).join('')}
    </select>
  </label>`;
  const tagHtml=(p.tags||[]).map(t=>`<span class="tag ${TAG_CLASSES[t]||'tag-custom'}">${escHtml(tagLabel(t))}</span>`).join('');

  let priceHtml='';
  {
    const hourRate=state.settings.hourRate||0;
    const baseCost=(p.costoMaterial||0)+(p.horas||0)*hourRate;
    const totalCost=(p.totalCost!=null&&p.totalCost!==0)?p.totalCost:baseCost;
    const suggested=(p.suggestedPrice!=null&&p.suggestedPrice!==0)?p.suggestedPrice:calcProjectPrice(p.costoMaterial||0,p.horas||0,hourRate,p.detalle||30);
    const sold=p.soldPrice||0;
    const showSold=p.estado==='entregado'&&sold;
    const gain=showSold?sold-totalCost:suggested-totalCost;
    priceHtml=`<div class="price-row">
      <span class="price-main">${formatMXN(showSold?sold:suggested)}</span>
      <span class="price-sub">${showSold?'vendido':'costo estimado'}</span>
      ${gain?`<span class="price-gain ${gain<0?'negative':''}">${gain>=0?'▲ ganancia: ':'▼ pérdida: '}${formatMXN(Math.abs(gain))}</span>`:''}
    </div>`;
  }

  const avatarContent=p.photos?.[0]?`<img src="${p.photos[0]}" alt="${escHtml(p.nombre)}">`:escHtml((p.nombre||'?').charAt(0).toUpperCase());

  const extras=(p.extras||[]).map(e=>`<span class="tag tag-custom">${escHtml(e)}</span>`).join('');
  const colors=colorsChipsHtml(p.colors);
  const bodyHtml=`
    ${p.notas?`<div style="font-size:var(--fs-xs);color:var(--color-text-muted)">${escHtml(p.notas)}</div>`:''}
    <div style="display:flex;flex-wrap:wrap;gap:var(--space-2);align-items:center">
      ${colors}${extras}${tagHtml}
    </div>
    <div style="font-size:var(--fs-xs);color:var(--color-text-muted)">
      ${p.metros?`📏 ${p.metros} m · `:''}${p.costoMaterial?`💰 Material: ${formatMXN(p.costoMaterial)} · `:''}${p.horas?`⏱ ${p.horas} h`:''}
    </div>
    ${priceHtml}`;
  let leftBtn='<span style="flex:1"></span>';
  if(p.estado!=='terminado'&&p.estado!=='entregado') leftBtn=`<button class="btn-success btn-finish" data-id="${p.id}" data-next-status="terminado" style="font-size:var(--fs-xs);flex:1">✅ Marcar terminado</button>`;
  else if(p.estado==='terminado') leftBtn=`<button class="btn-secondary btn-finish" data-id="${p.id}" data-next-status="entregado" style="font-size:var(--fs-xs);flex:1">📦 Marcar entregado</button>`;
  const footerHtml=`${leftBtn}<button class="btn-danger btn-delete-proj" data-id="${p.id}" style="font-size:var(--fs-xs);flex:1">🗑 Eliminar</button>`;

  return `<div class="project-card">
    <div class="project-card-header">
      <div class="project-avatar-wrap">
        <div class="project-avatar">${avatarContent}</div>
        <button type="button" class="project-avatar-edit-btn" data-id="${p.id}" title="Editar proyecto">✏️</button>
      </div>
      <div style="flex:1;min-width:0">
        <div class="project-card-title-row">
          <span class="project-title" title="${escHtml(p.nombre)}">${escHtml(p.nombre)}</span>
          ${statusSelect}
        </div>
        <div style="font-size:var(--fs-xs);color:var(--color-text-muted)">${p.cliente?'👤 '+escHtml(p.cliente):''}</div>
      </div>
      <span class="project-days" title="Antigüedad">📅 ${daysSince(p.fecha)}</span>
    </div>
    <div class="project-card-body">${bodyHtml}</div>
    <div class="project-card-footer">${footerHtml}</div>
  </div>`;
}

function openFinishModal(id) {
  const p=state.projects.find(x=>x.id===id);
  if(!p)return;
  document.getElementById('finish-project-id').value=id;
  document.getElementById('f-precio-real').value=p.soldPrice||p.suggestedPrice||'';
  document.getElementById('f-tiempo-real').value=p.tiempoReal||'';
  document.getElementById('f-notas').value=p.notasFinales||'';
  openModal('modal-finish');
}
