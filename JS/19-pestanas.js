'use strict';

/* SPRINT 4 · PUNTO POR PUNTO: una pestaña por cotización */
const QT_KEY='mafurafu_quote_tabs';
let qTabs=[], qActive=null;

const newQuoteTab=(name,form={},savedId=null)=>({id:uid('qt'),name:name||`Cotización ${qTabs.length+1}`,form,savedId,dirty:false,step:1});
const activeTab=()=>qTabs.find(t=>t.id===qActive);
const storeTabs=()=>save(QT_KEY,{tabs:qTabs,active:qActive});
const quoteStepNames={1:'Mano de obra',2:'Estambre e hilo',3:'Otros insumos',4:'Costos fijos',5:'Precio y ganancia'};

function renderQuoteStep(){
  const tab=activeTab();
  const blocks=[...document.querySelectorAll('#quote-layout [data-quote-step]')];
  if(!blocks.length)return;
  const step=Math.max(1,Math.min(Number(tab?.step)||1,blocks.length));
  if(tab)tab.step=step;
  blocks.forEach(block=>{block.hidden=Number(block.dataset.quoteStep)!==step;});
  const name=quoteStepNames[step]||`Paso ${step}`;
  const label=document.getElementById('quote-step-label');
  if(label)label.textContent=name;
  const count=document.getElementById('quote-step-count');
  if(count)count.textContent=`Paso ${step} de ${blocks.length}`;
  const track=document.querySelector('.quote-step-track');
  if(track)track.setAttribute('aria-valuenow',String(step));
  const progress=document.getElementById('quote-step-progress');
  if(progress)progress.style.width=`${(step/blocks.length)*100}%`;
  const previous=document.getElementById('quote-prev-btn');
  if(previous)previous.hidden=step===1;
  const next=document.getElementById('quote-next-btn');
  if(next)next.hidden=step===blocks.length;
  const saveButton=document.getElementById('save-quote-btn');
  if(saveButton)saveButton.hidden=step!==blocks.length;
}

function moveQuoteStep(direction){
  const tab=activeTab();
  if(!tab)return;
  const maxStep=document.querySelectorAll('#quote-layout [data-quote-step]').length;
  tab.step=Math.max(1,Math.min(maxStep,(Number(tab.step)||1)+direction));
  stashForm();
  renderQuoteStep();
  storeTabs();
}

function cancelQuoteWizard(){
  const tab=activeTab();
  if(tab?.savedId){
    const saved=state.quotes.find(quote=>quote.id===tab.savedId);
    if(saved){
      tab.form=formFromQuote(saved);
      tab.dirty=false;
      tab.step=1;
    }else{
      qTabs=qTabs.filter(item=>item.id!==tab.id);
    }
  }else if(tab){
    qTabs=qTabs.filter(item=>item.id!==tab.id);
  }
  if(!qTabs.some(item=>item.id===qActive))qActive=qTabs[0]?.id||null;
  storeTabs();
  renderTabs();
  const workspace=document.getElementById('quote-workspace');
  if(workspace)workspace.hidden=true;
  document.getElementById('quotes-list-section')?.scrollIntoView({behavior:'smooth',block:'start'});
}

function readForm(){
  const fields={};
  document.querySelectorAll('#quote-layout .q-calc[id]').forEach(el=>fields[el.id]=el.value);
  const val=(row,c)=>row.querySelector(c).value;
  const insumos=[...document.querySelectorAll('#q-insumos-list .insumo-row')].map(r=>({
    materialId:r.closest('.insumo-entry')?.querySelector('.insumo-material')?.value||'',
    nombre:val(r,'.insumo-nombre'),costoPaquete:val(r,'.insumo-costo-pkg'),
    piezasPaquete:val(r,'.insumo-piezas-pkg'),piezasUsadas:val(r,'.insumo-piezas-usadas')}));
  return{fields,insumos};
}

function loadForm(form){
  const fields=form.fields||{};
  document.querySelectorAll('#quote-layout .q-calc[id]').forEach(el=>{
    el.value=fields[el.id]??(el.id==='q-yarn-mode'?'bolitas':'');
  });
  document.getElementById('q-insumos-list').innerHTML='';
  (form.insumos||[]).forEach(i=>addInsumoRow(i));
  renderQuotes();
}

/* Guarda lo escrito en la pestaña activa */
function stashForm(){
  const tab=activeTab(); if(!tab)return;
  const form=readForm();
  if(JSON.stringify(form)===JSON.stringify(tab.form))return;
  tab.form=form; tab.dirty=true; storeTabs(); renderTabs();
}

function openTab(id){
  const previousTab=qActive;
  qActive=id;
  const tab=activeTab();
  if(!tab)return;
  if(!tab.step)tab.step=1;
  document.getElementById('quote-workspace').hidden=false;
  loadForm(tab.form);
  renderQuoteStep();
  activeTab().form=readForm(); storeTabs(); renderTabs();
  if(previousTab&&previousTab!==id)playTabObjectAnimation(document.getElementById('quote-layout'));
}
function addTab(tab){ qTabs.push(tab); openTab(tab.id); }

