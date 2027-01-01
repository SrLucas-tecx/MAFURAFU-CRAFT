'use strict';

/* Diseño 3D · Sprint 4: piezas del diseño. El área de texto edita la pieza activa */
const C3DP=(()=>{
  const KEY='mafurafu_c3d_piezas';
  const hex=h=>/^#[0-9a-f]{6}$/i.test(h);
  const num=(v,d,a,b)=>Math.min(b,Math.max(a,Number.isFinite(Number(v))?Number(v):d));
  const colores=o=>Object.fromEntries(Object.entries(o||{}).filter(([,h])=>hex(h)));
  const limpiar=(p={},i=0)=>({
    nombre:String(p.nombre||`Pieza ${i+1}`).slice(0,30), texto:String(p.texto||''),
    base:hex(p.base)?p.base:'#9b6dff', colores:colores(p.colores), puntos:colores(p.puntos),
    acc:(Array.isArray(p.acc)?p.acc:[]).filter(a=>a&&['ojo','boton'].includes(a.tipo)).map(a=>({v:Number(a.v),k:Number(a.k),tipo:a.tipo,tam:num(a.tam,1,.6,2)})),
    pos:[0,1,2].map(j=>num(p.pos?.[j],0,-200,200)), rot:[0,1,2].map(j=>num(p.rot?.[j],0,-180,180)),
  });
  // admite diseños de sprints anteriores (una sola pieza con "vista")
  function normalizar(d){
    const lista=d?.piezas?.length?d.piezas:[{texto:d?.texto,...d?.vista}];
    const a=d?.ajustes||d?.vista||{};
    return{piezas:lista.slice(0,20).map(limpiar),ajustes:{grosor:num(a.grosor,1,.6,1.5),relleno:num(a.relleno,.8,0,1),acabado:['algodon','acrilico','chenilla'].includes(a.acabado)?a.acabado:'algodon'}};
  }
  let datos=normalizar(), i=0, sumar=()=>{};
  const avisar=()=>{save(KEY,{...datos,i});document.dispatchEvent(new Event('c3d:piezas'));};
  const area=()=>document.getElementById('c3d-texto');
  function mostrar(){area().value=datos.piezas[i].texto;area().dispatchEvent(new Event('input'));pintar();}
  function pintar(){
    const p=datos.piezas[i];
    document.getElementById('c3d-piezas').innerHTML=datos.piezas.map((x,j)=>
      `<button type="button" class="${j===i?'btn-primary':'btn-secondary'}" data-pieza="${j}">${escHtml(x.nombre)}</button>`).join('');
    document.getElementById('c3d-pieza-nombre').value=p.nombre;
    document.querySelectorAll('[data-mover]').forEach(el=>{const [c,j]=el.dataset.mover.split(':');el.value=p[c][j];});
  }

  document.addEventListener('DOMContentLoaded',()=>{
    const $=id=>document.getElementById(id);
    if(!area())return;
    const borrador=load(KEY,null);
    datos=normalizar(borrador||{texto:area().value,vista:load('mafurafu_c3d_vista',null)});
    i=num(borrador?.i,0,0,datos.piezas.length-1);
    area().addEventListener('input',()=>{datos.piezas[i].texto=area().value;avisar();});
    $('c3d-piezas').addEventListener('click',e=>{
      const b=e.target.closest('[data-pieza]'); if(b){i=Number(b.dataset.pieza);mostrar();}
    });
    const agregar=p=>{
      if(datos.piezas.length>=20)return showToast('Máximo 20 piezas','error');
      datos.piezas.push(limpiar(p,datos.piezas.length)); i=datos.piezas.length-1; mostrar();
    };
    // una pieza importada ocupa la actual si está vacía
    sumar=p=>{
      if(!datos.piezas[i].texto.trim()){datos.piezas[i]=limpiar({...datos.piezas[i],...p},i);mostrar();}
      else agregar({...p,pos:[datos.piezas.length*12,0,0]});
    };
    $('c3d-pieza-nueva').addEventListener('click',()=>agregar({pos:[i*8+8,0,0]}));
    $('c3d-pieza-copia').addEventListener('click',()=>{
      const p=structuredClone(datos.piezas[i]); p.nombre+=' copia'; p.pos[0]+=8; agregar(p);
    });
    $('c3d-pieza-borrar').addEventListener('click',async()=>{
      if(datos.piezas.length<2)return showToast('Debe quedar al menos una pieza','error');
      if(!await showConfirmDialog(`¿Eliminar "${datos.piezas[i].nombre}"?`))return;
      datos.piezas.splice(i,1); i=0; mostrar();
    });
    $('c3d-pieza-nombre').addEventListener('change',e=>{datos.piezas[i].nombre=e.target.value.trim()||`Pieza ${i+1}`;avisar();pintar();});
    document.querySelectorAll('[data-mover]').forEach(el=>el.addEventListener('input',()=>{
      const [c,j]=el.dataset.mover.split(':');
      datos.piezas[i][c][j]=num(el.value,0,c==='pos'?-200:-180,c==='pos'?200:180); avisar();
    }));
    mostrar();
  });

  return{
    datos:()=>structuredClone(datos), todas:()=>datos.piezas, ajustes:()=>datos.ajustes,
    agregar:p=>sumar(p), indice:()=>i, activa:()=>datos.piezas[i], cambio:avisar,
    firma:d=>JSON.stringify(d?normalizar(d):datos),
    cargar(d){datos=normalizar(d);i=0;mostrar();},
  };
})();
