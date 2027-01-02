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
  grid.querySelectorAll('.project-details-btn').forEach(button=>button.addEventListener('click',()=>{
    const project=state.projects.find(item=>item.id===button.dataset.id);
    if(project)openRecordDetails(`Información del proyecto: ${project.nombre}`,project);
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

let openProjectStatusTrigger=null;
let openProjectStatusMenuElement=null;
let projectStatusMenuRun=0;

function closeProjectStatusMenu(returnFocus) {
  if(!openProjectStatusMenuElement)return;
  const trigger=openProjectStatusTrigger;
  openProjectStatusMenuElement.remove();
  openProjectStatusMenuElement=null;
  openProjectStatusTrigger=null;
  trigger?.setAttribute('aria-expanded','false');
  trigger?.removeAttribute('aria-controls');
  if(returnFocus&&trigger?.isConnected)trigger.focus();
}

function openProjectStatusMenu(trigger) {
  if(openProjectStatusTrigger===trigger) {
    closeProjectStatusMenu(false);
    return;
  }
  closeProjectStatusMenu(false);
  const id=trigger.dataset.id;
  const currentStatus=state.projects.find(project=>project.id===id)?.estado||'pendiente';
  const options=[
    ['pendiente','⏳ Pendiente'],
    ['progreso','🔧 En progreso'],
    ['terminado','✅ Terminado'],
    ['entregado','📦 Entregado'],
  ];
  const menu=document.createElement('div');
  menu.className='project-status-menu';
  menu.id=`project-status-menu-${++projectStatusMenuRun}`;
  menu.setAttribute('role','menu');
  menu.setAttribute('aria-label','Seleccionar estado del proyecto');
  menu.innerHTML=options.map(([value,label])=>`
    <button type="button" class="project-status-option${value===currentStatus?' selected':''}" role="menuitemradio" aria-checked="${value===currentStatus}" data-status="${value}">
      <span>${label}</span>${value===currentStatus?'<span class="project-status-check" aria-hidden="true">✓</span>':''}
    </button>`).join('');
  document.body.appendChild(menu);

  openProjectStatusTrigger=trigger;
  openProjectStatusMenuElement=menu;
  trigger.setAttribute('aria-expanded','true');
  trigger.setAttribute('aria-controls',menu.id);

  const rect=trigger.getBoundingClientRect();
  const width=Math.min(Math.max(rect.width,190),window.innerWidth-16);
  menu.style.width=`${width}px`;
  menu.style.left=`${Math.max(8,Math.min(rect.left,window.innerWidth-width-8))}px`;
  const menuHeight=menu.getBoundingClientRect().height;
  const top=rect.bottom+menuHeight+8>window.innerHeight?rect.top-menuHeight-6:rect.bottom+6;
  menu.style.top=`${Math.max(8,top)}px`;
  menu.querySelector('.project-status-option.selected')?.focus();
}

function handleProjectStatusMenuClick(event) {
  const target=event.target instanceof Element?event.target:null;
  if(!target)return;
  const option=target.closest('.project-status-option');
  if(option&&openProjectStatusMenuElement?.contains(option)) {
    const id=openProjectStatusTrigger?.dataset.id;
    const status=option.dataset.status;
    closeProjectStatusMenu(false);
    setProjectStatus(id,status);
    [...document.querySelectorAll('.project-status-trigger')].find(button=>button.dataset.id===id)?.focus();
    return;
  }
  const trigger=target.closest('.project-status-trigger');
  if(trigger) {
    openProjectStatusMenu(trigger);
    return;
  }
  if(!target.closest('.project-status-menu'))closeProjectStatusMenu(false);
}

function handleProjectStatusMenuKeydown(event) {
  if(!openProjectStatusMenuElement)return;
  const options=[...openProjectStatusMenuElement.querySelectorAll('.project-status-option')];
  const currentIndex=options.indexOf(document.activeElement);
  if(event.key==='Escape') {
    event.preventDefault();
    closeProjectStatusMenu(true);
    return;
  }
  let nextIndex=currentIndex;
  if(event.key==='ArrowDown')nextIndex=(currentIndex+1)%options.length;
  else if(event.key==='ArrowUp')nextIndex=(currentIndex-1+options.length)%options.length;
  else if(event.key==='Home')nextIndex=0;
  else if(event.key==='End')nextIndex=options.length-1;
  else return;
  event.preventDefault();
  options[nextIndex]?.focus();
}

function renderProjectCard(p) {
  const status=p.estado||'pendiente';
  const statusLabels={pendiente:'⏳ Pendiente',progreso:'🔧 En progreso',terminado:'✅ Terminado',entregado:'📦 Entregado'};
  const statusSelect=`<div class="project-status-control">
    <button type="button" class="project-status-trigger status-${status}" data-id="${p.id}" aria-haspopup="menu" aria-expanded="false" aria-label="Cambiar estado, ${projectStatusLabel(status)}">
      <span>${statusLabels[status]||projectStatusLabel(status)}</span>
      <svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="m4 6 4 4 4-4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </button>
  </div>`;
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
    <div class="project-card-notes">${p.notas?escHtml(p.notas):'<span class="project-card-placeholder">Sin notas</span>'}</div>
    <div class="project-card-chips">
      ${colors}${extras}${tagHtml}
    </div>
    <div class="project-card-measures">
      ${p.metros?`📏 ${p.metros} m · `:''}${p.costoMaterial?`💰 Material: ${formatMXN(p.costoMaterial)} · `:''}${p.horas?`⏱ ${p.horas} h`:''}
    </div>
    ${priceHtml}`;
  let leftBtn='';
  let actionClass='project-card-actions';
  if(p.estado!=='terminado'&&p.estado!=='entregado') leftBtn=`<button class="btn-success btn-finish" data-id="${p.id}" data-next-status="terminado">✅ Marcar terminado</button>`;
  else if(p.estado==='terminado') leftBtn=`<button class="btn-secondary btn-finish" data-id="${p.id}" data-next-status="entregado">📦 Marcar entregado</button>`;
  else actionClass+=' project-card-actions-single';
  const footerHtml=`<div class="${actionClass}">${leftBtn}<button class="btn-danger btn-delete-proj" data-id="${p.id}">🗑 Eliminar</button></div><button type="button" class="btn-secondary project-details-btn" data-id="${p.id}">Ver más</button>`;

  return `<div class="project-card">
    <div class="project-card-header">
      <div class="project-avatar-wrap">
        <div class="project-avatar">${avatarContent}</div>
        <button type="button" class="project-avatar-edit-btn" data-id="${p.id}" title="Editar proyecto">✏️</button>
      </div>
      <div class="project-card-info">
        <div class="project-card-title-row">
          <span class="project-title" title="${escHtml(p.nombre)}">${escHtml(p.nombre)}</span>
        </div>
        ${statusSelect}
        <div class="project-card-meta-row">
          <div class="project-card-client">${p.cliente?'👤 '+escHtml(p.cliente):'Sin cliente'}</div>
          <span class="project-days" title="Antigüedad">📅 ${daysSince(p.fecha)}</span>
        </div>
      </div>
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