async function closeTab(id){
  const tab=qTabs.find(t=>t.id===id);
  if(tab.dirty&&!await showConfirmDialog(`"${tab.name}" tiene cambios sin guardar. ¿Cerrarla?`))return;
  const i=qTabs.indexOf(tab);
  qTabs.splice(i,1);
  if(!qTabs.length){addTab(newQuoteTab());return;}
  if(id===qActive)openTab(qTabs[Math.max(0,i-1)].id);
  else{storeTabs();renderTabs();}
}

async function renameTab(){
  const tab=activeTab();
  const name=(await showPromptDialog('Nombre de la cotización:',tab.name))?.trim();
  if(!name)return;
  tab.name=name; tab.dirty=true; storeTabs(); renderTabs();
}

function renderTabs(){
  const bar=document.getElementById('q-tabs'); if(!bar)return;
  bar.innerHTML=qTabs.map(t=>`<div class="q-tab${t.id===qActive?' active':''}">
    <button type="button" data-open="${t.id}">${t.dirty?'• ':''}${escHtml(t.name)}</button>
    ${t.id===qActive?'<button type="button" data-rename title="Cambiar nombre">✏️</button>':''}
    <button type="button" data-close="${t.id}" title="Cerrar pestaña">✕</button></div>`).join('')
    +'<button type="button" class="q-tab-new" title="Nueva cotización">+</button>';
  bar.querySelectorAll('[data-open]').forEach(b=>b.addEventListener('click',()=>openTab(b.dataset.open)));
  bar.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>closeTab(b.dataset.close)));
  bar.querySelector('[data-rename]')?.addEventListener('click',renameTab);
  bar.querySelector('.q-tab-new').addEventListener('click',()=>addTab(newQuoteTab()));
}

function saveActiveQuote(){
  const tab=activeTab(); if(!tab)return;
  const data={...calcQuote(),titulo:tab.name,form:readForm(),fecha:Date.now()};
  const old=state.quotes.find(q=>q.id===tab.savedId);
  if(old)Object.assign(old,data);
  else{tab.savedId=uid('q');state.quotes.unshift({id:tab.savedId,...data});}
  tab.form=data.form; tab.dirty=false;
  saveQuotes(); storeTabs(); renderTabs(); renderQuotes();
  showToast(old?'✅ Cotización actualizada':'✅ Cotización guardada','success');
}

/* Cotizaciones guardadas antes de este sprint no traen el formulario completo */
function formFromQuote(q){
  if(q.form)return q.form;
  return{fields:{'q-horas-tejido':q.horasTejido??'','q-horas-acabados':q.horasAcabados??'','q-hour-rate':q.hourRate??'',
    'q-yarn-mode':'fijo','q-yarn-fijo':q.estambre??'','q-costos-fijos':q.costosFijos??'',
    'q-margen':q.margenPct??q.pct??'','q-comision':q.comisionPct||'','q-real-price':q.realPrice||''},
    insumos:q.insumosDetalle||[]};
}

function openSavedQuote(id){
  const q=state.quotes.find(x=>x.id===id); if(!q)return;
  const open=qTabs.find(t=>t.savedId===id);
  if(open)openTab(open.id);
  else addTab(newQuoteTab(q.titulo,formFromQuote(q),id));
  document.getElementById('q-tabs').scrollIntoView({behavior:'smooth'});
}

const baseRenderQuotes=renderQuotes;
renderQuotes=function(){
  baseRenderQuotes();
  document.querySelectorAll('#quotes-grid [data-qid]').forEach(del=>{
    const b=document.createElement('button');
    b.type='button'; b.className='btn-secondary q-open'; b.textContent='📂 Abrir en pestaña';
    b.addEventListener('click',()=>openSavedQuote(del.dataset.qid));
    del.before(b);
  });
};

document.addEventListener('DOMContentLoaded',()=>{
  const stored=load(QT_KEY,null);
  qTabs=stored?.tabs||[];
  if(qTabs.length)openTab(qTabs.some(t=>t.id===stored.active)?stored.active:qTabs[0].id);
  else addTab(newQuoteTab());
  document.getElementById('quote-prev-btn')?.addEventListener('click',()=>moveQuoteStep(-1));
  document.getElementById('quote-next-btn')?.addEventListener('click',()=>moveQuoteStep(1));
  document.getElementById('cancel-quote-btn')?.addEventListener('click',cancelQuoteWizard);
  document.getElementById('new-quote-btn')?.addEventListener('click',()=>{
    addTab(newQuoteTab());
    document.getElementById('quote-workspace').scrollIntoView({behavior:'smooth',block:'start'});
  });
  const layout=document.getElementById('quote-layout');
  ['input','change','click'].forEach(ev=>layout.addEventListener(ev,e=>{
    if(e.target.closest('#save-quote-btn, #cancel-quote-btn, #quote-next-btn, #quote-prev-btn'))return;
    setTimeout(stashForm,0);
  },true));
  document.getElementById('fab-btn')?.addEventListener('click',()=>{
    if(state.ui.currentPage==='cotizaciones')addTab(newQuoteTab());
  });
});
