'use strict';

/* Diseño 3D · Sprint 3: visor con Three.js (se descarga solo al abrir la sección) */
const C3DVista=(()=>{
  const THREE_URL='https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
  const KEY='mafurafu_c3d_vista';
  const INICIAL={base:'#9b6dff',colores:{},grosor:1,relleno:.8};
  const hexOk=h=>/^#[0-9a-f]{6}$/i.test(h);
  function limpiar(v){
    const o={...INICIAL,colores:{}};
    if(!v)return o;
    if(hexOk(v.base))o.base=v.base;
    Object.entries(v.colores||{}).forEach(([n,h])=>{if(hexOk(h))o.colores[n]=h;});
    o.grosor=Math.min(1.5,Math.max(.6,Number(v.grosor)||1));
    o.relleno=Math.min(1,Math.max(0,Number(v.relleno??.8)));
    return o;
  }
  let vista=limpiar(null), redibujar=()=>{}, sincronizar=()=>{};

  document.addEventListener('DOMContentLoaded',()=>{
    const $=id=>document.getElementById(id);
    const caja=$('c3d-visor'); if(!caja)return;
    const area=$('c3d-texto'), idioma=$('c3d-idioma'), desliza=$('c3d-desliza');
    const grosor=$('c3d-grosor'), relleno=$('c3d-relleno'), aviso=$('c3d-aviso');
    vista=limpiar(load(KEY,null));

    let T, renderer, scene, camara, geo, mat, malla, modelo, cargando=false, pendiente=false;
    const cam={giro:.6,alto:1.25,zoom:1,px:0,py:0};
    let ultimoTotal=0;

    function pintarVista(){
      if(pendiente||!renderer)return;
      pendiente=true;
      requestAnimationFrame(()=>{pendiente=false;dibujar();});
    }
    function dibujar(){
      if(!renderer||!modelo||!caja.clientWidth)return;
      const dist=Math.max(modelo.radio*2,modelo.alto,4)*2.25*cam.zoom*Math.max(1,caja.clientHeight/caja.clientWidth);
      const s=Math.sin(cam.alto);
      camara.position.set(dist*s*Math.cos(cam.giro),dist*Math.cos(cam.alto),dist*s*Math.sin(cam.giro));
      const centro=new T.Vector3(0,modelo.alto/2,0);
      camara.position.add(centro); camara.lookAt(centro);
      camara.translateX(cam.px*dist); camara.translateY(cam.py*dist);
      renderer.render(scene,camara);
    }

    // muestra las vueltas hasta la que marca el deslizador
    function recortar(){
      const v=Number(desliza.value);
      if(malla)malla.count=v?modelo.hasta[v-1]:0;
      $('c3d-vuelta').textContent=v?`Vuelta ${v} de ${desliza.max}`:'Sin vueltas';
      pintarVista();
    }
    function colorear(){
      if(!malla)return;
      const c=new T.Color();
      modelo.lista.forEach((p,i)=>malla.setColorAt(i,c.set(vista.colores[p.vuelta]||vista.base)));
      malla.instanceColor.needsUpdate=true;
      pintarVista();
    }
    function construir(){
      if(!renderer)return;
      const alFinal=desliza.value===desliza.max;
      modelo=C3DG.puntos(C3D.analizar(area.value,idioma.value).vueltas,vista.relleno);
      if(malla){scene.remove(malla);malla.dispose();malla=null;}
      const n=modelo.lista.length;
      if(n){
        malla=new T.InstancedMesh(geo,mat,n);
        const m=new T.Matrix4(), t=new T.Vector3(), u=new T.Vector3(), f=new T.Vector3();
        modelo.lista.forEach((p,i)=>{
          const c=Math.cos(p.a), s=Math.sin(p.a);
          t.set(s,0,-c); u.set(p.dr*c,p.dy,p.dr*s); f.crossVectors(t,u);
          m.makeBasis(t,u,f).scale(new T.Vector3(1,vista.grosor,vista.grosor)).setPosition(p.x,p.y,p.z);
          malla.setMatrixAt(i,m);
        });
        // los puntos se ven aunque la caja inicial quede fuera de cámara
        malla.frustumCulled=false;
        scene.add(malla);
      }
      desliza.max=modelo.hasta.length;
      if(alFinal||n!==ultimoTotal)desliza.value=modelo.hasta.length;
      ultimoTotal=n;
      aviso.textContent=modelo.recortado?'Se muestran solo los primeros 20,000 puntos.':n?'':'Escribe un patrón para verlo en 3D.';
      colorear(); recortar();
    }

    // cada punto es una "V": dos bultos de 20 triángulos
    function crearPunto(){
      const datos=[];
      [-1,1].forEach(lado=>{
        const g=new T.IcosahedronGeometry(.5,0);
        g.scale(.7,1.4,.75); g.rotateZ(-lado*.5); g.translate(lado*.23,0,0);
        datos.push(...g.attributes.position.array); g.dispose();
      });
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(datos,3));
      g.computeVertexNormals();
      return g;
    }

    async function iniciar(){
      if(cargando||renderer)return;
      cargando=true; aviso.textContent='Cargando visor 3D…';
      try{
        T=await import(THREE_URL);
        renderer=new T.WebGLRenderer({antialias:true,alpha:true});
      }catch(e){
        console.error(e); cargando=false;
        aviso.textContent='No se pudo abrir el visor 3D. Revisa tu conexión y que el navegador tenga WebGL.';
        return;
      }
      renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
      caja.prepend(renderer.domElement);
      scene=new T.Scene();
      camara=new T.PerspectiveCamera(35,1,.1,5000);
      scene.add(new T.HemisphereLight(0xffffff,0x554466,2.2));
      const sol=new T.DirectionalLight(0xffffff,1.4); sol.position.set(4,8,6); scene.add(sol);
      geo=crearPunto();
      mat=new T.MeshLambertMaterial();
      controles(renderer.domElement);
      new ResizeObserver(()=>{
        const w=caja.clientWidth, h=caja.clientHeight; if(!w||!h)return;
        renderer.setSize(w,h,false); camara.aspect=w/h; camara.updateProjectionMatrix(); dibujar();
      }).observe(caja);
      construir();
    }

    // un dedo o clic gira; dos dedos o clic derecho mueven; rueda o pellizco acercan
    function controles(el){
      const dedos=new Map();
      const zoom=f=>{cam.zoom=Math.min(4,Math.max(.3,cam.zoom*f));pintarVista();};
      el.addEventListener('contextmenu',e=>e.preventDefault());
      el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);dedos.set(e.pointerId,e);});
      el.addEventListener('pointermove',e=>{
        const antes=dedos.get(e.pointerId); if(!antes)return;
        const dx=e.clientX-antes.clientX, dy=e.clientY-antes.clientY;
        const otro=[...dedos.values()].find(d=>d.pointerId!==e.pointerId);
        dedos.set(e.pointerId,e);
        if(otro){
          const d0=Math.hypot(antes.clientX-otro.clientX,antes.clientY-otro.clientY);
          const d1=Math.hypot(e.clientX-otro.clientX,e.clientY-otro.clientY);
          if(d1)zoom(d0/d1);
        }
        if(otro||e.buttons===2){cam.px-=dx/el.clientHeight*(otro?.35:.7);cam.py+=dy/el.clientHeight*(otro?.35:.7);}
        else{cam.giro+=dx*.01;cam.alto=Math.min(3.05,Math.max(.1,cam.alto-dy*.01));}
        pintarVista();
      });
      ['pointerup','pointercancel'].forEach(t=>el.addEventListener(t,e=>dedos.delete(e.pointerId)));
      el.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY>0?1.1:1/1.1);},{passive:false});
    }

    const recordar=()=>save(KEY,vista);
    sincronizar=()=>{grosor.value=vista.grosor;relleno.value=vista.relleno;recordar();};
    redibujar=construir;

    function muestras(){
      $('c3d-colores').innerHTML=allColors().filter(c=>hexOk(c.hex)).map(c=>
        `<button type="button" class="color-btn" style="background:${c.hex}" data-hex="${c.hex}" title="${escHtml(c.name)}" aria-label="${escHtml(c.name)}"></button>`).join('');
    }
    $('c3d-colores').addEventListener('click',e=>{
      const b=e.target.closest('[data-hex]'); if(!b)return;
      if($('c3d-pintar').value==='todo'){vista.base=b.dataset.hex;vista.colores={};}
      else if(Number(desliza.value))vista.colores[desliza.value]=b.dataset.hex;
      recordar(); colorear();
    });
    desliza.addEventListener('input',recortar);
    [grosor,relleno].forEach(el=>el.addEventListener('input',()=>{
      vista.grosor=Number(grosor.value); vista.relleno=Number(relleno.value); recordar(); construir();
    }));
    $('c3d-alambre').addEventListener('change',e=>{if(mat){mat.wireframe=e.target.checked;pintarVista();}});
    $('c3d-centrar').addEventListener('click',()=>{Object.assign(cam,{giro:.6,alto:1.25,zoom:1,px:0,py:0});pintarVista();});
    $('c3d-fps').addEventListener('click',()=>{
      if(!malla)return;
      let cuadros=0, inicio=null;
      const paso=t=>{
        if(inicio===null)inicio=t;
        cam.giro+=.02; dibujar(); cuadros++;
        if(t-inicio<3000&&caja.clientWidth)return requestAnimationFrame(paso);
        $('c3d-fps-res').textContent=`${Math.round((cuadros-1)*1000/(t-inicio))} FPS con ${malla?malla.count:0} puntos`;
      };
      $('c3d-fps-res').textContent='Midiendo…';
      requestAnimationFrame(paso);
    });

    let espera=false;
    const alEscribir=()=>{if(espera)return;espera=true;setTimeout(()=>{espera=false;construir();},150);};
    area.addEventListener('input',alEscribir);
    idioma.addEventListener('change',alEscribir);
    sincronizar();
    new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){muestras();iniciar();}},{rootMargin:'600px'}).observe(caja);
  });

  return{
    leer:()=>JSON.parse(JSON.stringify(vista)),
    poner(v){vista=limpiar(v);sincronizar();redibujar();},
    limpiar,
  };
})();
