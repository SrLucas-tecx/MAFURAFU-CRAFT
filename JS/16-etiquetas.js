'use strict';

// Array que recupera las etiquetas personalizadas guardadas o crea uno vacío
let customTags = JSON.parse(localStorage.getItem('mafurafu_custom_tags')) || [];

// Renderiza una etiqueta en la interfaz y en el filtro
function renderTagElement(tagObj) {
  ['tut-tag-selector','proj-tag-selector'].forEach(selectorId=>{
    const selector=document.getElementById(selectorId);
    if(!selector||selector.querySelector(`input[value="${tagObj.id}"]`))return;
    const label=document.createElement('label');
    label.className='color-chip tag-chip'; label.style.cursor='pointer';
    label.innerHTML=`<input type="checkbox" value="${escHtml(tagObj.id)}" style="display:none"> ${escHtml(tagObj.emoji)} ${escHtml(tagObj.name)}`;
    label.addEventListener('click',e=>{
      e.preventDefault(); // evita que el <label> vuelva a desmarcar la casilla
      const chk=label.querySelector('input');
      chk.checked=!chk.checked; label.classList.toggle('selected',chk.checked);
    });
    selector.appendChild(label);
  });
  ['filter-tags-tut','filter-tags-proj'].forEach(filterId=>{
    const filter=document.getElementById(filterId);
    if(filter&&!filter.querySelector(`option[value="${tagObj.id}"]`)){
      const opt=document.createElement('option'); opt.value=tagObj.id;
      opt.textContent=`${tagObj.emoji} ${tagObj.name}`; filter.appendChild(opt);
    }
  });
}

function renderSharedCategories() {
  const builtIn=[
    {id:'pedido',name:'Pedido',emoji:'📦'},
    {id:'regalo',name:'Regalo',emoji:'🎁'},
    {id:'bolsa',name:'Bolsa',emoji:'🛍️'},
    {id:'urgente',name:'Urgente',emoji:'🔥'},
  ];
  [...builtIn,...customTags].forEach(renderTagElement);
}

// Carga las etiquetas almacenadas al abrir la app
function loadStoredCustomTags() {
  customTags.forEach(tag => renderTagElement(tag));
}

// Evento para agregar y persistir una nueva etiqueta
document.getElementById('add-tag-btn')?.addEventListener('click', () => {
  const tagInput = document.getElementById('add-tag-input');
  const emojiSelect = document.getElementById('tag-emoji-select');
  
  const name = tagInput.value.trim();
  const emoji = emojiSelect.value;

  if (!name) return;

  const tagId = name.toLowerCase().replace(/\s+/g, '_');
  const newTag = { id: tagId, name: name, emoji: emoji };

  // Guarda en localStorage si no está repetida
  if (!customTags.some(t => t.id === tagId)) {
    customTags.push(newTag);
    localStorage.setItem('mafurafu_custom_tags', JSON.stringify(customTags));
  }

  renderTagElement(newTag);

  // Selecciona automáticamente la etiqueta recién creada
  const tagSelector = document.getElementById('tut-tag-selector');
  const createdLabel = tagSelector.querySelector(`input[value="${tagId}"]`)?.parentElement;
  if (createdLabel) {
    const chk = createdLabel.querySelector('input');
    chk.checked = true;
    createdLabel.classList.add('selected');
  }

  tagInput.value = '';
});

// Inicializar la carga al renderizar el documento
document.addEventListener('DOMContentLoaded',()=>{
  loadStoredCustomTags();
  renderSharedCategories();
});
