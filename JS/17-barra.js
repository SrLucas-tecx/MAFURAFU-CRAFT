'use strict';

/* Barra superior: cierra los menús desplegables */
document.addEventListener('click',e=>{
  document.querySelectorAll('.nav-group[open]').forEach(g=>{
    if(!g.contains(e.target)||e.target.closest('.nav-item')) g.open=false;
  });
},true);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape') document.querySelectorAll('.nav-group[open]').forEach(g=>g.open=false);
});
