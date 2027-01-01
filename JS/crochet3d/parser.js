'use strict';

/* Diseño 3D · Sprint 1: convierte texto en vueltas y valida el conteo (sin DOM) */
const C3D=(()=>{
  // usa = puntos que consume de la vuelta anterior; da = puntos que deja
  const PUNTOS={pb:{usa:1,da:1,h:1},aum:{usa:1,da:2,h:1},dism:{usa:2,da:1,h:1},
    mpa:{usa:1,da:1,h:1.5},pa:{usa:1,da:1,h:2},cad:{usa:0,da:1,h:1},pd:{usa:1,da:1,h:.5}};
  const ALIAS={
    es:{pb:'pb',aum:'aum',dism:'dism',dis:'dism',dim:'dism',mpa:'mpa',pa:'pa',cad:'cad',pd:'pd'},
    us:{sc:'pb',inc:'aum',dec:'dism',hdc:'mpa',dc:'pa',ch:'cad',slst:'pd'},
    uk:{dc:'pb',inc:'aum',dec:'dism',htr:'mpa',tr:'pa',ch:'cad',ss:'pd'},
  };
  const MAX=5000;

  // separa por comas o "+" sin partir lo que está entre paréntesis
  function partes(t){
    const out=[]; let nivel=0, actual='';
    for(const ch of t){
      if(ch==='('||ch==='[')nivel++;
      if(ch===')'||ch===']')nivel--;
      if((ch===','||ch==='+')&&!nivel){out.push(actual);actual='';}
      else actual+=ch;
    }
    if(nivel)throw new Error('Falta abrir o cerrar un paréntesis');
    return [...out,actual].map(s=>s.trim()).filter(Boolean);
  }

  function contar(texto,alias){
    let usa=0, da=0, alto=0;
    for(let p of partes(texto)){
      let veces=1;
      const rep=p.match(/^(.+?)\s*(?:(?:x|×|\*)\s*(\d+)|(\d+)\s*veces)$/);
      if(rep){p=rep[1].trim();veces=Number(rep[2]||rep[3]);}
      const grupo=p.match(/^(\d+)?\s*[([](.*)[)\]]$/);
      let r;
      if(grupo){ veces*=Number(grupo[1]||1); r=contar(grupo[2],alias); }
      else{
        const m=p.match(/^(\d+)?\s*([a-z]+)\s*(\d+)?$/);
        const tipo=m&&PUNTOS[alias[m[2]]];
        if(!tipo)throw new Error(`No reconozco "${p}"`);
        const n=Number(m[1]||m[3]||1);
        r={usa:tipo.usa*n,da:tipo.da*n,alto:tipo.h*tipo.da*n};
      }
      usa+=r.usa*veces; da+=r.da*veces; alto+=r.alto*veces;
    }
    if(da>MAX||usa>MAX)throw new Error(`Máximo ${MAX} puntos por vuelta`);
    return {usa,da,alto};
  }

  function analizar(texto,idioma='es'){
    const alias=ALIAS[idioma]||ALIAS.es;
    const vueltas=[], errores=[];
    let previo=0; // 0 = aún no hay vueltas; null = desconocido por un error
    String(texto||'').split('\n').forEach((cruda,i)=>{
      let l=cruda.trim().toLowerCase().replace(/\bsl\s*st\b/g,'slst');
      if(!l||/^(#|\/\/|start\b|inicio\b|fasten off|rematar|remata|fo$)/.test(l))return;
      const linea=i+1, siguiente=vueltas.length+1;
      let desde=siguiente, hasta=siguiente;
      const cab=l.match(/^(?:vueltas?|rounds?|rnds?|v|r)\s*(\d+)(?:\s*(?:-|–|a)\s*(?:v|r)?\s*(\d+))?\s*[:.)]\s*/);
      if(cab){
        desde=Number(cab[1]); hasta=Number(cab[2]||cab[1]); l=l.slice(cab[0].length);
      }
      // total escrito al final: → 18, -> 18, = 18, [18]
      let declarado=null;
      l=l.replace(/\s*(?:(?:→|->|=)\s*(\d+)|\[(\d+)\])\s*\.?$/,(_,a,b)=>{declarado=Number(a||b);return'';}).replace(/\.$/,'');

      const fallo=msg=>errores.push({linea,msg});
      if(desde!==siguiente)fallo(`Se esperaba la vuelta ${siguiente} y dice ${desde}`);
      const cuantas=Math.max(1,hasta-desde+1);
      if(vueltas.length+cuantas>500){fallo('Máximo 500 vueltas');return;}

      try{
        const anillo=l.match(/^(\d+)\s*([a-z]+)?\s*(?:en|in)?\s*(?:el\s+|un\s+)?(?:am|mr|anillo m[aá]gico|magic ring|ring)$/)
          ||l.match(/^(?:am|mr)\s*(\d+)$/);
        let r;
        if(anillo){
          if(anillo[2]&&!['pb','mpa','pa'].includes(alias[anillo[2]])&&!/^(am|mr)$/.test(anillo[2]))throw new Error('El anillo mágico solo admite punto bajo, medio alto o alto');
          if(vueltas.length)throw new Error('El anillo mágico solo va en la primera vuelta');
          const h=PUNTOS[alias[anillo[2]]]?.h||1;
          r={usa:0,da:Number(anillo[1]),alto:h*Number(anillo[1])};
        }else r=contar(l,alias);

        for(let k=0;k<cuantas;k++){
          const n=vueltas.length+1;
          let error=null;
          if(!anillo&&previo===0)error='La primera vuelta debe iniciar en anillo mágico, por ejemplo "6 pb en am"';
          else if(!anillo&&previo!==null&&r.usa!==previo)error=`Usa ${r.usa} puntos, pero la vuelta anterior tiene ${previo}`;
          else if(declarado!==null&&declarado!==r.da)error=`Escribiste ${declarado} puntos, pero salen ${r.da}`;
          vueltas.push({n,puntos:r.da,alto:r.da?r.alto/r.da:1,linea,error});
          if(error)fallo(`Vuelta ${n}: ${error}`);
          previo=r.da;
          if(error&&k===0&&cuantas>1)break;
        }
      }catch(e){fallo(e.message);previo=null;}
    });
    return {vueltas,errores,total:vueltas.reduce((s,v)=>s+v.puntos,0)};
  }
  return {analizar};
})();
if(typeof module!=='undefined')module.exports=C3D;
