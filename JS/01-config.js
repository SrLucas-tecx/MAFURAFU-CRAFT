'use strict';

/* ═══════════════════════════════════════════════════════════
   CONSTANTES GLOBALES
═══════════════════════════════════════════════════════════ */

const YARN_COLORS_DEFAULT = [
  { name:'Amarillo',hex:'#f9d423' }, { name:'Rosa',    hex:'#ff8fab' },
  { name:'Verde',   hex:'#6bcb77' }, { name:'Azul',    hex:'#4d9de0' },
  { name:'Morado',  hex:'#9b6dff' }, { name:'Blanco',  hex:'#e8e8e8' },
  { name:'Naranja', hex:'#ff9a3c' }, { name:'Rojo',    hex:'#e05c6e' },
  { name:'Negro',   hex:'#3d3d3d' }, { name:'Café',    hex:'#a0522d' },
  { name:'Turquesa',hex:'#20c9b7' }, { name:'Coral',   hex:'#ff6b6b' },
  { name:'Lila',    hex:'#c084fc' }, { name:'Menta',   hex:'#7bdcb5' },
  { name:'Vino',    hex:'#9d174d' },
];

const DISPLAY_FONTS = [
  { name:'Nunito',   family:"'Nunito', sans-serif",    sample:'Abc' },
  { name:'Pacifico', family:"'Pacifico', cursive",      sample:'Abc' },
  { name:'Playfair', family:"'Playfair Display', serif", sample:'Abc' },
  { name:'Quicksand',family:"'Quicksand', sans-serif",  sample:'Abc' },
];
const BODY_FONTS = [
  { name:'Inter',    family:"'Inter', sans-serif" },
  { name:'Nunito',   family:"'Nunito', sans-serif" },
  { name:'Quicksand',family:"'Quicksand', sans-serif" },
];

const COLOR_THEMES = [
  { name:'Lavanda',  bg:'#f5f0fb', accent:'#9b6dff' },
  { name:'Rosa',     bg:'#fdf0f5', accent:'#e91e8c' },
  { name:'Menta',    bg:'#f0faf4', accent:'#27ae60' },
  { name:'Cielo',    bg:'#f0f7ff', accent:'#2196f3' },
  { name:'Durazno',  bg:'#fff6f0', accent:'#ff7043' },
  { name:'Gris',     bg:'#f5f5f5', accent:'#607d8b' },
];

const PLATFORM_ICONS = {
  youtube:'▶️', tiktok:'🎵', instagram:'📸', pdf:'📄', otro:'🔗'
};

const TAG_CLASSES = {
  pedido:'tag-pedido', regalo:'tag-regalo', bolsa:'tag-bolsa', urgente:'tag-urgente'
};

function tagLabel(id) {
  const builtIn={pedido:'📦 Pedido',regalo:'🎁 Regalo',bolsa:'🛍️ Bolsa',urgente:'🔥 Urgente'};
  const custom=(customTags||[]).find(t=>t.id===id);
  return builtIn[id]||(custom?`${custom.emoji} ${custom.name}`:id);
}
// Claves de localStorage
const SK = {
  patterns:  'mafurafu_patterns',
  projects:  'mafurafu_projects',
  quotes:    'mafurafu_quotes',
  yarns:     'mafurafu_yarns',
  materials: 'mafurafu_materials',
  uploads:   'mafurafu_uploads',
  clients:   'mafurafu_clients',
  timers:    'mafurafu_timers',
  colors:    'mafurafu_customColors',
  settings:  'mafurafu_settings',
  visited:   'mafurafu_visited',
};

