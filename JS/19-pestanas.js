'use strict';

/* SPRINT 4 · PUNTO POR PUNTO: una pestaña por cotización */
const QT_KEY='mafurafu_quote_tabs';
let qTabs=[], qActive=null;

const newQuoteTab=(name,form={},savedId=null)=>({id:uid('qt'),name:name||`Cotización ${qTabs.length+1}`,form,savedId,dirty:false});
const activeTab=()=>qTabs.find(t=>t.id===qActive);
const storeTabs=()=>save(QT_KEY,{tabs:qTabs,active:qActive});

function readForm(){
  const fields={};
  document.querySelectorAll('#quote-layout .q-calc[id]').forEach(el=>fields[el.id]=el.value);
  const val=(row,c)=>row.querySelector(c).value;
  const insumos=[...document.querySelectorAll('#q-insumos-list .insumo-row')].map(r=>({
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
  qActive=id; loadForm(activeTab().form);
  activeTab().form=readForm(); storeTabs(); renderTabs();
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
  const layout=document.getElementById('quote-layout');
  ['input','change','click'].forEach(ev=>layout.addEventListener(ev,e=>{
    if(e.target.closest('#save-quote-btn'))return;
    setTimeout(stashForm,0);
  },true));
  document.getElementById('fab-btn')?.addEventListener('click',()=>{
    if(state.ui.currentPage==='cotizaciones')addTab(newQuoteTab());
  });
});
