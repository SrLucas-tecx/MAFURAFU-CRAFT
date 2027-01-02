'use strict';

/* ═══════════════════════════════════════════════════════════
   MÓDULO: COTIZACIONES
═══════════════════════════════════════════════════════════ */
/* Lista de insumos del cotizador (bloque 3). Cada fila vive en el DOM;
   este contador solo da ids únicos a los inputs. */
let insumoSeq=0;

function insumoMaterialOptions(selectedId='') {
  const materials=[...(state.materials||[])].sort((a,b)=>(a.nombre||'').localeCompare(b.nombre||'','es'));
  return `<option value=""${selectedId?'':' selected'}>Crear insumo nuevo</option>${materials.map(material=>
    `<option value="${escHtml(material.id)}"${String(material.id)===String(selectedId)?' selected':''}>${escHtml(material.nombre)} · ${escHtml(material.categoria||'Otro')}</option>`
  ).join('')}`;
}

function refreshInsumoMaterialOptions() {
  document.querySelectorAll('#q-insumos-list .insumo-material').forEach(select=>{
    const selectedId=select.value;
    select.innerHTML=insumoMaterialOptions(selectedId);
    select.value=selectedId;
  });
}

function selectInsumoMaterial(row,materialId) {
  const material=state.materials.find(item=>String(item.id)===String(materialId));
  if(!material)return;
  row.querySelector('.insumo-nombre').value=material.nombre||'';
  row.querySelector('.insumo-costo-pkg').value=material.costoPaquete??'';
  row.querySelector('.insumo-piezas-pkg').value=material.piezasPaquete??'';
  calcQuote();
}

function saveInsumoMaterial(row) {
  const nombre=row.querySelector('.insumo-nombre').value.trim();
  const rawCost=row.querySelector('.insumo-costo-pkg').value.trim();
  const rawPieces=row.querySelector('.insumo-piezas-pkg').value.trim();
  const costoPaquete=Number(rawCost);
  const piezasPaquete=Number(rawPieces);
  if(!nombre){showToast('⚠️ Escribe el nombre del insumo','error');return;}
  if(!rawCost||!Number.isFinite(costoPaquete)||costoPaquete<0){
    showToast('⚠️ Ingresa un costo de paquete válido','error');return;
  }
  if(!rawPieces||!Number.isInteger(piezasPaquete)||piezasPaquete<=0){
    showToast('⚠️ Ingresa un número entero de piezas por paquete','error');return;
  }

  const sourceSelect=row.closest('.insumo-entry').querySelector('.insumo-material');
  const selectedId=sourceSelect.value;
  let material=state.materials.find(item=>String(item.id)===String(selectedId))
    ||state.materials.find(item=>(item.nombre||'').trim().toLowerCase()===nombre.toLowerCase());
  const updating=Boolean(material);
  if(material){
    material.nombre=nombre;
    material.costoPaquete=costoPaquete;
    material.piezasPaquete=piezasPaquete;
  }else{
    material={id:uid('mat'),nombre,categoria:'Otro',cantidad:0,notas:'',costoPaquete,piezasPaquete,fecha:Date.now()};
    state.materials.unshift(material);
  }
  saveMaterials();
  renderMaterials();
  refreshInsumoMaterialOptions();
  sourceSelect.value=String(material.id);
  calcQuote();
  showToast(updating?'✅ Material guardado actualizado':'✅ Insumo guardado en Materiales','success');
}

function addInsumoRow(data) {
  const list=document.getElementById('q-insumos-list');
  if(!list)return;
  const i=++insumoSeq;
  const entry=document.createElement('div');
  entry.className='insumo-entry';
  const selectedId=data?.materialId||'';
  entry.innerHTML=`
    <select class="form-select insumo-material" aria-label="Elegir material guardado o crear uno nuevo">
      ${insumoMaterialOptions(selectedId)}
    </select>
    <div class="insumo-row">
    <input class="form-input q-calc insumo-nombre" type="text" placeholder="Ojitos, relleno…" value="${escHtml(data?.nombre||'')}"/>
    <input class="form-input q-calc insumo-costo-pkg" type="number" placeholder="Costo paq." min="0" step="0.01" value="${escHtml(data?.costoPaquete??'')}"/>
    <input class="form-input q-calc insumo-piezas-pkg" type="number" placeholder="Pzas. paq." min="0" step="1" value="${escHtml(data?.piezasPaquete??'')}"/>
    <input class="form-input q-calc insumo-piezas-usadas" type="number" placeholder="Pzas. usadas" min="0" step="1" value="${escHtml(data?.piezasUsadas??'')}"/>
    <span class="insumo-total" data-total="${i}">$0.00</span>
    <button type="button" class="btn-secondary insumo-save" title="Guardar o actualizar este material">💾 Guardar</button>
    <button type="button" class="insumo-remove" title="Quitar insumo" aria-label="Quitar insumo">✕</button>
    </div>`;
  const row=entry.querySelector('.insumo-row');
  entry.querySelector('.insumo-material').addEventListener('change',event=>{
    if(event.target.value)selectInsumoMaterial(row,event.target.value);
  });
  entry.querySelector('.insumo-save').addEventListener('click',()=>saveInsumoMaterial(row));
  entry.querySelector('.insumo-remove').addEventListener('click',()=>{entry.remove();calcQuote();});
  row.querySelectorAll('.q-calc').forEach(inp=>inp.addEventListener('input',calcQuote));
  list.appendChild(entry);
  if(selectedId)selectInsumoMaterial(row,selectedId);
  calcQuote();
}

