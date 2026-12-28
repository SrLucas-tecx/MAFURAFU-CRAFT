'use strict';

/* ═══════════════════════════════════════════════════════════
   MÓDULO: CLIENTES
═══════════════════════════════════════════════════════════ */
function renderClients() {
  const grid=document.getElementById('clients-grid');
  const countEl=document.getElementById('clients-count');
  if(!grid)return;
  const q=state.ui.searchQuery.toLowerCase();
  const list=state.clients.filter(c=>!q||`${c.nombre} ${c.tel||''} ${c.notas||''}`.toLowerCase().includes(q));
  if(countEl)countEl.textContent=`${list.length} cliente${list.length!==1?'s':''}`;
  if(!list.length){grid.innerHTML=`<div class="catalog-empty"><span class="catalog-empty-icon">👥</span><h3>Sin clientes</h3><p>Agrega tu primer cliente con el botón +</p></div>`;return;}

  grid.innerHTML=list.map(c=>{
    const initials=c.nombre.split(' ').map(w=>w[0]).join('').slice(0,2).toUpperCase();
    const projs=state.projects.filter(p=>p.cliente===c.nombre);
    const pending=projs.filter(p=>p.estado==='pendiente'||p.estado==='progreso').length;
    const done=projs.filter(p=>p.estado==='terminado'||p.estado==='entregado').length;
    return `<div class="client-card">
      <div class="client-avatar">${initials}</div>
      <div class="client-info">
        <div class="client-name">${escHtml(c.nombre)}</div>
        <div class="client-contact">${c.tel?'📱 '+escHtml(c.tel):''}</div>
        ${c.notas?`<div style="font-size:var(--fs-xs);color:var(--color-text-muted);margin-top:var(--space-1)">${escHtml(c.notas)}</div>`:''}
        <div class="client-stats">
          <div class="client-stat"><span class="client-stat-label">Proyectos activos: </span><span class="client-stat-value">${pending}</span></div>
          <div class="client-stat"><span class="client-stat-label">Terminados: </span><span class="client-stat-value">${done}</span></div>
          ${c.saldo?`<div class="client-stat"><span class="client-stat-label">Saldo: </span><span class="client-stat-value" style="color:${c.saldo>0?'var(--color-success)':'var(--color-danger)'}">${formatMXN(c.saldo)}</span></div>`:''}
        </div>
      </div>
      <div style="display:flex;flex-direction:column;gap:var(--space-2)">
        <button class="btn-danger btn-del-client" data-id="${c.id}" style="font-size:var(--fs-xs)">🗑</button>
      </div>
    </div>`;
  }).join('');

  grid.querySelectorAll('.btn-del-client').forEach(b=>b.addEventListener('click',async()=>{
    const cl=state.clients.find(x=>x.id===b.dataset.id);
    if(!cl||!await showConfirmDialog(`¿Eliminar cliente "${cl.nombre}"?`))return;
    state.clients=state.clients.filter(x=>x.id!==b.dataset.id);
    saveClients(); renderClients(); showToast('🗑 Cliente eliminado');
  }));
}
