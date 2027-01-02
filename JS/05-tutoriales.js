'use strict';

/* ═══════════════════════════════════════════════════════════
   MÓDULO: TUTORIALES (CARRUSEL + CATÁLOGO)
═══════════════════════════════════════════════════════════ */
let tutColorWidget=null;

function tutorialHasColor(pattern,color) {
  const colorNames=(pattern.colors&&pattern.colors.length)
    ?pattern.colors.map(item=>item.name)
    :[pattern.color].filter(Boolean);
  return color==='Todos'||colorNames.includes(color);
}

function getFilteredTuts() {
  const q=state.ui.searchQuery.toLowerCase().trim();
  return state.patterns.filter(p=>{
    const colorNames=(p.colors&&p.colors.length)?p.colors.map(c=>c.name):[p.color].filter(Boolean);
    if(!tutorialHasColor(p,state.ui.filterColor))return false;
    if(state.ui.filterTagTut&&!(p.tags||[]).includes(state.ui.filterTagTut))return false;
    if(q&&!`${p.titulo} ${p.personaje} ${p.saga} ${colorNames.join(' ')}`.toLowerCase().includes(q))return false;
    return true;
  });
}

function renderCarousel() {
  const track=document.getElementById('carousel-track');
  if(!track)return;
  const recent=state.patterns
    .filter(pattern=>tutorialHasColor(pattern,state.ui.filterColor))
    .sort((a,b)=>b.fecha-a.fecha)
    .slice(0,6);
  if(!recent.length){
    track.innerHTML=`<p class="carousel-empty">${state.ui.filterColor==='Todos'?'Aún no hay tutoriales guardados.':'No hay tutoriales recientes para este color.'}</p>`;
    return;
  }
  track.innerHTML=recent.map(p=>{
    const hex=mainColorHex(p.colors,p.color,p.colorHex);
    const embed=toEmbedUrl(p.url);
    return `<div class="carousel-card" style="--yarn-color:${hex}" data-id="${p.id}" role="button" tabindex="0" title="${escHtml(p.titulo)}">
      <div class="carousel-card-thumb">${embed?'▶️':'🧶'}</div>
      <div class="carousel-card-body">
        <div class="carousel-card-title">${escHtml(p.titulo)}</div>
        <div class="carousel-card-sub">${escHtml(p.personaje)}${p.saga?' · '+escHtml(p.saga):''}</div>
      </div>
    </div>`;
  }).join('');
  track.querySelectorAll('.carousel-card').forEach(c=>{
    const go=()=>{
      const t=document.querySelector(`.pattern-card[data-id="${c.dataset.id}"]`);
      if(t){t.scrollIntoView({behavior:'smooth',block:'center'});t.style.outline='3px solid var(--color-accent)';setTimeout(()=>t.style.outline='',1500);}
    };
    c.addEventListener('click',go);
    c.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')go();});
  });
}

function renderCatalog() {
  const grid=document.getElementById('catalog-grid');
  const countEl=document.getElementById('catalog-count');
  if(!grid)return;
  const filtered=getFilteredTuts().sort((a,b)=>b.fecha-a.fecha);
  if(countEl)countEl.textContent=`${filtered.length} tutorial${filtered.length!==1?'es':''}`;
  if(!filtered.length){
    grid.innerHTML=`<div class="catalog-empty"><span class="catalog-empty-icon">🔍</span><h3>Sin resultados</h3><p>Cambia los filtros o agrega un tutorial nuevo.</p></div>`;
    return;
  }
  grid.innerHTML=filtered.map(p=>renderTutCard(p)).join('');
  grid.querySelectorAll('.btn-delete').forEach(b=>b.addEventListener('click',()=>deleteTutorial(b.dataset.id)));
  grid.querySelectorAll('.card-link-edit').forEach(b=>b.addEventListener('click',()=>openEditLink(b.dataset.id)));
  grid.querySelectorAll('.view-pattern-btn').forEach(b=>b.addEventListener('click',()=>openViewPattern(b.dataset.id)));
  grid.querySelectorAll('.btn-play').forEach(b=>b.addEventListener('click',()=>{
    const p=state.patterns.find(x=>x.id===b.dataset.id);
    if(p){p.vistas=(p.vistas||0)+1;savePatterns();}
    openFloatPlayer(b.dataset.url, b.dataset.title);
  }));
}

