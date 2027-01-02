'use strict';

(()=>{
  let activeSelectMenu=null;
  let selectMenuId=0;

  function closeSelectMenu(returnFocus) {
    if(!activeSelectMenu)return;
    const {trigger,menu}=activeSelectMenu;
    menu.remove();
    trigger.setAttribute('aria-expanded','false');
    trigger.removeAttribute('aria-controls');
    activeSelectMenu=null;
    if(returnFocus&&trigger.isConnected)trigger.focus();
  }

  function showSelectMenu(select,trigger,menu) {
    if(activeSelectMenu?.trigger===trigger) {
      closeSelectMenu(false);
      return;
    }
    closeSelectMenu(false);
    document.body.appendChild(menu);
    activeSelectMenu={select,trigger,menu};
    trigger.setAttribute('aria-expanded','true');
    trigger.setAttribute('aria-controls',menu.id);

    const rect=trigger.getBoundingClientRect();
    const width=Math.min(Math.max(rect.width,200),window.innerWidth-24);
    menu.style.width=`${width}px`;
    menu.style.left=`${Math.max(12,Math.min(rect.left,window.innerWidth-width-12))}px`;
    const height=menu.getBoundingClientRect().height;
    const top=rect.bottom+height+8>window.innerHeight?rect.top-height-6:rect.bottom+6;
    menu.style.top=`${Math.max(8,top)}px`;
    menu.querySelector('[aria-selected="true"]')?.focus();
  }

  function enhanceSelect(select) {
    const wrapper=document.createElement('span');
    wrapper.className='c3d-select-wrap';
    select.parentNode.insertBefore(wrapper,select);
    wrapper.appendChild(select);
    select.classList.add('c3d-select-source');
    select.tabIndex=-1;
    select.setAttribute('aria-hidden','true');

    const label=select.getAttribute('aria-label')||select.closest('.c3d-field-label')?.querySelector('label')?.textContent.trim()||select.id;
    const trigger=document.createElement('button');
    trigger.type='button';
    trigger.className='c3d-select-trigger';
    trigger.setAttribute('aria-haspopup','listbox');
    trigger.setAttribute('aria-expanded','false');
    trigger.setAttribute('aria-label',label);
    trigger.innerHTML='<span></span><svg class="c3d-select-chevron" aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="m4 6 4 4 4-4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    wrapper.appendChild(trigger);

    const menu=document.createElement('div');
    menu.className='c3d-select-menu';
    menu.id=`c3d-select-menu-${++selectMenuId}`;
    menu.setAttribute('role','listbox');
    menu.setAttribute('aria-label',label);
    Array.from(select.options).forEach(option=>{
      const item=document.createElement('button');
      item.type='button';
      item.className='c3d-select-option';
      item.setAttribute('role','option');
      item.dataset.value=option.value;
      item.disabled=option.disabled;
      const text=document.createElement('span');
      text.textContent=option.textContent.trim();
      item.appendChild(text);
      menu.appendChild(item);
      item.addEventListener('click',()=>{
        select.value=item.dataset.value;
        select.dispatchEvent(new Event('change',{bubbles:true}));
        updateSelected();
        closeSelectMenu(true);
      });
    });

    function updateSelected() {
      const selected=select.selectedOptions[0];
      trigger.firstElementChild.textContent=selected?.textContent.trim()||'Seleccionar';
      menu.querySelectorAll('.c3d-select-option').forEach(item=>{
        const isSelected=item.dataset.value===select.value;
        item.setAttribute('aria-selected',String(isSelected));
        item.classList.toggle('selected',isSelected);
        const check=item.querySelector('.c3d-select-check');
        if(isSelected&&!check) {
          const mark=document.createElement('span');
          mark.className='c3d-select-check';
          mark.setAttribute('aria-hidden','true');
          mark.textContent='✓';
          item.appendChild(mark);
        } else if(!isSelected&&check)check.remove();
      });
    }

    trigger.addEventListener('click',()=>showSelectMenu(select,trigger,menu));
    select.addEventListener('change',updateSelected);
    updateSelected();
  }

  function initializeTablist(tablist) {
    const tabs=[...tablist.querySelectorAll('[data-c3d-tab]')];
    if(!tabs.length)return;

    function activate(tab,focus) {
      tabs.forEach(item=>{
        const selected=item===tab;
        item.classList.toggle('active',selected);
        item.setAttribute('aria-selected',String(selected));
        item.tabIndex=selected?0:-1;
        const panel=document.getElementById(item.dataset.c3dTab);
        if(panel)panel.hidden=!selected;
      });
      if(focus)tab.focus();
    }

    tablist.addEventListener('click',event=>{
      const tab=event.target.closest('[data-c3d-tab]');
      if(tab&&tablist.contains(tab))activate(tab,false);
    });
    tablist.addEventListener('keydown',event=>{
      const current=tabs.indexOf(event.target.closest('[data-c3d-tab]'));
      if(current<0)return;
      let next=current;
      if(event.key==='ArrowRight')next=(current+1)%tabs.length;
      else if(event.key==='ArrowLeft')next=(current-1+tabs.length)%tabs.length;
      else if(event.key==='Home')next=0;
      else if(event.key==='End')next=tabs.length-1;
      else return;
      event.preventDefault();
      activate(tabs[next],true);
    });

    activate(tabs.find(tab=>tab.getAttribute('aria-selected')==='true')||tabs[0],false);
  }

  function handleSelectMenuKeydown(event) {
    if(!activeSelectMenu)return;
    const options=[...activeSelectMenu.menu.querySelectorAll('.c3d-select-option:not(:disabled)')];
    const current=options.indexOf(document.activeElement);
    let next=current;
    if(event.key==='Escape') {
      event.preventDefault();
      closeSelectMenu(true);
      return;
    }
    if(event.key==='ArrowDown')next=(current+1)%options.length;
    else if(event.key==='ArrowUp')next=(current-1+options.length)%options.length;
    else if(event.key==='Home')next=0;
    else if(event.key==='End')next=options.length-1;
    else return;
    event.preventDefault();
    options[next]?.focus();
  }

  document.addEventListener('DOMContentLoaded',()=>{
    const page=document.getElementById('page-crochet3d');
    if(!page)return;
    page.querySelectorAll('[data-c3d-tablist]').forEach(initializeTablist);
    page.querySelectorAll('select').forEach(enhanceSelect);
    document.addEventListener('click',event=>{
      if(activeSelectMenu&&!activeSelectMenu.menu.contains(event.target)&&!activeSelectMenu.trigger.contains(event.target))closeSelectMenu(false);
    });
    document.addEventListener('keydown',handleSelectMenuKeydown);
    document.addEventListener('scroll',()=>closeSelectMenu(false),true);
    window.addEventListener('resize',()=>closeSelectMenu(false));
  });
})();
