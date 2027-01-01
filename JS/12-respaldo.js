'use strict';

/* ═══════════════════════════════════════════════════════════
   MÓDULO: EXPORTAR / IMPORTAR
═══════════════════════════════════════════════════════════ */
async function exportAll() {
  let disenos3d;
  try { disenos3d=await C3DB.todos(); }
  catch(e) { showToast('❌ No se pudieron leer los diseños 3D; no se exportó el respaldo','error'); return; }
  const data={disenos3d,version:2,exportedAt:new Date().toISOString(),patterns:state.patterns,projects:state.projects,quotes:state.quotes,yarns:state.yarns,materials:state.materials,uploadedPatterns:state.uploadedPatterns,clients:state.clients,timers:state.timers,customColors:state.customColors,customTags,settings:state.settings};
  downloadBackup(data,'MAFURAFU-backup');
  closeBackupMenu(); showToast('📦 Backup completo exportado','success');
}

function downloadBackup(data,prefix) {
  const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url; a.download=`${prefix}-${new Date().toISOString().slice(0,10)}.json`;
  document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}

function exportBackupSection(section) {
  const sections={patterns:{patterns:state.patterns},projects:{projects:state.projects},yarns:{yarns:state.yarns},clients:{clients:state.clients},materials:{materials:state.materials},uploads:{uploadedPatterns:state.uploadedPatterns},categories:{customTags}};
  const data=sections[section];
  if(!data)return;
  downloadBackup(data,`MAFURAFU-${section}`);
  closeBackupMenu(); showToast('✅ Sección exportada','success');
}

function importFile(file) {
  const reader=new FileReader();
  reader.onload=async ev=>{
    try {
      const d=JSON.parse(ev.target.result);
      const merge=await showConfirmDialog('¿Fusionar con los datos actuales?\n• Fusionar = conservar y añadir datos\n• Reemplazar = sustituir los datos actuales',{
        confirmLabel:'Fusionar',
        cancelLabel:'Reemplazar',
        dismissValue:null,
      });
      if(merge===null)return;
      if(merge) {
        const addNew=(arr,existing)=>{
          const ids=new Set(existing.map(x=>x.id));
          return [...existing,...arr.filter(x=>!ids.has(x.id))];
        };
        if(d.patterns) state.patterns=addNew(d.patterns,state.patterns);
        if(d.projects) state.projects=addNew(d.projects,state.projects);
        if(d.quotes)   state.quotes=addNew(d.quotes,state.quotes);
        if(d.yarns)    state.yarns=addNew(d.yarns,state.yarns);
        if(d.clients)  state.clients=addNew(d.clients,state.clients);
        if(d.timers)   state.timers=addNew(d.timers,state.timers);
        if(d.materials) state.materials=addNew(d.materials,state.materials);
        if(d.uploadedPatterns) state.uploadedPatterns=addNew(d.uploadedPatterns,state.uploadedPatterns);
        if(d.customColors) state.customColors=addNew(d.customColors,state.customColors);
        if(Array.isArray(d.customTags)) customTags=addNew(d.customTags,customTags);
      } else {
        if(d.patterns) state.patterns=d.patterns;
        if(d.projects) state.projects=d.projects;
        if(d.quotes)   state.quotes=d.quotes;
        if(d.yarns)    state.yarns=d.yarns;
        if(d.clients)  state.clients=d.clients;
        if(d.timers)   state.timers=d.timers;
        if(d.materials) state.materials=d.materials;
        if(d.uploadedPatterns) state.uploadedPatterns=d.uploadedPatterns;
        if(d.customColors) state.customColors=d.customColors;
        if(Array.isArray(d.customTags)) customTags=d.customTags;
        if(d.settings) state.settings={...state.settings,...d.settings};
      }
      if(Array.isArray(d.disenos3d)) await C3DB.importar(d.disenos3d,merge);
      savePatterns();saveProjects();saveQuotes();saveYarns();saveMaterials();saveUploads();saveClients();saveTimers();saveColors();saveSettings();
      localStorage.setItem('mafurafu_custom_tags',JSON.stringify(customTags));
      renderSharedCategories();
      renderCurrentPage(); showToast('✅ Datos importados','success');
    } catch(e){showToast('❌ Error al importar: '+e.message,'error');}
  };
  reader.readAsText(file);
}

function closeBackupMenu(){document.getElementById('backup-menu')?.classList.remove('show');}
function toggleBackupMenu(){document.getElementById('backup-menu')?.classList.toggle('show');}
