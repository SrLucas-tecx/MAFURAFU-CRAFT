'use strict';

/* Diseño 3D · Sprint 5: resortes en un Web Worker */
const C3DF=(()=>{
  // Función autónoma: su código se copia tal cual al Worker
  function relajar({pos,res,largo,relleno,pasos}){
    const n=pos.length/3, suelo=()=>{let m=Infinity;for(let i=1;i<pos.length;i+=3)m=Math.min(m,pos[i]);return m;};
    const piso=suelo();
    for(let paso=0;paso<pasos;paso++){
      let cx=0,cy=0,cz=0;
      for(let i=0;i<n;i++){cx+=pos[3*i];cy+=pos[3*i+1];cz+=pos[3*i+2];}
      cx/=n;cy/=n;cz/=n;
      // relleno: empuja cada punto hacia fuera
      for(let i=0;i<n;i++){
        const x=pos[3*i]-cx,y=pos[3*i+1]-cy,z=pos[3*i+2]-cz,d=Math.hypot(x,y,z)||1,f=.025*relleno/d;
        pos[3*i]+=x*f;pos[3*i+1]+=y*f;pos[3*i+2]+=z*f;
      }
      for(let s=0;s<largo.length;s++){
        const a=3*res[2*s],b=3*res[2*s+1];
        const x=pos[b]-pos[a],y=pos[b+1]-pos[a+1],z=pos[b+2]-pos[a+2],d=Math.hypot(x,y,z)||1e-6;
        const f=(d-largo[s])/d*.35;
        pos[a]+=x*f;pos[a+1]+=y*f;pos[a+2]+=z*f;
        pos[b]-=x*f;pos[b+1]-=y*f;pos[b+2]-=z*f;
      }
    }
    const baja=suelo()-piso;
    for(let i=1;i<pos.length;i+=3)pos[i]-=baja;
    // tensión: estiramiento medio de los resortes de cada punto
    const tension=new Float32Array(n), usos=new Uint16Array(n);
    for(let s=0;s<largo.length;s++){
      const i=res[2*s],j=res[2*s+1];
      const e=Math.hypot(pos[3*j]-pos[3*i],pos[3*j+1]-pos[3*i+1],pos[3*j+2]-pos[3*i+2])/largo[s]-1;
      tension[i]+=e;tension[j]+=e;usos[i]++;usos[j]++;
    }
    for(let i=0;i<n;i++)tension[i]/=usos[i]||1;
    return{pos,tension};
  }

  function preparar(lista,relleno){
    const pos=new Float32Array(lista.length*3), res=[], largo=[];
    lista.forEach((q,i)=>{
      pos.set([q.x,q.y,q.z],3*i);
      if(q.lado<lista.length&&q.lado!==i){res.push(i,q.lado);largo.push(1);}
      if(q.base!==null){res.push(i,q.base);largo.push(q.h);}
    });
    return{pos,res:Int32Array.from(res),largo:Float32Array.from(largo),relleno,pasos:150};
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
      +'|'+modelo.hasta.join(',');
    const r=cache.get(clave);
    if(!r){
      if(!pendientes.has(clave)){
        try{trabajador=trabajador||crear();}catch(e){console.error(e);return modelo;}
        trabajador.postMessage({clave,datos:preparar(lista,relleno)});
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
