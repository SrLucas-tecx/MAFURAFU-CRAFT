'use strict';

/* Diseño 3D · Sprint 3: convierte las vueltas en posiciones de puntos (sin DOM) */
const C3DG=(()=>{
  const MAX=20000;
  // ancho y alto de un punto = 1. relleno (0 a 1) redondea las tapas
  function puntos(vueltas,relleno=.8){
    const lista=[], hasta=[];
    let r=0, y=0, iniPrevia=0, nPrevia=0, giro=0;
    // se considera relleno (cerrado) si termina en la mitad o menos de su parte más ancha
    const cuentas=vueltas.map(v=>v.puntos);
    const cerrado=cuentas.length>2&&cuentas[cuentas.length-1]<=Math.max(...cuentas)/2;
    for(const v of vueltas){
      const n=v.puntos;
      if(!n||lista.length+n>MAX)break;
      const radio=n/(2*Math.PI), dr=radio-r;
      const h=v.alto||1;
      // 6 aumentos por vuelta deben quedar planos
      const propio=Math.abs(dr)>=.95*h?0:Math.sqrt(h*h-dr*dr);
      const dy=cerrado?Math.max(propio,relleno*.6*h):propio;
      const largo=Math.hypot(dr,dy)||1, ini=lista.length;
      for(let k=0;k<n;k++){
        const a=2*Math.PI*(k+.5)/n+giro;
        lista.push({x:radio*Math.cos(a),y:y+dy/2,z:radio*Math.sin(a),a,
          dr:dr/largo,dy:dy/largo,vuelta:v.n,k,h,paso:largo,
          // grafo: punto base aproximado y vecino lateral
          base:nPrevia?iniPrevia+Math.floor(k*nPrevia/n):null,
          lado:ini+(k+1)%n});
      }
      hasta.push(lista.length);
      giro+=.3*2*Math.PI/n;
      r=radio; y+=dy; iniPrevia=ini; nPrevia=n;
    }
    return{lista,hasta,cerrado,alto:y,radio:Math.max(1,...vueltas.slice(0,hasta.length).map(v=>v.puntos/(2*Math.PI))),
      recortado:hasta.length<vueltas.length};
  }
  return{puntos};
})();
if(typeof module!=='undefined')module.exports=C3DG;
