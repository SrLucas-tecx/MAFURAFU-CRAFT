'use strict';

/* Diseño 3D · Sprint 3: convierte las vueltas en posiciones de puntos (sin DOM) */
const C3DG=(()=>{
  const MAX=20000;
  // ancho y alto de un punto = 1. relleno (0 a 1) redondea las tapas
  function puntos(vueltas,relleno=.8){
    const lista=[], hasta=[];
    let r=0, y=0, iniPrevia=0, nPrevia=0;
    for(const v of vueltas){
      const n=v.puntos;
      if(!n||lista.length+n>MAX)break;
      const radio=n/(2*Math.PI), dr=radio-r;
      const h=v.alto||1, dy=Math.max(Math.sqrt(Math.max(0,h*h-dr*dr)),relleno*.6*h);
      const largo=Math.hypot(dr,dy)||1, ini=lista.length;
      for(let k=0;k<n;k++){
        const a=2*Math.PI*(k+.5)/n;
        lista.push({x:radio*Math.cos(a),y:y+dy/2,z:radio*Math.sin(a),a,
          dr:dr/largo,dy:dy/largo,vuelta:v.n,k,h,
          // grafo: punto base aproximado y vecino lateral
          base:nPrevia?iniPrevia+Math.floor(k*nPrevia/n):null,
          lado:ini+(k+1)%n});
      }
      hasta.push(lista.length);
      r=radio; y+=dy; iniPrevia=ini; nPrevia=n;
    }
    return{lista,hasta,alto:y,radio:Math.max(1,...vueltas.slice(0,hasta.length).map(v=>v.puntos/(2*Math.PI))),
      recortado:hasta.length<vueltas.length};
  }
  return{puntos};
})();
if(typeof module!=='undefined')module.exports=C3DG;
