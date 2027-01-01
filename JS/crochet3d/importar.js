'use strict';

/* Diseño 3D · Sprint 6: de un modelo STL u OBJ a vueltas de crochet */
const C3DI=(()=>{
  // Función autónoma: su código se copia tal cual al Worker
  function convertir({buffer,ext,eje,ancho,idioma}){
    const tri=[];
    const texto=()=>new TextDecoder().decode(buffer);
    if(ext==='obj'){
      const v=[];
      for(const l of texto().split('\n')){
        const p=l.trim().split(/\s+/);
        if(p[0]==='v')v.push([+p[1],+p[2],+p[3]]);
        else if(p[0]==='f'){
          const c=p.slice(1).map(s=>{const i=parseInt(s,10);return v[i<0?v.length+i:i-1];});
          for(let k=2;k<c.length;k++)tri.push([c[0],c[k-1],c[k]]);
        }
      }
    }else{
      const d=new DataView(buffer), n=buffer.byteLength>84?d.getUint32(80,true):0;
      if(n&&84+50*n===buffer.byteLength){
        for(let i=0;i<n;i++){
          const o=96+50*i;
          tri.push([0,1,2].map(j=>[0,4,8].map(k=>d.getFloat32(o+12*j+k,true))));
        }
      }else{
        const v=[...texto().matchAll(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g)].map(m=>[+m[1],+m[2],+m[3]]);
        for(let i=0;i+2<v.length;i+=3)tri.push([v[i],v[i+1],v[i+2]]);
      }
    }
    if(!tri.length||tri.some(t=>t.some(p=>!p||!p.every(Number.isFinite))))throw new Error('El archivo no tiene una malla válida');
    if(tri.length>200000)throw new Error('El modelo supera 200,000 triángulos; simplifícalo antes');

    // cortar en 200 capas y medir el contorno de cada una
    const z=eje, [a,b]=[0,1,2].filter(i=>i!==z);
    let min=Infinity,max=-Infinity;
    tri.forEach(t=>t.forEach(p=>{min=Math.min(min,p[z]);max=Math.max(max,p[z]);}));
    const N=200, paso=(max-min)/N, contorno=new Float64Array(N);
    if(!paso)throw new Error('El modelo es plano en ese eje; elige otro');
    for(const t of tri){
      const alturas=t.map(p=>p[z]);
      const desde=Math.max(0,Math.ceil((Math.min(...alturas)-min)/paso-.5));
      for(let i=desde;i<N;i++){
        const h=min+(i+.5)*paso;
        if(h>Math.max(...alturas))break;
        const cruces=[];
        for(let j=0;j<3;j++){
          const p=t[j],q=t[(j+1)%3];
          if((p[z]<h)!==(q[z]<h)){const f=(h-p[z])/(q[z]-p[z]);cruces.push([p[a]+(q[a]-p[a])*f,p[b]+(q[b]-p[b])*f]);}
        }
        if(cruces.length===2)contorno[i]+=Math.hypot(cruces[1][0]-cruces[0][0],cruces[1][1]-cruces[0][1]);
      }
    }
    const radios=[...contorno].map(c=>c/(2*Math.PI)), escala=ancho/(2*Math.PI)/Math.max(...radios);
    // perfil (radio, altura) en puntos, cerrado en ambos extremos
    const perfil=[[0,0],...radios.map((r,i)=>[r*escala,(i+.5)*paso*escala]),[0,(max-min)*escala]];
    const largos=perfil.slice(1).map((p,i)=>Math.hypot(p[0]-perfil[i][0],p[1]-perfil[i][1]));
    const total=largos.reduce((s,l)=>s+l,0);
    if(!(total>2))throw new Error('No se pudo medir el modelo');
    if(total>300)throw new Error('Saldrían más de 300 vueltas; reduce el ancho');

    // una vuelta por cada unidad recorrida sobre el perfil
    const cuentas=[6];
    let tramo=0, previo=0;
    for(let s=2;s<total-.5;s++){
      while(previo+largos[tramo]<s)previo+=largos[tramo++];
      const f=(s-previo)/largos[tramo], r=perfil[tramo][0]+(perfil[tramo+1][0]-perfil[tramo][0])*f;
      const ant=cuentas[cuentas.length-1];
      const n=Math.min(ant*2,Math.max(6,Math.ceil(ant/12)*6,Math.round(2*Math.PI*r/6)*6));
      cuentas.push(n);
    }

    const [pb,aum,dism]={es:['pb','aum','dism'],us:['sc','inc','dec'],uk:['dc','inc','dec']}[idioma];
    // reparte los d cambios lo más parejo posible
    const repartir=(rectos,d,op)=>{
      const k=Math.floor(rectos/d), extra=rectos%d;
      const grupo=(g,veces)=>veces?(g?`(${g} ${pb}, 1 ${op}) x${veces}`:`${veces} ${op}`):'';
      return [grupo(k,d-extra),grupo(k+1,extra)].filter(Boolean).join(', ');
    };
    const lineas=cuentas.map((n,i)=>{
      if(!i)return `6 ${pb} en am`;
      const ant=cuentas[i-1];
      if(n===ant)return `${n} ${pb}`;
      return n>ant?repartir(ant-(n-ant),n-ant,aum):repartir(ant-2*(ant-n),ant-n,dism);
    });
    return lineas.join('\n');
  }
  return{convertir};
})();
if(typeof module!=='undefined')module.exports=C3DI;
else document.addEventListener('DOMContentLoaded',()=>{
  const $=id=>document.getElementById(id);
  const entrada=$('c3d-archivo'); if(!entrada)return;
  let ocupado=false;
  entrada.addEventListener('change',async()=>{
    const archivo=entrada.files[0]; entrada.value='';
    if(!archivo||ocupado)return;
    const ext=archivo.name.split('.').pop().toLowerCase();
    if(!['stl','obj'].includes(ext))return showToast('Elige un archivo STL u OBJ','error');
    if(archivo.size>10*1024*1024)return showToast('El archivo supera 10 MB','error');
    const eleccion=$('c3d-eje').value;
    const eje=eleccion==='auto'?(ext==='stl'?2:1):Number(eleccion);
    const ancho=Math.min(120,Math.max(12,Number($('c3d-ancho').value)||36));
    ocupado=true; $('c3d-import-estado').textContent='Convirtiendo…';
    const terminar=msg=>{ocupado=false;$('c3d-import-estado').textContent=msg;w.terminate();URL.revokeObjectURL(url);};
    const url=URL.createObjectURL(new Blob([`const convertir=function ${C3DI.convertir.toString().replace(/^function\s+convertir/,'')};
      onmessage=e=>{try{postMessage({texto:convertir(e.data)});}catch(x){postMessage({error:x.message});}};`],{type:'text/javascript'}));
    const w=new Worker(url);
    w.onerror=()=>terminar('No se pudo convertir el modelo');
    w.onmessage=({data})=>{
      if(data.error)return terminar(data.error);
      terminar('Listo. Revisa las vueltas y corrige lo que haga falta.');
      C3DP.agregar({nombre:archivo.name.replace(/\.[^.]+$/,''),texto:data.texto});
    };
    const buffer=await archivo.arrayBuffer();
    w.postMessage({buffer,ext,eje,ancho,idioma:$('c3d-idioma').value},[buffer]);
  });
});
