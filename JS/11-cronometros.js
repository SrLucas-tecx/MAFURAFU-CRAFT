'use strict';

/* ═══════════════════════════════════════════════════════════
   MÓDULO: CRONÓMETROS
═══════════════════════════════════════════════════════════ */
let timerRenderId=null;

function timerSeconds(timer) {
  return timer.running && timer.startedAt
    ? timer.elapsedSeconds+Math.max(0,Math.floor((Date.now()-timer.startedAt)/1000))
    : timer.elapsedSeconds;
}

function formatTimerTime(seconds) {
  const total=Math.max(0,Math.floor(seconds||0));
  const hours=Math.floor(total/3600).toString().padStart(2,'0');
  const minutes=Math.floor((total%3600)/60).toString().padStart(2,'0');
  const remaining=(total%60).toString().padStart(2,'0');
  return `${hours}:${minutes}:${remaining}`;
}

function renderTimers() {
  const grid=document.getElementById('timers-grid');
  const countEl=document.getElementById('timers-count');
  if(!grid)return;
  const q=state.ui.searchQuery.toLowerCase().trim();
  const list=state.timers.filter(t=>!q||t.name.toLowerCase().includes(q));
  if(countEl)countEl.textContent=`${list.length} cronómetro${list.length!==1?'s':''}`;
  if(!list.length) {
    grid.innerHTML='<div class="catalog-empty"><span class="catalog-empty-icon">⏱️</span><h3>Sin cronómetros</h3><p>Agrega uno para medir el tiempo de cada proyecto o tarea.</p></div>';
    return;
  }
  grid.innerHTML=list.map(timer=>`<article class="timer-card${timer.running?' is-running':''}" data-timer-id="${timer.id}">
    <div class="timer-card-header">
      <div class="timer-title-wrap"><span class="timer-status-dot"></span><h3 class="timer-name" title="${escHtml(timer.name)}">${escHtml(timer.name)}</h3></div>
      <span class="timer-status">${timer.running?'En marcha':'En pausa'}</span>
    </div>
    <div class="timer-display">${formatTimerTime(timerSeconds(timer))}</div>
    <div class="timer-actions">
      <button type="button" class="btn-primary timer-toggle" data-id="${timer.id}">${timer.running?'⏸ Pausar':'▶ Iniciar'}</button>
      <button type="button" class="btn-secondary timer-stop" data-id="${timer.id}">⏹ Parar</button>
      <button type="button" class="btn-icon timer-edit" data-id="${timer.id}" title="Cambiar nombre" aria-label="Cambiar nombre">✏️</button>
      <button type="button" class="btn-danger timer-delete" data-id="${timer.id}" title="Eliminar cronómetro" aria-label="Eliminar cronómetro">🗑</button>
    </div>
  </article>`).join('');
  grid.querySelectorAll('.timer-toggle').forEach(btn=>btn.addEventListener('click',()=>toggleTimer(btn.dataset.id)));
  grid.querySelectorAll('.timer-stop').forEach(btn=>btn.addEventListener('click',()=>stopTimer(btn.dataset.id)));
  grid.querySelectorAll('.timer-edit').forEach(btn=>btn.addEventListener('click',()=>renameTimer(btn.dataset.id)));
  grid.querySelectorAll('.timer-delete').forEach(btn=>btn.addEventListener('click',()=>deleteTimer(btn.dataset.id)));
}

function toggleTimer(id) {
  const timer=state.timers.find(x=>x.id===id);
  if(!timer)return;
  if(timer.running) {
    timer.elapsedSeconds=timerSeconds(timer); timer.running=false; timer.startedAt=null;
  } else {
    timer.running=true; timer.startedAt=Date.now();
  }
  saveTimers(); renderTimers();
}

function stopTimer(id) {
  const timer=state.timers.find(x=>x.id===id);
  if(!timer)return;
  timer.elapsedSeconds=0; timer.running=false; timer.startedAt=null;
  saveTimers(); renderTimers();
}

async function renameTimer(id) {
  const timer=state.timers.find(x=>x.id===id);
  if(!timer)return;
  const name=(await showPromptDialog('Nuevo nombre del cronómetro:',timer.name))?.trim();
  if(!name||name===timer.name)return;
  timer.name=name; saveTimers(); renderTimers();
}

async function deleteTimer(id) {
  const timer=state.timers.find(x=>x.id===id);
  if(!timer||!await showConfirmDialog(`¿Eliminar el cronómetro "${timer.name}"?`))return;
  state.timers=state.timers.filter(x=>x.id!==id); saveTimers(); renderTimers();
}

async function addTimer() {
  const name=(await showPromptDialog('Nombre del cronómetro:','Nuevo cronómetro'))?.trim();
  if(!name)return;
  state.timers.unshift({id:uid('timer'),name,elapsedSeconds:0,running:false,startedAt:null});
  saveTimers(); renderTimers(); showToast('✅ Cronómetro agregado','success');
}

function initTimersTicker() {
  if(timerRenderId)clearInterval(timerRenderId);
  timerRenderId=setInterval(()=>{
    if(state.ui.currentPage!=='cronometros'||!state.timers.some(timer=>timer.running))return;
    document.querySelectorAll('#timers-grid .timer-card').forEach(card=>{
      const timer=state.timers.find(item=>item.id===card.dataset.timerId);
      const display=card.querySelector('.timer-display');
      if(timer&&display)display.textContent=formatTimerTime(timerSeconds(timer));
    });
  },1000);
}

/* ═══════════════════════════════════════════════════════════
   MÓDULO: TEMPORIZADOR DE TRABAJO
   Independiente del resto de la aplicación y sin persistencia.
═══════════════════════════════════════════════════════════ */
function initWorkTimer() {
  const display=document.getElementById('work-timer-display');
  const startBtn=document.getElementById('work-timer-start');
  const resetBtn=document.getElementById('work-timer-reset');
  const status=document.getElementById('work-timer-status');
  if(!display||!startBtn||!resetBtn||!status)return;

  let elapsedSeconds=0;
  let timerId=null;

  const formatTime=seconds=>{
    const hours=Math.floor(seconds/3600).toString().padStart(2,'0');
    const minutes=Math.floor((seconds%3600)/60).toString().padStart(2,'0');
    const remaining=(seconds%60).toString().padStart(2,'0');
    return `${hours}:${minutes}:${remaining}`;
  };

  const render=()=>{
    display.textContent=formatTime(elapsedSeconds);
    const running=timerId!==null;
    startBtn.textContent=running?'Pausar':'Iniciar';
    status.textContent=running?'En marcha':'En pausa';
    status.classList.toggle('is-running',running);
  };

  startBtn.addEventListener('click',()=>{
    if(timerId!==null) {
      clearInterval(timerId);
      timerId=null;
    } else {
      timerId=setInterval(()=>{
        elapsedSeconds++;
        render();
      },1000);
    }
    render();
  });

  resetBtn.addEventListener('click',()=>{
    if(timerId!==null) clearInterval(timerId);
    timerId=null;
    elapsedSeconds=0;
    render();
  });

  render();
}
