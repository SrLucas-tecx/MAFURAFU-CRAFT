'use strict';

/* Diseño 3D · Sprint 2: diseños guardados en IndexedDB */
const C3DB=(()=>{
  let abierta=null;
  const abrir=()=>abierta||(abierta=new Promise((ok,mal)=>{
    const r=indexedDB.open('mafurafu_c3d',1);
    r.onupgradeneeded=()=>r.result.createObjectStore('disenos',{keyPath:'id'});
    r.onsuccess=()=>ok(r.result);
    r.onerror=()=>{abierta=null;mal(r.error);};
  }));
  // ejecuta una operación y espera a que la transacción termine
  async function tx(modo,fn){
    const db=await abrir();
    return new Promise((ok,mal)=>{
      const t=db.transaction('disenos',modo);
      const r=fn(t.objectStore('disenos'));
      t.oncomplete=()=>ok(r&&r.result);
      t.onerror=t.onabort=()=>mal(t.error);
    });
  }
  return{
    todos:()=>tx('readonly',s=>s.getAll()),
    guardar:d=>tx('readwrite',s=>s.put(d)),
    borrar:id=>tx('readwrite',s=>s.delete(id)),
    async importar(lista,fusionar){
      const validos=lista.filter(d=>d&&typeof d.id==='string'&&typeof d.texto==='string');
      const ya=new Set(fusionar?(await this.todos()).map(d=>d.id):[]);
      await tx('readwrite',s=>{
        if(!fusionar)s.clear();
        validos.forEach(d=>{if(!ya.has(d.id))s.put(d);});
      });
      document.dispatchEvent(new Event('c3d:cambio'));
    },
  };
})();