/* Suma los insumos y de paso actualiza el subtotal visible de cada fila. */
function calcInsumos() {
  let total=0;
  document.querySelectorAll('#q-insumos-list .insumo-row').forEach(row=>{
    const costoPkg=Number(row.querySelector('.insumo-costo-pkg')?.value||0);
    const piezasPkg=Number(row.querySelector('.insumo-piezas-pkg')?.value||0);
    const usadas=Number(row.querySelector('.insumo-piezas-usadas')?.value||0);
    const sub=piezasPkg>0?(costoPkg/piezasPkg)*usadas:0;
    total+=sub;
    const el=row.querySelector('.insumo-total');
    if(el)el.textContent=formatMXN(sub);
  });
  return total;
}

function readInsumos() {
  return [...document.querySelectorAll('#q-insumos-list .insumo-row')].map(row=>{
    const costoPaquete=Number(row.querySelector('.insumo-costo-pkg')?.value||0);
    const piezasPaquete=Number(row.querySelector('.insumo-piezas-pkg')?.value||0);
    const piezasUsadas=Number(row.querySelector('.insumo-piezas-usadas')?.value||0);
    return {
      nombre:row.querySelector('.insumo-nombre')?.value.trim()||'Insumo',
      materialId:row.closest('.insumo-entry')?.querySelector('.insumo-material')?.value||'',
      costoPaquete,piezasPaquete,piezasUsadas,
      subtotal:piezasPaquete>0?(costoPaquete/piezasPaquete)*piezasUsadas:0,
    };
  }).filter(x=>x.subtotal>0||x.nombre!=='Insumo');
}

/* Muestra solo el sub-formulario del modo de estambre elegido. */
function syncYarnMode() {
  const mode=document.getElementById('q-yarn-mode')?.value||'bolitas';
  ['bolitas','porcentaje','gramos','fijo'].forEach(m=>{
    const el=document.getElementById(`yarn-mode-${m}`);
    if(el)el.style.display=(m===mode)?'block':'none';
  });
  return mode;
}

/* Costo del estambre según el modo elegido.
   El modo "porcentaje" depende de la mano de obra, por eso la recibe. */
function calcYarn(manoObra) {
  const mode=document.getElementById('q-yarn-mode')?.value||'bolitas';
  if(mode==='bolitas'){
    const precio=Number(document.getElementById('q-bolita-precio')?.value||0);
    const cant=Number(document.getElementById('q-bolita-cant')?.value||0);
    return precio*cant;
  }
  if(mode==='porcentaje'){
    const pct=Number(document.getElementById('q-yarn-pct')?.value||0);
    return manoObra*(pct/100);
  }
  if(mode==='gramos'){
    const precio=Number(document.getElementById('q-ovillo-precio')?.value||0);
    const gramosOvillo=Number(document.getElementById('q-ovillo-gramos')?.value||0);
    const gramosUsados=Number(document.getElementById('q-gramos-usados')?.value||0);
    return gramosOvillo>0?(precio/gramosOvillo)*gramosUsados:0;
  }
  return Number(document.getElementById('q-yarn-fijo')?.value||0);
}

