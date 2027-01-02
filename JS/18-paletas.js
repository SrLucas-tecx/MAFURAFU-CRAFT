'use strict';

/* SPRINT 3 · ARCOÍRIS. Cada paleta: [nombre, 4 colores, fondo, botones, pestañas] */
const PALETTES=[
  ['Vainilla Ciruela','F5E2AB AA87AF 66547C 463A5D',3,0,1],
  ['Mora','1D356D 52366F 86396E C23E73',0,3,2],
  ['Lavanda','4C2365 7F5D99 9E7EB5 C4A4DA',0,3,1],
  ['Aurora Menta','4E1F6E 3E3E75 45A9A9 98E8DE',0,3,2],
  ['Chicle','FBF5A7 FF97D0 FF62BB B331F1',3,2,3],
  ['Ocaso','3D365C 7C4585 C95792 F8B55F',0,3,2],
  ['Brisa Marina','F0EFE0 83D7EA 4688BD 304B8E',3,1,2],
  ['Arcade','2391FF FFF83F FFCD54 F70063',0,2,3],
  ['Laguna','2F39A9 2E6FA0 49A4BB 15D8B3',0,3,1],
  ['Cielo Fresco','30AFFF 92EEFF D8FFC5 C4F7CA',0,1,0],
  ['Medianoche','2F2FE4 162E93 1A1953 080616',2,0,1],
  ['Índigo','3C467B 50589C 636CCB 6E8CFB',0,3,2],
].map(([name,c,b,a,t])=>{const colors=c.split(' ').map(x=>'#'+x);return{name,colors,base:colors[b],accent:colors[a],tab:colors[t]};});

const WALLPAPERS=[
  {id:'dinosaurios',name:'Dinosaurios',src:'aseets/fondo_DINOSOR.svg'},
  {id:'tiburoncitos',name:'Tiburoncitos',src:'aseets/tiburonsitos.svg'},
  {id:'axolotes',name:'Axolotes',src:'aseets/axolotes.svg'},
  {id:'tiburones',name:'Tiburones',src:'aseets/tiburos.svg'},
  {id:'sonting',name:'Sonting',src:'aseets/sonting.svg'},
  {id:'deku',name:'Deku',src:'aseets/deku.svg'},
  {id:'ratas',name:'Ratas',src:'aseets/ratas.svg'},
  {id:'diseno-core',name:'Diseño core',src:'aseets/fondo diseñador core.svg'},
  {id:'dinosaurios-clasico',name:'Dinosaurios clásico',src:'aseets/fondo DINOSOR.svg'},
];

const rgbOf=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
function hueOf(hex){
  if(!/^#[\da-f]{6}$/i.test(hex))return 0;
  const [r,g,b]=rgbOf(hex).map(value=>value/255);
  const max=Math.max(r,g,b), min=Math.min(r,g,b), delta=max-min;
  if(delta===0)return 0;
  const hue=max===r?(g-b)/delta+(g<b?6:0):max===g?(b-r)/delta+2:(r-g)/delta+4;
  return Math.round(hue*60);
}
const mix=(a,b,p)=>'#'+rgbOf(a).map((v,i)=>Math.round(v*p+rgbOf(b)[i]*(1-p)).toString(16).padStart(2,'0')).join('');
const lum=h=>{const [r,g,b]=rgbOf(h).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4;});return .2126*r+.7152*g+.0722*b;};
const contrast=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((m,n)=>n-m);return(x+.05)/(y+.05);};
const textOn=bg=>contrast(bg,'#ffffff')>=contrast(bg,'#14101f')?'#ffffff':'#14101f';
/* aclara u oscurece el color hasta que se lea sobre el fondo */
function readable(color,bg,toward){
  for(let p=1;p>0;p-=.1){const c=mix(color,toward,p);if(contrast(c,bg)>=4.5)return c;}
  return toward;
}

function currentColors(){
  const s=state.settings;
  return{base:s.colorBase||s.colorAccent,accent:s.colorAccent,tab:s.colorTab||s.colorAccent};
}

function wallpaperUrl(wallpaper){
  return new URL(wallpaper.src,document.baseURI).href;
}

function currentWallpaper(){
  return WALLPAPERS.find(wallpaper=>wallpaper.id===state.settings.wallpaper)||WALLPAPERS[0];
}

function renderWallpapers(){
  const grid=document.getElementById('wallpaper-grid');
  if(!grid)return;
  const selected=currentWallpaper().id;
  grid.replaceChildren();
  WALLPAPERS.forEach(wallpaper=>{
    const button=document.createElement('button');
    button.type='button';
    button.className='wallpaper-card';
    button.dataset.wallpaperId=wallpaper.id;
    button.setAttribute('aria-pressed',String(wallpaper.id===selected));

    const preview=document.createElement('span');
    preview.className='wallpaper-card-preview';
    preview.setAttribute('aria-hidden','true');
    const image=document.createElement('img');
    image.src=wallpaperUrl(wallpaper);
    image.alt='';
    image.loading='lazy';
    image.decoding='async';
    image.width=320;
    image.height=180;
    preview.appendChild(image);

    const name=document.createElement('span');
    name.className='wallpaper-card-name';
    name.textContent=wallpaper.name;
    const check=document.createElement('span');
    check.className='wallpaper-card-check';
    check.textContent='✓';
    check.setAttribute('aria-hidden','true');
    check.hidden=wallpaper.id!==selected;

    button.append(preview,name,check);
    button.addEventListener('click',()=>{
      state.settings.wallpaper=wallpaper.id;
      applySettings();
      saveSettings();
      grid.querySelectorAll('.wallpaper-card').forEach(card=>{
        const isSelected=card.dataset.wallpaperId===wallpaper.id;
        card.setAttribute('aria-pressed',String(isSelected));
        card.querySelector('.wallpaper-card-check').hidden=!isSelected;
      });
      showToast(`Fondo "${wallpaper.name}" aplicado`,'success');
    });
    grid.appendChild(button);
  });
}

