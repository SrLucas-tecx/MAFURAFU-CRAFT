'use strict';

/* ═══════════════════════════════════════════════════════════
   UTILIDADES
═══════════════════════════════════════════════════════════ */
function uid(prefix='id') { return prefix+'-'+Date.now().toString(36)+Math.random().toString(36).slice(2,7); }

function escHtml(s) {
  return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

function isLight(hex='#fff') {
  const c=(hex||'#fff').replace('#','');
  if(c.length<6)return true;
  const [r,g,b]=[0,2,4].map(i=>parseInt(c.slice(i,i+2),16));
  return (r*299+g*587+b*114)/1000>155;
}

function normHex(v) {
  v=(v||'').trim().replace(/^#+/,'');
  if(/^[0-9a-fA-F]{6}$/.test(v)) return '#'+v.toLowerCase();
  if(/^[0-9a-fA-F]{3}$/.test(v)) { const [r,g,b]=v.split(''); return '#'+r+r+g+g+b+b; }
  return null;
}

function formatMXN(n) { return '$'+Number(n||0).toLocaleString('es-MX',{minimumFractionDigits:2,maximumFractionDigits:2}); }

function showToast(msg, type='default') {
  let c=document.getElementById('toast-container');
  if(!c) {
    c=document.createElement('div');
    c.id='toast-container';
    c.setAttribute('aria-live','polite');
    document.body.appendChild(c);
  }
  const t=document.createElement('div');
  t.className=`toast ${type}`;
  t.textContent=msg;
  c.appendChild(t);
  requestAnimationFrame(()=>requestAnimationFrame(()=>t.classList.add('show')));
  setTimeout(()=>{ t.classList.remove('show'); setTimeout(()=>t.remove(),350); }, 3200);
}

function openAppDialog({message,title='Confirmar',showInput=false,inputValue='',confirmLabel='Aceptar',cancelLabel='Cancelar',dismissValue}) {
  const overlay=document.getElementById('app-dialog');
  const titleEl=document.getElementById('app-dialog-title');
  const messageEl=document.getElementById('app-dialog-message');
  const inputWrap=document.getElementById('app-dialog-input-wrap');
  const input=document.getElementById('app-dialog-input');
  const confirmButton=document.getElementById('app-dialog-confirm');
  const cancelButton=document.getElementById('app-dialog-cancel');
  if(!overlay||!titleEl||!messageEl||!inputWrap||!input||!confirmButton||!cancelButton) {
    throw new Error('No se encontró la interfaz de diálogo de la aplicación.');
  }
  if(overlay.classList.contains('open'))throw new Error('Ya hay un diálogo abierto.');

  titleEl.textContent=title;
  messageEl.textContent=message;
  inputWrap.hidden=!showInput;
  input.value=String(inputValue??'');
  confirmButton.textContent=confirmLabel;
  cancelButton.textContent=cancelLabel;
  overlay.setAttribute('aria-hidden','false');
  overlay.classList.add('open');

  const previousFocus=document.activeElement;
  const previousOverflow=document.body.style.overflow;
  document.body.style.overflow='hidden';

  return new Promise(resolve=>{
    const cancelValue=showInput?null:false;
    const closeValue=dismissValue!==undefined?dismissValue:cancelValue;
    let finished=false;
    const finish=value=>{
      if(finished)return;
      finished=true;
      overlay.classList.remove('open');
      overlay.setAttribute('aria-hidden','true');
      document.body.style.overflow=previousOverflow;
      document.removeEventListener('keydown',handleKeydown);
      overlay.onclick=null;
      confirmButton.onclick=null;
      cancelButton.onclick=null;
      if(previousFocus instanceof HTMLElement&&previousFocus.isConnected)previousFocus.focus();
      resolve(value);
    };
    const handleKeydown=event=>{
      if(event.key==='Escape') {
        event.preventDefault();
        finish(closeValue);
      } else if(event.key==='Enter'&&showInput&&event.target===input) {
        event.preventDefault();
        finish(input.value);
      } else if(event.key==='Tab') {
        const focusable=showInput?[input,cancelButton,confirmButton]:[cancelButton,confirmButton];
        const index=focusable.indexOf(document.activeElement);
        if(event.shiftKey&&index<=0) {
          event.preventDefault();
          focusable[focusable.length-1].focus();
        } else if(!event.shiftKey&&index===focusable.length-1) {
          event.preventDefault();
          focusable[0].focus();
        }
      }
    };
    overlay.onclick=event=>{if(event.target===overlay)finish(closeValue);};
    confirmButton.onclick=()=>finish(showInput?input.value:true);
    cancelButton.onclick=()=>finish(cancelValue);
    document.addEventListener('keydown',handleKeydown);
    (showInput?input:confirmButton).focus();
  });
}

function showConfirmDialog(message,options={}) {
  return openAppDialog({message,...options});
}

function showPromptDialog(message,defaultValue='') {
  return openAppDialog({message,title:'Escribe un nombre',showInput:true,inputValue:defaultValue,confirmLabel:'Guardar'});
}

// Tiempo relativo desde una fecha
function timeAgo(ts) {
  const diff=Date.now()-ts;
  const days=Math.floor(diff/864e5);
  if(days<1)  return 'hoy';
  if(days<30) return `${days} día${days>1?'s':''}`;
  const months=Math.floor(days/30);
  if(months<12) return `${months} mes${months>1?'es':''}`;
  const years=Math.floor(months/12);
  return `${years} año${years>1?'s':''}`;
}

function daysSince(ts) {
  const days=Math.floor((Date.now()-ts)/864e5);
  if(days<30) return `${days} día${days!==1?'s':''}`;
  const m=Math.floor(days/30);
  if(m<12) return `${m} mes${m!==1?'es':''}`;
  const y=Math.floor(m/12);
  return `${y} año${y!==1?'s':''}`;
}

/* ═══════════════════════════════════════════════════════════
   ALMACENAMIENTO
═══════════════════════════════════════════════════════════ */
function save(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch {
    showToast('⚠️ No se pudo guardar: el almacenamiento del navegador está lleno','error');
    return false;
  }
}
function load(key, fallback=[]) {
  try { const r=localStorage.getItem(key); return r?JSON.parse(r):fallback; }
  catch { return fallback; }
}

function loadAll() {
  state.customColors = load(SK.colors,   []);
  state.patterns     = load(SK.patterns, MOCK_PATTERNS);
  // Migración: asegurar que cada tutorial tenga un arreglo `colors`
  // (colores primarios/secundarios). Los tutoriales antiguos solo
  // tenían un color único en `color`/`colorHex`.
  state.patterns.forEach(p=>{
    if(!Array.isArray(p.colors)||!p.colors.length) {
      p.colors = p.color ? [{ name:p.color, hex:p.colorHex||getHex(p.color), type:'primario' }] : [];
    }
  });
  state.projects     = load(SK.projects, []);
  // Migración: asegurar que los colores de proyecto tengan `type`
  state.projects.forEach(pr=>{
    (pr.colors||[]).forEach(c=>{ if(!c.type) c.type='primario'; });
  });
  state.quotes       = load(SK.quotes,   []);
  state.yarns        = load(SK.yarns,    MOCK_YARNS);
  state.materials    = load(SK.materials, []);
  state.uploadedPatterns = load(SK.uploads, []);
  state.clients      = load(SK.clients,  MOCK_CLIENTS);
  state.timers       = load(SK.timers,   []);
  const s            = load(SK.settings, {});
  state.settings     = { ...state.settings, ...s };

  // Primera visita: guardar mock data
  if(!localStorage.getItem(SK.visited)) {
    localStorage.setItem(SK.visited,'1');
    save(SK.patterns, state.patterns);
    save(SK.yarns,    state.yarns);
    save(SK.clients,  state.clients);
    setTimeout(()=>showToast('¡Bienvenida a MAFURAFU CRAFTS & HUB! 🧶✨','success'),600);
  }
}

function savePatterns()  { save(SK.patterns, state.patterns); }
function saveProjects()  { save(SK.projects, state.projects); }
function saveQuotes()    { save(SK.quotes,   state.quotes); }
function saveYarns()     { return save(SK.yarns, state.yarns); }
function saveMaterials() { save(SK.materials, state.materials); }
function saveUploads()   { save(SK.uploads,   state.uploadedPatterns); }
function saveClients()   { save(SK.clients,  state.clients); }
function saveTimers()    { save(SK.timers,   state.timers); }
function saveColors()    { return save(SK.colors, state.customColors); }
function saveSettings()  { save(SK.settings, state.settings); }
