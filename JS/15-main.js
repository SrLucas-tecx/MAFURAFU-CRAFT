'use strict';

/* ═══════════════════════════════════════════════════════════
   ARRANQUE
═══════════════════════════════════════════════════════════ */
function init() {
  loadAll();
  applySettings();
  applyDarkMode();
  initEvents();
  initFloatPlayer();
  initSidebarMobile();
  initWorkTimer();
  initTimersTicker();
  navigateTo('tutoriales');

  // Botón hamburguesa visible en móvil
  if(window.innerWidth <= 768) {
    const t = document.getElementById('sidebar-toggle');
    if(t) t.style.display = 'flex';
  }
}

document.addEventListener('DOMContentLoaded', init);
