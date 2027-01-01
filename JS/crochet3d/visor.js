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

    let T, renderer, scene, camara, geo, mat, ojo, boton, negro, cafe, grupos=[], geoBaja, matFondo, matDet, acabado='', construirLuego=()=>{}, modelo, cargando=false, pendiente=false;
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
        g.fondo.malla.geometry.setDrawRange(0,v?g.fondo.fin[v-1]||0:0);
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
          // ligera variación de tono entre puntos
          if(!(calor&&q.tension!==undefined))c.multiplyScalar(.93+.14*((n*7919%101)/101));
          g.malla.setColorAt(n,c);
        });
        g.malla.instanceColor.needsUpdate=true;
        // el interior usa el mismo color, más oscuro
        const col=g.fondo.malla.geometry.attributes.color;
        for(let i=0;i<col.count;i++){
          g.malla.getColorAt(i<g.fondo.n?i:g.fondo.centros[i-g.fondo.n],c);
          col.setXYZ(i,c.r*.45,c.g*.45,c.b*.45);
        }
        col.needsUpdate=true;
      });
      pintarVista();
    }
    function construir(){
      if(!renderer)return;
      const alFinal=desliza.value===desliza.max;
      const {grosor:gr,relleno:re}=C3DP.ajustes();
      aplicarAcabado();
      const cuerpo=ACABADOS[acabado].grosor;
      grupos.forEach(g=>{scene.remove(g.grupo);g.malla?.dispose();g.fondo?.malla.geometry.dispose();});
      let libres=20000, recortado=false, maxR=1, maxY=1;
      grupos=C3DP.todas().map(p=>{
        let m3=C3DG.puntos(C3D.analizar(p.texto,idioma.value).vueltas,re);
        if($('c3d-resortes').checked)m3=C3DF.aplicar(m3,re,construirLuego);
        const n=Math.min(libres,m3.lista.length); libres-=n;
        recortado=recortado||m3.recortado||n<m3.lista.length;
        const grupo=new T.Group(), acc=[], dentro=[]; let malla=null, fondo=null;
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
            // cada punto se ajusta al espacio que le toca
            const b=q.t&&q.base!==null?m3.lista[q.base]:null;
            const ancho=q.t?Math.min(1.5,Math.max(.8,Math.hypot(...q.t)/2)):1;
            const largoV=b?Math.abs((q.x-b.x)*u.x+(q.y-b.y)*u.y+(q.z-b.z)*u.z):q.paso;
            const alto=Math.min(1.6*q.h,Math.max(.8*q.h,largoV));
            m.makeBasis(t,u,f).scale(new T.Vector3(ancho*cuerpo,alto*gr,gr*cuerpo)).setPosition(q.x,q.y,q.z);
            // en piezas abiertas va al centro para que el punto se vea por ambos lados
            const hundir=m3.cerrado?.15:0;
            dentro.push([q.x-f.x*hundir,q.y-f.y*hundir,q.z-f.z*hundir]);
            malla.setMatrixAt(idx,m);
            p.acc.filter(a=>a.v===q.vuelta&&a.k===q.k).forEach(a=>{
              const o=crearAcc(a.tipo); o.scale.setScalar(a.tam||1);
              t.copy(f); // normal hacia fuera
              o.position.set(q.x,q.y,q.z).addScaledVector(t,.42*gr);
              o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),t);
              o.userData.v=a.v; acc.push(o); grupo.add(o);
            });
          });
          grupo.add(malla);
          fondo=crearFondo(m3,dentro); grupo.add(fondo.malla);
        }
        scene.add(grupo);
        maxR=Math.max(maxR,Math.hypot(p.pos[0],p.pos[2])+m3.radio);
        maxY=Math.max(maxY,p.pos[1]+m3.alto);
        return{grupo,malla,fondo,modelo:m3,acc};
      });
      modelo={radio:maxR,alto:maxY};
      const act=activo(), total=act.modelo.hasta.length, n=act.modelo.lista.length;
      desliza.max=total;
      if(alFinal||n!==ultimoTotal)desliza.value=total;
      ultimoTotal=n;
      aviso.textContent=recortado?'Se muestran solo los primeros 20,000 puntos.':libres<20000?'':'Escribe un patrón para verlo en 3D.';
      colorear(); detalle(false); recortar();
    }

    // ojo de seguridad con brillo, o botón con aro y dos agujeros
    let partes=null;
    function crearAcc(tipo){
      partes=partes||{
        esfera:new T.SphereGeometry(1,14,10), disco:new T.CylinderGeometry(1,1,1,18), aro:new T.TorusGeometry(.62,.1,6,18),
        negro:new T.MeshPhongMaterial({color:0x0b0b0d,shininess:140,specular:0x666666}),
        brillo:new T.MeshBasicMaterial({color:0xffffff}),
        madera:new T.MeshPhongMaterial({color:0xb5793a,shininess:35}), hueco:new T.MeshLambertMaterial({color:0x3a2412}),
      };
      const grupo=new T.Group();
      // el eje Y apunta hacia fuera del tejido
      const pon=(g,m,x,y,z,sx,sy,sz)=>{const o=new T.Mesh(partes[g],partes[m]);o.position.set(x,y,z);o.scale.set(sx,sy,sz);grupo.add(o);return o;};
      if(tipo==='ojo'){
        pon('esfera','negro',0,0,0,.6,.45,.6);
        pon('esfera','brillo',-.18,.4,-.18,.11,.07,.11);
      }else{
        pon('disco','madera',0,0,0,.8,.3,.8);
        pon('aro','madera',0,.16,0,1,1,1).rotation.x=Math.PI/2;
        [-.2,.2].forEach(x=>pon('disco','hueco',x,.16,0,.11,.05,.11));
      }
      return grupo;
    }

    const nombreArchivo=()=>safeFileName($('c3d-nombre').value.trim()||'mafurafu-diseno');
    function bajar(blob,nombre){
      const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=nombre;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(()=>URL.revokeObjectURL(a.href),1000);
    }

    // foto del diseño completo, recortada y con el nombre, para mandar a un cliente
    function fotografiar(){
      if(!grupos.some(g=>g.malla))return showToast('No hay nada que fotografiar','error');
      const antes=desliza.value, ratio=renderer.getPixelRatio(), w=caja.clientWidth, h=caja.clientHeight;
      desliza.value=desliza.max; recortar();
      renderer.setPixelRatio(3); renderer.setSize(w,h,false); detalle(false); dibujar();
      const copia=document.createElement('canvas');
      copia.width=renderer.domElement.width; copia.height=renderer.domElement.height;
      const c=copia.getContext('2d'); c.drawImage(renderer.domElement,0,0);
      renderer.setPixelRatio(ratio); renderer.setSize(w,h,false); desliza.value=antes; recortar();
      // límites de lo dibujado
      const d=c.getImageData(0,0,copia.width,copia.height).data;
      let x0=copia.width,y0=copia.height,x1=0,y1=0;
      for(let y=0;y<copia.height;y+=2)for(let x=0;x<copia.width;x+=2)
        if(d[4*(y*copia.width+x)+3]){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
      if(x1<=x0||y1<=y0)return showToast('Centra la pieza antes de sacar la imagen','error');
      const ancho=x1-x0, alto=y1-y0, lado=Math.round(Math.max(ancho,alto)*1.25)+80;
      const foto=document.createElement('canvas'); foto.width=foto.height=lado;
      const f=foto.getContext('2d');
      f.fillStyle='#f6f1fb'; f.fillRect(0,0,lado,lado);
      f.drawImage(copia,x0,y0,ancho,alto,(lado-ancho)/2,(lado-alto)/2-lado*.03,ancho,alto);
      f.fillStyle='#2d2040'; f.textAlign='center'; f.font=`700 ${Math.round(lado*.04)}px Nunito, sans-serif`;
      f.fillText($('c3d-nombre').value.trim()||'Mi diseño',lado/2,lado*.93,lado*.9);
      f.font=`${Math.round(lado*.025)}px Inter, sans-serif`;
      f.fillText('MAFURAFU CRAFTS · vista aproximada',lado/2,lado*.97);
      foto.toBlob(b=>bajar(b,`${nombreArchivo()}.png`),'image/png');
    }

    // GLB escrito a mano: una malla por pieza con color por vértice
    function exportarGLB(){
      if(!grupos.some(g=>g.malla))return showToast('No hay nada que exportar en 3D','error');
      const total=grupos.reduce((s,g)=>s+(g.malla?.instanceMatrix.count||0),0);
      const punto=total>1500?geoBaja:geo;
      scene.updateMatrixWorld();
      const json={asset:{version:'2.0',generator:'MAFURAFU'},scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],accessors:[],bufferViews:[],
        materials:[{doubleSided:true,pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.9}}]};
      const trozos=[]; let bytes=0;
      const atributo=(lista,extremos)=>{
        const datos=Float32Array.from(lista);
        json.bufferViews.push({buffer:0,byteOffset:bytes,byteLength:datos.byteLength,target:34962});
        const a={bufferView:json.bufferViews.length-1,componentType:5126,count:datos.length/3,type:'VEC3'};
        if(extremos){
          a.min=[Infinity,Infinity,Infinity]; a.max=[-Infinity,-Infinity,-Infinity];
          datos.forEach((x,i)=>{a.min[i%3]=Math.min(a.min[i%3],x);a.max[i%3]=Math.max(a.max[i%3],x);});
        }
        trozos.push(datos); bytes+=datos.byteLength;
        return json.accessors.push(a)-1;
      };
      const v=new T.Vector3(), n=new T.Vector3(), giro=new T.Matrix3(), m=new T.Matrix4(), c=new T.Color();
      grupos.forEach((g,j)=>{
        if(!g.malla)return;
        const pos=[], nor=[], col=[];
        const agregar=(geom,matriz,color,porVertice)=>{
          const p=geom.attributes.position, q=geom.attributes.normal, k=porVertice&&geom.attributes.color;
          giro.getNormalMatrix(matriz);
          for(let i=0;i<p.count;i++){
            v.fromBufferAttribute(p,i).applyMatrix4(matriz); n.fromBufferAttribute(q,i).applyMatrix3(giro).normalize();
            pos.push(v.x,v.y,v.z); nor.push(n.x,n.y,n.z);
            col.push(color.r*(k?k.getX(i):1),color.g*(k?k.getY(i):1),color.b*(k?k.getZ(i):1));
          }
        };
        for(let i=0;i<g.malla.instanceMatrix.count;i++){
          g.malla.getMatrixAt(i,m); m.premultiply(g.grupo.matrixWorld); g.malla.getColorAt(i,c);
          agregar(punto,m,c,true);
        }
        const interior=g.fondo.malla.geometry.toNonIndexed();
        agregar(interior,g.grupo.matrixWorld,c.setRGB(1,1,1),true); interior.dispose();
        g.acc.forEach(o=>o.children.forEach(parte=>{
          const simple=parte.geometry.toNonIndexed();
          agregar(simple,parte.matrixWorld,parte.material.color,false); simple.dispose();
        }));
        const attributes={POSITION:atributo(pos,true),NORMAL:atributo(nor),COLOR_0:atributo(col)};
        const nombre=C3DP.todas()[j].nombre;
        json.meshes.push({name:nombre,primitives:[{attributes,material:0}]});
        json.scenes[0].nodes.push(json.nodes.push({name:nombre,mesh:json.meshes.length-1})-1);
      });
      json.buffers=[{byteLength:bytes}];
      let texto=new TextEncoder().encode(JSON.stringify(json));
      const relleno=(4-texto.length%4)%4, cabecera=new Uint32Array([0x46546C67,2,28+texto.length+relleno+bytes,texto.length+relleno,0x4E4F534A]);
      bajar(new Blob([cabecera,texto,' '.repeat(relleno),new Uint32Array([bytes,0x004E4942]),...trozos],{type:'model/gltf-binary'}),`${nombreArchivo()}.glb`);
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
        if(h!=='quitar')p.acc.push({v:q.vuelta,k:q.k,tipo:h,tam:Number($('c3d-tam').value)});
        else delete p.puntos[`${q.vuelta}:${q.k}`];
      }
      C3DP.cambio();
    }

    exportar=()=>{
      if(!grupos.some(g=>g.malla))return showToast('No hay nada que exportar en 3D','error');
      scene.updateMatrixWorld();
      const out=['# MAFURAFU - diseño 3D'], pos=(grupos.reduce((s,g)=>s+(g.malla?.instanceMatrix.count||0),0)>1500?geoBaja:geo).attributes.position, v=new T.Vector3(), m=new T.Matrix4(), c=new T.Color();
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

    const ACABADOS={
      algodon:{rugoso:.9,relieve:3,grosor:1},
      acrilico:{rugoso:.45,relieve:1.5,grosor:1},
      chenilla:{rugoso:1,relieve:6,grosor:1.18},
    };
    function textura(tipo){
      const n=128, lienzo=document.createElement('canvas'); lienzo.width=lienzo.height=n;
      const ctx=lienzo.getContext('2d'), img=ctx.createImageData(n,n);
      // ruido repetible, sin costuras
      const azar=(x,y)=>{const s=Math.sin(x*12.9898+y*78.233)*43758.5453;return s-Math.floor(s);};
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){
        let h;
        if(tipo==='chenilla')h=.6*azar(x>>2,y>>2)+.4*azar(x,y);
        else{
          const hebra=Math.abs(Math.sin(Math.PI*(2*x+5*y)/n));
          const fina=Math.sin(2*Math.PI*(6*x+17*y)/n)*.5+.5;
          h=.7*hebra+.2*fina+.1*azar(x,y);
        }
        const g=Math.round(175+80*h), i=4*(y*n+x);
        img.data.set([g,g,g,255],i);
      }
      ctx.putImageData(img,0,0);
      const t=new T.CanvasTexture(lienzo);
      t.wrapS=t.wrapT=T.RepeatWrapping; t.repeat.set(2,1); t.anisotropy=4;
      return t;
    }
    function aplicarAcabado(){
      const tipo=C3DP.ajustes().acabado;
      if(tipo===acabado)return;
      acabado=tipo;
      matDet.map?.dispose(); matDet.bumpMap?.dispose();
      matDet.map=textura(tipo); matDet.map.colorSpace=T.SRGBColorSpace;
      matDet.bumpMap=textura(tipo);
      matDet.roughness=ACABADOS[tipo].rugoso; matDet.bumpScale=ACABADOS[tipo].relieve;
      matDet.needsUpdate=true;
    }

    // cada punto son dos hebras curvas que forman una "V"
    function crearPunto(simple){
      const tramos=simple?2:5, lados=simple?3:5, datos=[], normales=[], uvs=[], sombras=[];
      [-1,1].forEach(s=>{
        const curva=new T.CatmullRomCurve3([[s*.04,-.62,0],[s*.2,-.2,.22],[s*.34,.22,.2],[s*.38,.62,-.05]].map(p=>new T.Vector3(...p)));
        const g=new T.TubeGeometry(curva,tramos,.3,lados,false), p=g.attributes.position, c=new T.Vector3(), q=new T.Vector3();
        // puntas más delgadas que el centro
        for(let i=0;i<=tramos;i++){
          curva.getPointAt(i/tramos,c);
          const f=.55+.5*Math.sin(Math.PI*i/tramos);
          for(let j=0;j<=lados;j++){
            const n=i*(lados+1)+j;
            q.fromBufferAttribute(p,n).sub(c).multiplyScalar(f).add(c); p.setXYZ(n,q.x,q.y,q.z);
          }
        }
        const plano=g.toNonIndexed();
        datos.push(...plano.attributes.position.array); normales.push(...plano.attributes.normal.array);
        uvs.push(...plano.attributes.uv.array);
        // sombra fija: más oscuro en las puntas y hacia dentro
        const xyz=plano.attributes.position;
        for(let i=0;i<xyz.count;i++){
          const luz=Math.min(1,Math.max(.5,.75+xyz.getZ(i)*.7))*(1-.3*Math.min(1,(xyz.getY(i)/.8)**2));
          sombras.push(luz,luz,luz);
        }
        g.dispose(); plano.dispose();
      });
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(datos,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(normales,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
      g.setAttribute('color',new T.Float32BufferAttribute(sombras,3));
      return g;
    }

    // superficie interior: tapa los huecos entre puntos
    function crearFondo(m3,dentro){
      const pos=dentro.flat(), idx=[], fin=[], centros=[];
      const tapa=(ini,final,inicio)=>{
        const c=[0,0,0], n=final-ini;
        for(let i=ini;i<final;i++)dentro[i].forEach((x,j)=>c[j]+=x/n);
        const centro=pos.length/3; pos.push(...c); centros.push(ini);
        // el sentido de los triángulos debe coincidir con el de las vueltas
        for(let i=0;i<n;i++){const p=ini+i,q=ini+(i+1)%n;idx.push(centro,inicio?q:p,inicio?p:q);}
      };
      let a0=0;
      for(let r=0;r<m3.hasta.length&&m3.hasta[r]<=dentro.length;r++){
        const a1=m3.hasta[r], na=a1-a0;
        if(!r)tapa(a0,a1,true);
        else{
          const b0=r>1?m3.hasta[r-2]:0, nb=a0-b0;
          for(let i=0,j=0;i<nb||j<na;){
            if(j>=na||(i<nb&&(i+1)/nb<=(j+1)/na)){idx.push(b0+i%nb,b0+(i+1)%nb,a0+j%na);i++;}
            else{idx.push(b0+i%nb,a0+(j+1)%na,a0+j%na);j++;}
          }
        }
        if(r&&r===m3.hasta.length-1&&na<=6)tapa(a0,a1);
        fin.push(idx.length); a0=a1;
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      g.setAttribute('color',new T.Float32BufferAttribute(new Float32Array(pos.length),3));
      g.setIndex(idx); g.computeVertexNormals();
      const malla=new T.Mesh(g,matFondo);
      malla.visible=!mat.wireframe;
      return{malla,fin,centros,n:dentro.length};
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
      scene.add(new T.HemisphereLight(0xffffff,0x443355,1.9));
      const borde=new T.DirectionalLight(0xddccff,.9); borde.position.set(-6,3,-6); scene.add(borde);
      const sol=new T.DirectionalLight(0xffffff,2.1); sol.position.set(4,8,6); scene.add(sol);
      geo=crearPunto();
      geoBaja=crearPunto(true);
      mat=new T.MeshLambertMaterial({vertexColors:true});
      matDet=new T.MeshStandardMaterial({vertexColors:true});
      matFondo=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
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
      const grande=grupos.reduce((s,g)=>s+(g.malla?.count||0),0)>1500;
      const ligero=$('c3d-calidad').value==='ligero';
      const simple=ligero||(bajo&&grande);
      grupos.forEach(g=>{if(g.malla){g.malla.geometry=simple?geoBaja:geo;g.malla.material=simple?mat:matDet;}});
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
    $('c3d-alambre').addEventListener('change',e=>{if(mat){mat.wireframe=matDet.wireframe=e.target.checked;grupos.forEach(g=>{if(g.fondo)g.fondo.malla.visible=!mat.wireframe;});pintarVista();}});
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
      $('c3d-acabado').value=C3DP.ajustes().acabado;
      if(espera)return; espera=true; setTimeout(()=>{espera=false;construir();},120);
    };
    construirLuego=alCambiar;
    $('c3d-acabado').addEventListener('change',e=>{C3DP.ajustes().acabado=e.target.value;C3DP.cambio();});
    $('c3d-calidad').value=load('mafurafu_c3d_calidad','detallado');
    $('c3d-calidad').addEventListener('change',e=>{save('mafurafu_c3d_calidad',e.target.value);if(renderer)detalle(false);});
    $('c3d-resortes').addEventListener('change',alCambiar);
    $('c3d-calor').addEventListener('change',e=>{
      if(e.target.checked&&!$('c3d-resortes').checked){$('c3d-resortes').checked=true;alCambiar();}
      $('c3d-leyenda').hidden=!e.target.checked; colorear();
    });
    document.addEventListener('c3d:piezas',alCambiar);
    idioma.addEventListener('change',alCambiar);
    $('c3d-obj').addEventListener('click',()=>exportar());
    $('c3d-glb').addEventListener('click',()=>{if(renderer)exportarGLB();});
    $('c3d-png').addEventListener('click',()=>{if(renderer)fotografiar();});
    alCambiar();
    new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){muestras();iniciar();}},{rootMargin:'600px'}).observe(caja);
  });

})();
