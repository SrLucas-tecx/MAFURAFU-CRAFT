'use strict';

/* Diseño 3D · Sprint 5: resortes en un Web Worker */
const C3DF=(()=>{
  // Función autónoma: su código se copia tal cual al Worker
  function relajar({pos,arriba,ant,sig,res,largo,fuerza,empuje,pasos}){
    const n=ant.length;
    const suelo=()=>{let m=Infinity;for(let i=0;i<n;i++)m=Math.min(m,pos[3*i+1]);return m;};
    const piso=suelo();
    for(let paso=0;paso<pasos;paso++){
      // relleno: empuja cada punto según la cara de la superficie
      if(empuje)for(let i=0;i<n;i++){
        const a=3*ant[i],b=3*sig[i],k=3*i;
        const tx=pos[a]-pos[b],ty=pos[a+1]-pos[b+1],tz=pos[a+2]-pos[b+2];
        const ux=arriba[k],uy=arriba[k+1],uz=arriba[k+2];
        const x=ty*uz-tz*uy,y=tz*ux-tx*uz,z=tx*uy-ty*ux,m=empuje/(Math.hypot(x,y,z)||1);
        pos[k]+=x*m;pos[k+1]+=y*m;pos[k+2]+=z*m;
      }
      for(let s=0;s<largo.length;s++){
        const a=3*res[2*s],b=3*res[2*s+1];
        const x=pos[b]-pos[a],y=pos[b+1]-pos[a+1],z=pos[b+2]-pos[a+2],d=Math.hypot(x,y,z)||1e-6;
        const f=(d-largo[s])/d*fuerza[s];
        pos[a]+=x*f;pos[a+1]+=y*f;pos[a+2]+=z*f;
        pos[b]-=x*f;pos[b+1]-=y*f;pos[b+2]-=z*f;
      }
    }
    const baja=suelo()-piso;
    for(let i=1;i<pos.length;i+=3)pos[i]-=baja;
    // tensión: solo cuentan los resortes del tejido (los firmes)
    const tension=new Float32Array(n), usos=new Uint16Array(n);
    for(let s=0;s<largo.length;s++){
      const i=res[2*s],j=res[2*s+1];
      if(fuerza[s]<.34||i>=n||j>=n)continue;
      const e=Math.hypot(pos[3*j]-pos[3*i],pos[3*j+1]-pos[3*i+1],pos[3*j+2]-pos[3*i+2])/largo[s]-1;
      tension[i]+=e;tension[j]+=e;usos[i]++;usos[j]++;
    }
    for(let i=0;i<n;i++)tension[i]/=usos[i]||1;
    return{pos,tension};
  }

  function preparar({lista,hasta,cerrado},relleno){
    const n=lista.length, puntos=lista.map(q=>[q.x,q.y,q.z]), arriba=new Float32Array(n*3);
    const ant=new Int32Array(n), sig=new Int32Array(n), res=[], largo=[], fuerza=[];
    const unir=(a,b,l,f)=>{if(a!==b){res.push(a,b);largo.push(l);fuerza.push(f);}};
    const dist=(a,b)=>Math.hypot(...puntos[a].map((v,j)=>v-puntos[b][j]));
    lista.forEach((q,i)=>{
      arriba.set([q.dr*Math.cos(q.a),q.dy,q.dr*Math.sin(q.a)],3*i);
      sig[i]=q.lado; ant[q.lado]=i;
    });
    lista.forEach((q,i)=>{
      unir(i,q.lado,1,.35);
      // resortes suaves que evitan dobleces
      const dos=lista[q.lado].lado; unir(i,dos,dist(i,dos),.08);
      if(q.base!==null){
        unir(i,q.base,q.h,.35);
        const abajo=lista[q.base].base;
        if(abajo!==null)unir(i,abajo,q.h+lista[q.base].h,.08);
      }
    });
    // cierra las puntas con un punto central que no se dibuja
    const tapar=(ini,fin,dy)=>{
      if(fin-ini>9)return;
      const c=[0,1,2].map(j=>puntos.slice(ini,fin).reduce((s,p)=>s+p[j],0)/(fin-ini));
      c[1]+=dy; const polo=puntos.push(c)-1;
      for(let i=ini;i<fin;i++)unir(i,polo,dist(i,polo),.3);
    };
    tapar(0,hasta[0],-.3);
    if(cerrado)tapar(hasta[hasta.length-2],n,.3);
    return{pos:Float32Array.from(puntos.flat()),arriba,ant,sig,res:Int32Array.from(res),
      largo:Float32Array.from(largo),fuerza:Float32Array.from(fuerza),empuje:cerrado?.035*relleno:0,pasos:150};
  }

  const cache=new Map(), pendientes=new Map();
  let trabajador=null;
  function crear(){
    // un Worker desde Blob funciona también al abrir index.html con doble clic
    const codigo=`const relajar=${relajar.toString()};onmessage=e=>{const r=relajar(e.data.datos);postMessage({clave:e.data.clave,...r});};`;
    const w=new Worker(URL.createObjectURL(new Blob([codigo],{type:'text/javascript'})));
    w.onmessage=({data})=>{
      cache.set(data.clave,data);
      // límite para no acumular memoria
      if(cache.size>30)cache.delete(cache.keys().next().value);
      const listo=pendientes.get(data.clave); pendientes.delete(data.clave); listo?.();
    };
    w.onerror=e=>{console.error(e.message);pendientes.clear();showToast('No se pudo calcular el relleno','error');};
    return w;
  }

  // devuelve el modelo relajado si ya está calculado; si no, lo pide y avisa al terminar
  function aplicar(modelo,relleno,alListo){
    const lista=modelo.lista;
    if(!lista.length)return modelo;
    const clave=relleno+'|'+lista.map(q=>q.k?'':`${q.vuelta}:${q.h}`).join('')+'|'+lista.length
      +'|'+modelo.hasta.join(',')+'|'+modelo.cerrado;
    const r=cache.get(clave);
    if(!r){
      if(!pendientes.has(clave)){
        try{trabajador=trabajador||crear();}catch(e){console.error(e);return modelo;}
        trabajador.postMessage({clave,datos:preparar(modelo,relleno)});
      }
      pendientes.set(clave,alListo);
      return modelo;
    }
    const p=r.pos;
    let radio=1, alto=0, ini=0;
    const nueva=lista.map((q,i)=>({...q,x:p[3*i],y:p[3*i+1],z:p[3*i+2],tension:r.tension[i]}));
    // dirección de cada punto según sus vecinos de vuelta
    modelo.hasta.forEach(fin=>{
      for(let i=ini;i<fin;i++){
        const a=nueva[i===ini?fin-1:i-1], b=nueva[i===fin-1?ini:i+1];
        nueva[i].t=[a.x-b.x,a.y-b.y,a.z-b.z];
      }
      ini=fin;
    });
    nueva.forEach(q=>{radio=Math.max(radio,Math.hypot(q.x,q.z));alto=Math.max(alto,q.y);});
    return{...modelo,lista:nueva,radio,alto};
  }
  return{aplicar,relajar,preparar};
})();
if(typeof module!=='undefined')module.exports=C3DF;
