'use strict';

/* Diseño 3D · Sprint 4: editor por bloques, sincronizado con el texto */
document.addEventListener('DOMContentLoaded',()=>{
  const $=id=>document.getElementById(id);
  const area=$('c3d-texto'); if(!area)return;
  // una línea por vuelta: abre los rangos y quita los números escritos
  const lineas=()=>area.value.split('\n').flatMap(l=>{
    const m=l.trim().match(/^(?:vueltas?|rounds?|rnds?|v|r)\s*(\d+)(?:\s*(?:-|–|a)\s*(?:v|r)?\s*(\d+))?\s*[:.)]\s*(.*)$/i);
    const t=m?m[3]:l.trim();
    if(!t||/^(#|\/\/|start\b|inicio\b|fasten off|rematar|remata|fo$)/i.test(t))return[];
    return Array(m&&m[2]?Math.min(500,Math.max(1,m[2]-m[1]+1)):1).fill(t);
  });
  const poner=l=>{area.value=l.join('\n');area.dispatchEvent(new Event('input'));};
  function pintar(){
    $('c3d-bloques').innerHTML=lineas().map((t,n)=>`<li><b>${n+1}</b>
      <input class="form-input" data-n="${n}" value="${escHtml(t)}" aria-label="Vuelta ${n+1}"/>
      <button type="button" class="btn-secondary" data-copiar="${n}" aria-label="Repetir vuelta">⧉</button>
      <button type="button" class="btn-danger" data-quitar="${n}" aria-label="Quitar vuelta">🗑</button></li>`).join('');
  }
  $('c3d-bloques').addEventListener('change',e=>{
    if(e.target.dataset.n===undefined)return;
    const l=lineas(); l[e.target.dataset.n]=e.target.value; poner(l);
  });
  $('c3d-bloques').addEventListener('click',e=>{
    const b=e.target.closest('button'); if(!b)return;
    const l=lineas();
    if(b.dataset.copiar!==undefined)l.splice(Number(b.dataset.copiar),0,l[b.dataset.copiar]);
    else l.splice(Number(b.dataset.quitar),1);
    poner(l);
  });
  document.querySelectorAll('[data-bloque]').forEach(b=>b.addEventListener('click',()=>{
    const idioma=$('c3d-idioma').value, l=lineas();
    const [pb,aum,dism]={es:['pb','aum','dism'],us:['sc','inc','dec'],uk:['dc','inc','dec']}[idioma];
    const prev=C3D.analizar(area.value,idioma).vueltas.at(-1)?.puntos||0;
    const tipo=b.dataset.bloque;
    if(!prev){poner([...l,`6 ${pb} en am`]);return;}
    if(tipo==='recta'){poner([...l,`${prev} ${pb}`]);return;}
    const k=prev/6-(tipo==='aum'?1:2);
    if(!Number.isInteger(k)||k<0)return showToast('Este bloque necesita un múltiplo de 6 suficiente; escríbelo a mano','error');
    const op=tipo==='aum'?aum:dism;
    poner([...l,k?`(${k} ${pb}, 1 ${op}) x6`:`6 ${op}`]);
  }));
  area.addEventListener('input',pintar);
  pintar();
});