/* ═══════════════════════════════════════════════════════════
   ESTADO GLOBAL
═══════════════════════════════════════════════════════════ */
let state = {
  patterns:     [],  // tutoriales
  projects:     [],
  quotes:       [],
  yarns:        [],
  materials:    [],  // otros insumos: ojitos, relleno, telas, etc.
  uploadedPatterns: [], // archivos de patrones subidos (cualquier formato)
  clients:      [],
  timers:       [],
  customColors: [],
  settings: {
    hourRate:     200,
    darkMode:     true,
    fontDisplay:  "'Nunito', sans-serif",
    fontBody:     "'Inter', sans-serif",
    colorBg:      '#f5f0fb',
    colorAccent:  '#9b6dff',
    wallpaper:   'dinosaurios',
  },
  ui: {
    currentPage:    'tutoriales',
    filterColor:    'Todos',
    filterTagTut:   '',
    filterTagProj:  '',
    filterStatus:   '',
    searchQuery:    '',
    selectedColorTut: null,
    selectedColorYarn:null,
    yarnLevel:      100,
    detailPct:      30,
  },
};

/* ═══════════════════════════════════════════════════════════
   MOCK DATA (solo primera visita)
═══════════════════════════════════════════════════════════ */
const MOCK_PATTERNS = [
  { id:'m1', titulo:'Amigurumi Pikachu bebé',       personaje:'Pikachu',   saga:'Pokémon',       color:'Amarillo', colorHex:'#f9d423', linkType:'youtube', url:'https://www.youtube.com/watch?v=ayQEc48QGuw', fecha:Date.now()-864e5*5, vistas:12, tags:['pedido'] },
  { id:'m2', titulo:'Stitch a crochet paso a paso', personaje:'Stitch',    saga:'Lilo & Stitch', color:'Azul',     colorHex:'#4d9de0', linkType:'youtube', url:'https://www.youtube.com/watch?v=DDzRMern12c', fecha:Date.now()-864e5*3, vistas:8,  tags:[] },
  { id:'m3', titulo:'Totoro grande para principiantes',personaje:'Totoro', saga:'Studio Ghibli', color:'Verde',    colorHex:'#6bcb77', linkType:'youtube', url:'https://www.youtube.com/watch?v=W8NQnxoJ2CI', fecha:Date.now()-864e5*2, vistas:5,  tags:['regalo'] },
  { id:'m4', titulo:'Hello Kitty amigurumi pequeño',personaje:'Hello Kitty',saga:'Sanrio',       color:'Rosa',     colorHex:'#ff8fab', linkType:'otro',    url:'',                                            fecha:Date.now()-864e5*1, vistas:3,  tags:[] },
  { id:'m5', titulo:'Kirby redondito paso a paso',  personaje:'Kirby',     saga:'Nintendo',      color:'Rosa',     colorHex:'#ff8fab', linkType:'youtube', url:'https://www.youtube.com/watch?v=ABYAiNrxH7U', fecha:Date.now()-864e5*.5,vistas:2,  tags:['urgente'] },
  { id:'m6', titulo:'Dragon Ball Z — Shenlong',     personaje:'Shenlong',  saga:'Dragon Ball Z', color:'Verde',    colorHex:'#6bcb77', linkType:'youtube', url:'https://www.youtube.com/watch?v=eTghv0gMRX8', fecha:Date.now()-864e5*.2,vistas:1,  tags:[] },
];
const MOCK_YARNS = [
  { id:'y1', nombre:'Amigurumi suave', color:'Rosa',     colorHex:'#ff8fab', gramaje:100, cantidad:3, level:75 },
  { id:'y2', nombre:'Catania',         color:'Azul',     colorHex:'#4d9de0', gramaje:50,  cantidad:5, level:100},
  { id:'y3', nombre:'Drops Design',    color:'Verde',    colorHex:'#6bcb77', gramaje:100, cantidad:1, level:25 },
];
const MOCK_CLIENTS = [
  { id:'c1', nombre:'Laura Gómez',    tel:'+52 555 1234', notas:'Le gusta el estilo kawaii. Suele pedir con anticipación.', proyectos:[], saldo:0 },
  { id:'c2', nombre:'Fernanda López', tel:'+52 555 5678', notas:'Pedidos urgentes frecuentes.', proyectos:[], saldo:150 },
];