function renderTutCard(p) {
  const hex=mainColorHex(p.colors,p.color,p.colorHex);
  const embed=toEmbedUrl(p.url);
  const tc=isLight(hex)?'#2d2040':'#ffffff';
  const platformIcon=PLATFORM_ICONS[p.linkType||'outro']||'🔗';
  const tagHtml=(p.tags||[]).map(t=>`<span class="tag ${TAG_CLASSES[t]||'tag-custom'}">${escHtml(tagLabel(t))}</span>`).join('');
  const colorsArr=(p.colors&&p.colors.length)?p.colors:(p.color?[{name:p.color,hex:p.colorHex||getHex(p.color),type:'primario'}]:[]);
  const colorNames=colorsArr.map(c=>c.name).join(', ')||'—';

  let videoSection='';
  if(embed) {
    videoSection=`<div class="card-video"><iframe src="${embed}" title="${escHtml(p.titulo)}" allow="accelerometer;autoplay;clipboard-write;encrypted-media;gyroscope;picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`;
  } else if(p.url) {
    videoSection=`<div class="card-no-video"><div class="card-no-video-inner">${platformIcon}<span><a href="${escHtml(p.url)}" target="_blank" style="color:var(--color-accent)">Ver en ${p.linkType||'web'} ↗</a></span></div></div>`;
  } else {
    videoSection=`<div class="card-no-video"><div class="card-no-video-inner">🧶<span>Sin enlace</span></div></div>`;
  }

  return `<article class="pattern-card" data-id="${p.id}" style="--yarn-color:${hex}">
    ${videoSection}
    <div class="card-body">
      <h3 class="card-title">${escHtml(p.titulo)}</h3>
      <div class="card-meta">
        <span class="tag tag-persona">🎭 ${escHtml(p.personaje)}</span>
        ${p.saga?`<span class="tag tag-saga">📺 ${escHtml(p.saga)}</span>`:''}
        <span class="tag tag-color" style="background:${hex};color:${tc}">🧶 ${escHtml(colorNames)}</span>
      </div>
      <div class="card-colors-row">${colorsDotsHtml(colorsArr)}</div>
      ${tagHtml?`<div class="card-tags">${tagHtml}</div>`:''}
      <div class="card-link-row">
        <span>${platformIcon} ${p.linkType||'sin enlace'}</span>
        <button class="card-link-edit" data-id="${p.id}">✏️ Editar enlace</button>
      </div>
      <div class="card-footer-row">
        <span class="card-views">👁 ${p.vistas||0} · ${timeAgo(p.fecha)}</span>
        ${p.patronEscrito?`<button class="card-pattern-btn view-pattern-btn" data-id="${p.id}">📝 Patrón</button>`:''}
        ${embed?`<button class="btn-success btn-play" data-id="${p.id}" data-url="${escHtml(embed)}" data-title="${escHtml(p.titulo)}" style="font-size:var(--fs-xs)">▶️ Ver</button>`:''}
        <button class="btn-danger btn-delete" data-id="${p.id}" style="font-size:var(--fs-xs)">🗑</button>
      </div>
    </div>
  </article>`;
}

async function deleteTutorial(id) {
  const p=state.patterns.find(x=>x.id===id);
  if(!p||!await showConfirmDialog(`¿Eliminar "${p.titulo}"?`))return;
  state.patterns=state.patterns.filter(x=>x.id!==id);
  savePatterns(); renderCarousel(); renderCatalog();
  showToast('🗑 Tutorial eliminado');
}

/* ═══════════════════════════════════════════════════════════
   MÓDULO: REPRODUCTOR FLOTANTE ARRASTRABLE
═══════════════════════════════════════════════════════════ */
function initFloatPlayer() {
  const player=document.getElementById('float-player');
  const handle=document.getElementById('float-player-handle');
  const closeBtn=document.getElementById('float-player-close');
  const iframe=document.getElementById('float-player-iframe');
  const placeholder=document.getElementById('player-placeholder');
  const openBtn=document.getElementById('open-player-btn');

  if(openBtn) openBtn.addEventListener('click',()=>{
    player.classList.toggle('open');
  });
  if(closeBtn) closeBtn.addEventListener('click',()=>{
    player.classList.remove('open');
    if(iframe){iframe.src='';iframe.style.display='none';}
    if(placeholder) placeholder.style.display='flex';
  });

  // Arrastrar
  if(handle&&player) {
    let dragging=false, ox=0, oy=0, px=0, py=0;
    handle.addEventListener('mousedown',e=>{
      dragging=true;
      const rect=player.getBoundingClientRect();
      ox=e.clientX-rect.left; oy=e.clientY-rect.top;
      player.style.right='auto'; player.style.bottom='auto';
      document.body.style.userSelect='none';
    });
    document.addEventListener('mousemove',e=>{
      if(!dragging)return;
      px=e.clientX-ox; py=e.clientY-oy;
      player.style.left=px+'px'; player.style.top=py+'px';
    });
    document.addEventListener('mouseup',()=>{ dragging=false; document.body.style.userSelect=''; });
  }
}

function openFloatPlayer(url, title='Video') {
  const player=document.getElementById('float-player');
  const iframe=document.getElementById('float-player-iframe');
  const placeholder=document.getElementById('player-placeholder');
  const titleEl=document.getElementById('float-player-title');
  if(!player||!iframe)return;
  if(titleEl) titleEl.textContent=title;
  if(placeholder) placeholder.style.display='none';
  iframe.style.display='block';
  iframe.src=url;
  player.classList.add('open');
}

/* ═══════════════════════════════════════════════════════════
   MÓDULO: EDITAR ENLACE
═══════════════════════════════════════════════════════════ */
function openEditLink(id) {
  const p=state.patterns.find(x=>x.id===id);
  if(!p)return;
  document.getElementById('edit-link-id').value=id;
  document.getElementById('el-type').value=p.linkType||'youtube';
  document.getElementById('el-url').value=p.url||'';
  openModal('modal-edit-link');
}
