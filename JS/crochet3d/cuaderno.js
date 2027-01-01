'use strict';

/* Diseño 3D · Sprint 2: guardar, exportar y estimar */
document.addEventListener('DOMContentLoaded',()=>{
  const $=id=>document.getElementById(id);
  const area=$('c3d-texto'), idioma=$('c3d-idioma'), nombre=$('c3d-nombre');
  if(!area)return;
  const MEDIDAS='mafurafu_c3d_medidas', ACTUAL='mafurafu_c3d_actual';
  const campos=['c3d-cm','c3d-seg','c3d-rend'];
  const medidas=load(MEDIDAS,[4,6,250]);
  campos.forEach((id,i)=>$(id).value=medidas[i]);
  const previo=load(ACTUAL,{id:null,nombre:''});
  let actual=previo.id, lista=[];
  nombre.value=previo.nombre;

  const titulo=()=>nombre.value.trim()||'Diseño sin nombre';
  const recordar=()=>save(ACTUAL,{id:actual,nombre:nombre.value});
  const analisis=()=>{
    const partes=C3DP.todas().map(p=>({nombre:p.nombre,texto:p.texto,...C3D.analizar(p.texto,idioma.value)}));
    return{partes,vueltas:partes.flatMap(p=>p.vueltas),errores:partes.flatMap(p=>p.errores),total:partes.reduce((s,p)=>s+p.total,0)};
  };
  const hayPatron=()=>C3DP.todas().some(p=>p.texto.trim());
  const diseno=()=>{const d=C3DP.datos();return{id:actual||uid('c3d'),nombre:titulo(),texto:d.piezas[0].texto,idioma:idioma.value,...d,fecha:Date.now()};};
  const fallo=e=>{console.error(e);showToast('No se pudo usar el almacenamiento de diseños','error');};

  function estimar(){
    const [cm,seg,rend]=campos.map(id=>Math.max(0,Number($(id).value)||0));
    const {total}=analisis();
    const metros=total*cm/100;
    return{total,metros,gramos:rend?metros/rend*100:0,horas:total*seg/3600};
  }
  function pintarEstimado(){
    const e=estimar();
    $('c3d-estimado').textContent=`${e.metros.toFixed(1)} m, ${e.gramos.toFixed(0)} g, ${Math.round(e.horas*60)} min de tejido`;
  }

  async function pintarLista(){
    try{lista=(await C3DB.todos()).sort((a,b)=>b.fecha-a.fecha);}catch(e){return fallo(e);}
    $('c3d-lista').innerHTML=lista.length?lista.map(d=>`<li${d.id===actual?' class="activo"':''}>
      <button type="button" class="c3d-abrir" data-abrir="${escHtml(d.id)}">${escHtml(d.nombre)}</button>
      <button type="button" class="btn-danger" data-borrar="${escHtml(d.id)}" aria-label="Eliminar ${escHtml(d.nombre)}">🗑</button></li>`).join('')
      :'<li>Aún no hay diseños guardados.</li>';
  }

  // ¿hay algo escrito que no esté guardado?
  const sinGuardar=()=>{
    const d=lista.find(x=>x.id===actual);
    return d?d.nombre!==titulo()||d.idioma!==idioma.value||C3DP.firma(d)!==C3DP.firma():hayPatron();
  };
  const descartar=async()=>!sinGuardar()||showConfirmDialog('Hay cambios sin guardar. ¿Descartarlos?');

  function cargar(d){
    actual=d?.id||null;
    nombre.value=d?.nombre||'';
    if(d)idioma.value=d.idioma;
    C3DP.cargar(d);
    recordar(); pintarLista();
  }

  $('c3d-guardar').addEventListener('click',async()=>{
    if(!hayPatron())return showToast('Escribe el patrón primero','error');
    const d=diseno();
    try{await C3DB.guardar(d);}catch(e){return fallo(e);}
    actual=d.id; nombre.value=d.nombre; recordar(); await pintarLista();
    showToast('Diseño guardado','success');
  });
  $('c3d-nuevo').addEventListener('click',async()=>{if(await descartar())cargar(null);});
  $('c3d-lista').addEventListener('click',async ev=>{
    const b=ev.target.closest('button'); if(!b)return;
    const d=lista.find(x=>x.id===(b.dataset.abrir||b.dataset.borrar)); if(!d)return;
    if(b.dataset.abrir){if(await descartar())cargar(d);return;}
    if(!await showConfirmDialog(`¿Eliminar "${d.nombre}"?`))return;
    try{await C3DB.borrar(d.id);}catch(e){return fallo(e);}
    if(actual===d.id){actual=null;recordar();}
    pintarLista();
  });

  function documento(){
    const {partes,errores}=analisis(), e=estimar();
    return[...partes.flatMap(p=>[p.nombre,p.texto.trim(),'Conteo por vuelta',...p.vueltas.map(v=>`Vuelta ${v.n}: ${v.puntos} puntos`),'']),
      `Total: ${e.total} puntos`,
      `Estambre estimado: ${e.metros.toFixed(1)} m (${e.gramos.toFixed(0)} g)`,
      `Tiempo estimado: ${Math.round(e.horas*60)} min`,
      ...(errores.length?['',`Aviso: hay ${errores.length} error(es) de conteo`]:[])].join('\n');
  }
  const hayTexto=()=>hayPatron()?true:(showToast('Escribe el patrón primero','error'),false);
  $('c3d-txt').addEventListener('click',()=>{if(hayTexto())exportPatternAsTXT(titulo(),documento());});
  $('c3d-pdf').addEventListener('click',()=>{
    // la fuente del PDF no tiene flechas
    if(hayTexto())exportPatternAsPDF(titulo(),escHtml(documento().replace(/→/g,'->')).replace(/\n/g,'<br>'));
  });
  $('c3d-json').addEventListener('click',()=>{
    if(!hayTexto())return;
    const d=diseno();
    downloadBackup({disenos3d:[d]},`MAFURAFU-${safeFileName(d.nombre)}`);
  });

  $('c3d-cotizar').addEventListener('click',()=>{
    const {vueltas,errores}=analisis();
    if(!vueltas.length||errores.length)return showToast('Corrige el patrón antes de cotizar','error');
    const e=estimar();
    navigateTo('cotizaciones');
    // pestaña nueva para no pisar la cotización abierta
    addTab(newQuoteTab(titulo(),{fields:{'q-horas-tejido':e.horas.toFixed(2),'q-yarn-mode':'gramos',
      'q-ovillo-gramos':'100','q-gramos-usados':e.gramos.toFixed(0)}}));
    showToast('Falta el precio del ovillo');
  });

  document.addEventListener('c3d:piezas',pintarEstimado);
  idioma.addEventListener('change',pintarEstimado);
  nombre.addEventListener('input',recordar);
  campos.forEach(id=>$(id).addEventListener('input',()=>{
    save(MEDIDAS,campos.map(c=>Number($(c).value)||0)); pintarEstimado();
  }));
  document.addEventListener('c3d:cambio',pintarLista);
  // editor.js llena el área en este mismo evento, antes que este archivo
  pintarEstimado(); pintarLista();
});
