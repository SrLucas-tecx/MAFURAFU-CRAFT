'use strict';

/* Diseño 3D · Sprint 1: editor de texto y conteo en vivo */
(()=>{
  const KEY='mafurafu_c3d_borrador';
  const EJEMPLOS={
    es:'6 pb en am\n6 aum\n(1 pb, 1 aum) x6\n(2 pb, 1 aum) x6\nV5-8: 24 pb\n(2 pb, 1 dism) x6\n(1 pb, 1 dism) x6\n6 dism\nrematar',
    us:'6 sc in ring\ninc x6\n(sc, inc) x6\n(2 sc, inc) x6\nR5-8: 24 sc\n(2 sc, dec) x6\n(sc, dec) x6\ndec x6\nfasten off',
  };
  EJEMPLOS.uk=EJEMPLOS.us.replace(/\bsc\b/g,'dc');

  document.addEventListener('DOMContentLoaded',()=>{
    const $=id=>document.getElementById(id);
    const area=$('c3d-texto'), idioma=$('c3d-idioma');
    if(!area)return;
    const guardado=load(KEY,{texto:'',idioma:'es'});
    area.value=guardado.texto; idioma.value=guardado.idioma;

    function pintar(){
      const {vueltas,errores,total}=C3D.analizar(area.value,idioma.value);
      const estado=$('c3d-estado');
      estado.className='c3d-estado'+(errores.length?' mal':vueltas.length?' bien':'');
      estado.textContent=!vueltas.length&&!errores.length?'Escribe la primera vuelta o carga el ejemplo.'
        :`${vueltas.length} vueltas, ${total} puntos. ${errores.length?`Errores: ${errores.length}`:'Todo cuadra'}`;
      $('c3d-errores').innerHTML=errores.map(e=>`<li>Línea ${e.linea}: ${escHtml(e.msg)}</li>`).join('');
      $('c3d-vueltas').innerHTML=vueltas.map(v=>
        `<tr class="${v.error?'mal':''}"><td>${v.n}</td><td>${v.puntos}</td><td>${v.error?'Revisar':'Bien'}</td></tr>`).join('');
      save(KEY,{texto:area.value,idioma:idioma.value});
    }
    area.addEventListener('input',pintar);
    idioma.addEventListener('change',pintar);
    $('c3d-ejemplo').addEventListener('click',async()=>{
      if(area.value.trim()&&!await showConfirmDialog('¿Reemplazar lo escrito con el ejemplo?'))return;
      area.value=EJEMPLOS[idioma.value]; area.dispatchEvent(new Event('input'));
    });
    pintar();
  });
})();
