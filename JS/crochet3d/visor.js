'use strict';

/* Diseño 3D · Sprint 3: visor con Three.js (se descarga solo al abrir la sección) */
(()=>{
  const THREE_URL='https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';
  let exportar=()=>{};

  document.addEventListener('DOMContentLoaded',()=>{
    const $=id=>document.getElementById(id);
    const caja=$('c3d-visor'); if(!caja)return;
    const area=$('c3d-texto'), idioma=$('c3d-idioma'), desliza=$('c3d-desliza');
    const grosor=$('c3d-grosor'), relleno=$('c3d-relleno'), aviso=$('c3d-aviso');

    let T, renderer, scene, camara, geo, mat, ojo, boton, negro, cafe, grupos=[], geoBaja, construirLuego=()=>{}, modelo, cargando=false, pendiente=false;
    const cam={giro:.6,alto:1.25,zoom:1,px:0,py:0};
    let ultimoTotal=0;
    const activo=()=>grupos[C3DP.indice()];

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

    // el deslizador recorta solo la pieza activa
    function recortar(){
      const v=Number(desliza.value), g=activo();
      if(g?.malla){
        g.malla.count=v?g.modelo.hasta[v-1]:0;
        g.acc.forEach(a=>a.visible=a.userData.v<=v);
      }
      $('c3d-vuelta').textContent=v?`Vuelta ${v} de ${desliza.max}`:'Sin vueltas';
      pintarVista();
    }
    function colorear(){
      const c=new T.Color();
      C3DP.todas().forEach((p,j)=>{
        const g=grupos[j]; if(!g?.malla)return;
        const calor=$('c3d-calor').checked;
        g.modelo.lista.slice(0,g.malla.instanceMatrix.count).forEach((q,n)=>{
          // azul flojo, verde óptimo, rojo apretado (estiramiento de -10% a +10%)
          if(calor&&q.tension!==undefined)c.setHSL(.33-Math.max(-1,Math.min(1,q.tension/.1))*.33,.85,.5);
          else c.set(p.puntos[`${q.vuelta}:${q.k}`]||p.colores[q.vuelta]||p.base);
          g.malla.setColorAt(n,c);
        });
        g.malla.instanceColor.needsUpdate=true;
      });
      pintarVista();
    }
    function construir(){
      if(!renderer)return;
      const alFinal=desliza.value===desliza.max;
      const {grosor:gr,relleno:re}=C3DP.ajustes();
      grupos.forEach(g=>{scene.remove(g.grupo);g.malla?.dispose();});
      let libres=20000, recortado=false, maxR=1, maxY=1;
      grupos=C3DP.todas().map(p=>{
        let m3=C3DG.puntos(C3D.analizar(p.texto,idioma.value).vueltas,re);
        if($('c3d-resortes').checked)m3=C3DF.aplicar(m3,re,construirLuego);
        const n=Math.min(libres,m3.lista.length); libres-=n;
        recortado=recortado||m3.recortado||n<m3.lista.length;
        const grupo=new T.Group(), acc=[]; let malla=null;
        grupo.position.fromArray(p.pos);
        grupo.rotation.set(...p.rot.map(a=>a*Math.PI/180));
        const m=new T.Matrix4(), t=new T.Vector3(), u=new T.Vector3(), f=new T.Vector3();
        if(n){
          malla=new T.InstancedMesh(geo,mat,n); malla.frustumCulled=false;
          m3.lista.slice(0,n).forEach((q,idx)=>{
            const c=Math.cos(q.a), s=Math.sin(q.a);
            u.set(q.dr*c,q.dy,q.dr*s);
            if(q.t&&Math.hypot(...q.t)>1e-6){t.fromArray(q.t).normalize();u.addScaledVector(t,-u.dot(t)).normalize();}
            else t.set(s,0,-c);
            f.crossVectors(t,u).normalize();
            m.makeBasis(t,u,f).scale(new T.Vector3(1,q.h*gr,gr)).setPosition(q.x,q.y,q.z);
            malla.setMatrixAt(idx,m);
            p.acc.filter(a=>a.v===q.vuelta&&a.k===q.k).forEach(a=>{
              const o=new T.Mesh(a.tipo==='ojo'?ojo:boton,a.tipo==='ojo'?negro:cafe);
              t.copy(f); // normal hacia fuera
              o.position.set(q.x,q.y,q.z).addScaledVector(t,.6*gr);
              o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),t);
              o.userData.v=a.v; acc.push(o); grupo.add(o);
            });
          });
          grupo.add(malla);
        }
        scene.add(grupo);
        maxR=Math.max(maxR,Math.hypot(p.pos[0],p.pos[2])+m3.radio);
        maxY=Math.max(maxY,p.pos[1]+m3.alto);
        return{grupo,malla,modelo:m3,acc};
      });
      modelo={radio:maxR,alto:maxY};
      const act=activo(), total=act.modelo.hasta.length, n=act.modelo.lista.length;
      desliza.max=total;
      if(alFinal||n!==ultimoTotal)desliza.value=total;
      ultimoTotal=n;
      aviso.textContent=recortado?'Se muestran solo los primeros 20,000 puntos.':libres<20000?'':'Escribe un patrón para verlo en 3D.';
      colorear(); recortar();
    }

    // toque sin arrastrar: usa la herramienta elegida sobre la pieza activa
    function tocar(e){
      const h=$('c3d-herramienta').value, g=activo();
      if(h==='camara'||!g?.malla)return;
      const r=renderer.domElement.getBoundingClientRect(), rayo=new T.Raycaster();
      rayo.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),camara);
      scene.updateMatrixWorld();
      const hit=rayo.intersectObject(g.malla)[0]; if(!hit)return;
      const q=g.modelo.lista[hit.instanceId], p=C3DP.activa();
      if(h==='pintar')p.puntos[`${q.vuelta}:${q.k}`]=color;
      else{
        p.acc=p.acc.filter(a=>a.v!==q.vuelta||a.k!==q.k);
        if(h!=='quitar')p.acc.push({v:q.vuelta,k:q.k,tipo:h});
        else delete p.puntos[`${q.vuelta}:${q.k}`];
      }
      C3DP.cambio();
    }

    exportar=()=>{
      if(!grupos.some(g=>g.malla))return showToast('No hay nada que exportar en 3D','error');
      scene.updateMatrixWorld();
      const out=['# MAFURAFU - diseño 3D'], pos=geo.attributes.position, v=new T.Vector3(), m=new T.Matrix4(), c=new T.Color();
      let n=0;
      grupos.forEach((g,j)=>{
        if(!g.malla)return;
        out.push(`o pieza_${j+1}`);
        g.modelo.lista.slice(0,g.malla.instanceMatrix.count).forEach((_,i)=>{
          g.malla.getMatrixAt(i,m); m.premultiply(g.grupo.matrixWorld);
          g.malla.getColorAt(i,c); c.convertLinearToSRGB();
          for(let k=0;k<pos.count;k++){
            v.fromBufferAttribute(pos,k).applyMatrix4(m);
            out.push(`v ${[v.x,v.y,v.z,c.r,c.g,c.b].map(x=>x.toFixed(3)).join(' ')}`);
          }
          for(let k=0;k<pos.count;k+=3,n+=3)out.push(`f ${n+1} ${n+2} ${n+3}`);
        });
      });
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([out.join('\n')],{type:'text/plain'}));
      a.download='mafurafu-diseno.obj'; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    };

    // cada punto es una "V": dos bultos de 20 triángulos
    function crearPunto(simple){
      const datos=[];
      [-1,1].forEach(lado=>{
        const g=new T[simple?'TetrahedronGeometry':'IcosahedronGeometry'](simple?.65:.5,0);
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
      geoBaja=crearPunto(true);
      mat=new T.MeshLambertMaterial();
      ojo=new T.SphereGeometry(.55,10,8); negro=new T.MeshPhongMaterial({color:0x111111,shininess:90});
      boton=new T.CylinderGeometry(.7,.7,.35,12); cafe=new T.MeshLambertMaterial({color:0xb5793a});
      controles(renderer.domElement);
      new ResizeObserver(()=>{
        const w=caja.clientWidth, h=caja.clientHeight; if(!w||!h)return;
        renderer.setSize(w,h,false); camara.aspect=w/h; camara.updateProjectionMatrix(); dibujar();
      }).observe(caja);
      construir();
    }

    // un dedo o clic gira; dos dedos o clic derecho mueven; rueda o pellizco acercan
    function detalle(bajo){
      const grande=grupos.reduce((s,g)=>s+(g.malla?.count||0),0)>3000;
      grupos.forEach(g=>{if(g.malla)g.malla.geometry=bajo&&grande?geoBaja:geo;});
      pintarVista();
    }

    function controles(el){
      const dedos=new Map(); let recorrido=0;
      const zoom=f=>{cam.zoom=Math.min(4,Math.max(.3,cam.zoom*f));pintarVista();};
      el.addEventListener('contextmenu',e=>e.preventDefault());
      el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);if(!dedos.size)recorrido=0;else recorrido=99;dedos.set(e.pointerId,e);});
      el.addEventListener('pointermove',e=>{
        const antes=dedos.get(e.pointerId); if(!antes)return;
        const dx=e.clientX-antes.clientX, dy=e.clientY-antes.clientY;
        const otro=[...dedos.values()].find(d=>d.pointerId!==e.pointerId);
        dedos.set(e.pointerId,e);
        recorrido+=Math.abs(dx)+Math.abs(dy);
        if(recorrido>=6)detalle(true);
        if(otro){
          const d0=Math.hypot(antes.clientX-otro.clientX,antes.clientY-otro.clientY);
          const d1=Math.hypot(e.clientX-otro.clientX,e.clientY-otro.clientY);
          if(d1)zoom(d0/d1);
        }
        if(otro||e.buttons===2){cam.px-=dx/el.clientHeight*(otro?.35:.7);cam.py+=dy/el.clientHeight*(otro?.35:.7);}
        else{cam.giro+=dx*.01;cam.alto=Math.min(3.05,Math.max(.1,cam.alto-dy*.01));}
        pintarVista();
      });
      ['pointerup','pointercancel'].forEach(t=>el.addEventListener(t,e=>{dedos.delete(e.pointerId);if(!dedos.size)detalle(false);}));
      el.addEventListener('pointerup',e=>{if(!dedos.size&&recorrido<6&&e.button===0)tocar(e);});
      el.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY>0?1.1:1/1.1);},{passive:false});
    }

    let color='#ff8fab';
    function muestras(){
      $('c3d-colores').innerHTML=allColors().filter(c=>/^#[0-9a-f]{6}$/i.test(c.hex)).map(c=>
        `<button type="button" class="color-btn" style="background:${c.hex}" data-hex="${c.hex}" title="${escHtml(c.name)}" aria-label="${escHtml(c.name)}"></button>`).join('');
    }
    $('c3d-colores').addEventListener('click',e=>{
      const b=e.target.closest('[data-hex]'); if(!b)return;
      color=b.dataset.hex;
      $('c3d-colores').querySelectorAll('button').forEach(x=>x.classList.toggle('active',x===b));
      const p=C3DP.activa(), que=$('c3d-pintar').value;
      if($('c3d-herramienta').value==='pintar')return;
      if(que==='todo'){p.base=color;p.colores={};p.puntos={};}
      else if(Number(desliza.value)){
        p.colores[desliza.value]=color;
        Object.keys(p.puntos).forEach(k=>{if(k.startsWith(desliza.value+':'))delete p.puntos[k];});
      }
      C3DP.cambio();
    });
    desliza.addEventListener('input',recortar);
    [grosor,relleno].forEach(el=>el.addEventListener('input',()=>{
      Object.assign(C3DP.ajustes(),{grosor:Number(grosor.value),relleno:Number(relleno.value)}); C3DP.cambio();
    }));
    $('c3d-alambre').addEventListener('change',e=>{if(mat){mat.wireframe=e.target.checked;pintarVista();}});
    $('c3d-centrar').addEventListener('click',()=>{Object.assign(cam,{giro:.6,alto:1.25,zoom:1,px:0,py:0});pintarVista();});
    $('c3d-fps').addEventListener('click',()=>{
      if(!activo()?.malla)return;
      let cuadros=0, inicio=null;
      const paso=t=>{
        if(inicio===null)inicio=t;
        cam.giro+=.02; dibujar(); cuadros++;
        if(t-inicio<3000&&caja.clientWidth)return requestAnimationFrame(paso);
        $('c3d-fps-res').textContent=`${Math.round((cuadros-1)*1000/(t-inicio))} FPS con ${grupos.reduce((s,g)=>s+(g.malla?g.malla.count:0),0)} puntos`;
      };
      $('c3d-fps-res').textContent='Midiendo…';
      requestAnimationFrame(paso);
    });

    let espera=false;
    const alCambiar=()=>{
      grosor.value=C3DP.ajustes().grosor; relleno.value=C3DP.ajustes().relleno;
      if(espera)return; espera=true; setTimeout(()=>{espera=false;construir();},120);
    };
    construirLuego=alCambiar;
    $('c3d-resortes').addEventListener('change',alCambiar);
    $('c3d-calor').addEventListener('change',e=>{
      if(e.target.checked&&!$('c3d-resortes').checked){$('c3d-resortes').checked=true;alCambiar();}
      $('c3d-leyenda').hidden=!e.target.checked; colorear();
    });
    document.addEventListener('c3d:piezas',alCambiar);
    idioma.addEventListener('change',alCambiar);
    $('c3d-obj').addEventListener('click',()=>exportar());
    alCambiar();
    new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){muestras();iniciar();}},{rootMargin:'600px'}).observe(caja);
  });

})();