function buildTones(){
  const {base,accent,tab}=currentColors(), dark=state.settings.darkMode;
  const surface=dark?mix(base,'#1b1824',.14):'#ffffff';
  const text=dark?'#f1eef8':'#241c36';
  return [
    ['Fondo','--color-bg',dark?mix(base,'#100e16',.09):mix(base,'#ffffff',.06)],
    ['Tarjetas','--color-surface',surface],
    ['Campos','--color-surface-alt',dark?mix(base,'#252130',.24):mix(base,'#ffffff',.16)],
    ['Bordes','--color-border',dark?mix(base,'#2e2a3a',.4):mix(base,'#ffffff',.3)],
    ['Texto','--color-text',text],
    ['Texto suave','--color-text-muted',dark?'#b4adc6':'#665c7a'],
    ['Botones','--color-accent',accent],
    ['Botón al pasar','--color-accent-dark',mix(accent,'#000000',.74)],
    ['Texto en botones','--color-on-accent',textOn(accent)],
    ['Acento suave','--color-accent-soft',mix(accent,surface,.28)],
    ['Texto de acento','--color-accent-text',readable(accent,surface,dark?'#ffffff':'#000000')],
    ['Pestañas','--color-tab',tab],
    ['Texto en pestañas','--color-on-tab',textOn(tab)],
    ['Fondo suave','--color-bg-soft',dark?mix(base,'#201c2b',.2):mix(base,'#ffffff',.12)],
    ['Tarjetas elevadas','--color-surface-raised',dark?mix(base,'#292538',.28):mix(base,'#ffffff',.2)],
    ['Bordes suaves','--color-border-soft',dark?mix(base,'#393044',.34):mix(base,'#ffffff',.4)],
    ['Acento brillante','--color-accent-bright',mix(accent,'#ffffff',.88)],
    ['Pestañas suaves','--color-tab-soft',mix(tab,surface,.2)],
  ];
}

function paintTones(){
  const tones=buildTones();
  const wallpaper=currentWallpaper();
  document.documentElement.style.setProperty('--interface-wallpaper-image',`url("${wallpaperUrl(wallpaper)}")`);
  document.documentElement.style.setProperty('--dino-hue',`${hueOf(state.settings.colorAccent)}deg`);
  tones.forEach(([,v,c])=>document.body.style.setProperty(v,c));
  const grid=document.getElementById('tone-grid');
  if(grid)grid.innerHTML=tones.map(([n,,c])=>`<div class="tone" style="background:${c};color:${textOn(c)}"><span>${n}</span><code>${c.toUpperCase()}</code></div>`).join('');
}

function setColors(colors){
  const s=state.settings;
  s.colorBase=colors.base; s.colorAccent=colors.accent; s.colorTab=colors.tab;
  applySettings(); saveSettings(); renderPalettes();
}

function renderPalettes(){
  const grid=document.getElementById('pal-grid'), row=document.getElementById('wheel-row');
  if(!grid||!row)return;
  const now=currentColors();
  grid.innerHTML=PALETTES.map((p,i)=>{
    const on=p.base===now.base&&p.accent===now.accent&&p.tab===now.tab;
    return `<button type="button" class="pal-card${on?' selected':''}" data-i="${i}"><strong>${p.name}${on?' ✓':''}</strong>
      <span class="pal-colors">${p.colors.map(c=>`<span><i style="background:${c}"></i><code>${c}</code></span>`).join('')}</span></button>`;
  }).join('');
  grid.querySelectorAll('.pal-card').forEach(b=>b.addEventListener('click',()=>setColors(PALETTES[b.dataset.i])));
  row.innerHTML=[['base','Fondo y bordes'],['accent','Botones'],['tab','Pestañas']].map(([k,label])=>
    `<label class="wheel"><span class="wheel-ring"><input type="color" data-k="${k}" value="${now[k]}"></span>
     <strong>${label}</strong><code>${now[k].toUpperCase()}</code><code>rgb(${rgbOf(now[k]).join(', ')})</code></label>`).join('');
  row.querySelectorAll('input').forEach(inp=>inp.addEventListener('change',()=>setColors({...currentColors(),[inp.dataset.k]:inp.value})));
}

/* Se engancha a las funciones que ya existían */
const baseApplySettings=applySettings, baseApplyDarkMode=applyDarkMode, baseCustomize=renderCustomizePanel;
applySettings=function(){baseApplySettings();paintTones();};
applyDarkMode=function(){baseApplyDarkMode();paintTones();};
renderCustomizePanel=function(){baseCustomize();renderPalettes();renderWallpapers();paintTones();};
document.getElementById('pal-reset')?.addEventListener('click',()=>setColors({base:'#9b6dff',accent:'#9b6dff',tab:'#9b6dff'}));