function calcQuote() {
  // 1. Mano de obra
  const horasTejido=Number(document.getElementById('q-horas-tejido')?.value||0);
  const horasAcabados=Number(document.getElementById('q-horas-acabados')?.value||0);
  const hourRate=Number(document.getElementById('q-hour-rate')?.value||state.settings.hourRate);
  const horasTotal=horasTejido+horasAcabados;
  const manoObra=horasTotal*hourRate;

  // 2, 3, 4
  const estambre=calcYarn(manoObra);
  const insumos=calcInsumos();
  const costosFijos=Number(document.getElementById('q-costos-fijos')?.value||0);

  // 5. Costo base y fórmulas financieras
  const costoBase=manoObra+estambre+insumos+costosFijos;
  const margenPct=Math.min(Number(document.getElementById('q-margen')?.value||0),99);
  const comisionPct=Math.min(Number(document.getElementById('q-comision')?.value||0),99);

  // Precio Sugerido = Costo Base / (1 - margen). Dividir (no sumar el %)
  // hace que el margen sea ganancia NETA real sobre el precio de venta.
  const sugerido=margenPct>0?costoBase/(1-(margenPct/100)):costoBase;
  const ganancia=sugerido-costoBase;
  // La comisión se absorbe igual: dividiendo, para que al descontarla
  // quede intacto el precio sugerido.
  const precioFinal=comisionPct>0?sugerido/(1-(comisionPct/100)):sugerido;
  const comisionMonto=precioFinal-sugerido;

  const realPrice=Number(document.getElementById('q-real-price')?.value||0);
  const gain=realPrice?realPrice-costoBase:0;

  // Resultados por bloque
  const setTxt=(id,val)=>{const el=document.getElementById(id);if(el)el.textContent=val;};
  setTxt('qr-mano-obra',formatMXN(manoObra));
  setTxt('qr-estambre',formatMXN(estambre));
  setTxt('qr-insumos',formatMXN(insumos));

  // Desglose final
  setTxt('quote-price',formatMXN(precioFinal));
  setTxt('ql-labor',formatMXN(manoObra));
  setTxt('ql-yarn',formatMXN(estambre));
  setTxt('ql-insumos',formatMXN(insumos));
  setTxt('ql-fijos',formatMXN(costosFijos));
  setTxt('ql-base',formatMXN(costoBase));
  setTxt('ql-margen-pct',margenPct);
  setTxt('ql-ganancia',formatMXN(ganancia));
  setTxt('ql-sugerido',formatMXN(sugerido));
  setTxt('ql-comision-pct',comisionPct);
  setTxt('ql-comision',formatMXN(comisionMonto));
  setTxt('ql-total',formatMXN(precioFinal));

  const comRow=document.getElementById('ql-comision-row');
  if(comRow)comRow.style.display=comisionPct>0?'flex':'none';

  const gainRow=document.getElementById('ql-gain-row');
  if(gainRow){
    gainRow.style.display=realPrice?'flex':'none';
    const gainEl=document.getElementById('ql-gain');
    if(gainEl){gainEl.textContent=formatMXN(gain);gainEl.className='price-gain'+(gain<0?' negative':'');}
  }

  return {
    horasTejido,horasAcabados,horasTotal,hourRate,manoObra,
    yarnMode:document.getElementById('q-yarn-mode')?.value||'bolitas',
    estambre,insumos,insumosDetalle:readInsumos(),costosFijos,
    costoBase,margenPct,ganancia,sugerido,
    comisionPct,comisionMonto,precioFinal,
    realPrice,gain,
    // Compatibilidad con cotizaciones guardadas antes de este cambio
    mat:estambre+insumos,labor:manoObra,base:costoBase,pct:margenPct,
  };
}

function renderQuotes() {
  const hr=document.getElementById('q-hour-rate');
  if(hr&&!hr.value)hr.value=state.settings.hourRate;
  const margen=document.getElementById('q-margen');
  if(margen&&!margen.value)margen.value=30;
  syncYarnMode();
  calcQuote();

  const grid=document.getElementById('quotes-grid');
  if(!grid)return;
  const q=state.ui.searchQuery.toLowerCase();
  const list=state.quotes.filter(x=>!q||x.titulo?.toLowerCase().includes(q)).sort((a,b)=>b.fecha-a.fecha);
  if(!list.length){grid.innerHTML=`<div class="catalog-empty"><span class="catalog-empty-icon">💲</span><h3>Sin cotizaciones guardadas</h3><p>Calcula y guarda una cotización arriba.</p></div>`;return;}
  grid.innerHTML=list.map(q=>{
    const base=q.costoBase??q.base??0;
    const final=q.precioFinal??q.sugerido??0;
    return `
    <div class="quote-card">
      <div style="display:flex;align-items:center;justify-content:space-between">
        <strong style="font-family:var(--font-display)">${escHtml(q.titulo||'Cotización sin nombre')}</strong>
        <span style="font-size:var(--fs-xs);color:var(--color-text-muted)">${timeAgo(q.fecha)}</span>
      </div>
      <div class="quote-breakdown">
        <div class="quote-line"><span>Mano de obra</span><span>${formatMXN(q.manoObra??q.labor??0)}</span></div>
        ${q.estambre!=null?`<div class="quote-line"><span>Estambre</span><span>${formatMXN(q.estambre)}</span></div>`:''}
        ${q.insumos!=null?`<div class="quote-line"><span>Otros insumos</span><span>${formatMXN(q.insumos)}</span></div>`:''}
        ${q.costosFijos?`<div class="quote-line"><span>Costos fijos</span><span>${formatMXN(q.costosFijos)}</span></div>`:''}
        <div class="quote-line total"><span>Costo base</span><span>${formatMXN(base)}</span></div>
        ${q.margenPct!=null?`<div class="quote-line"><span>Ganancia (${q.margenPct}%)</span><span>${formatMXN(q.ganancia||0)}</span></div>`:''}
        ${q.comisionPct?`<div class="quote-line"><span>Comisión (${q.comisionPct}%)</span><span>${formatMXN(q.comisionMonto||0)}</span></div>`:''}
        <div class="quote-line total"><span>Precio final</span><span>${formatMXN(final)}</span></div>
      </div>
      <button class="btn-danger" data-qid="${q.id}" style="font-size:var(--fs-xs);align-self:flex-end">🗑 Eliminar</button>
    </div>`;}).join('');
  grid.querySelectorAll('[data-qid]').forEach(b=>b.addEventListener('click',()=>{
    state.quotes=state.quotes.filter(x=>x.id!==b.dataset.qid);
    saveQuotes(); renderQuotes(); showToast('🗑 Cotización eliminada');
  }));
}
