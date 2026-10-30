// Additive MathLab design: keeps the authored lessons, tools and app chrome.
export const MATHLAB_ADDITIONS_CSS = `
:root{--ml1:#2f6fed;--ml2:#e03131;--ml3:#0ca678;--ml4:#e8a100;--ml:var(--ml1);--ml-bg:#f4f6fb;--ml-card:#fff;--ml-ink:#14193a;--ml-line:#d5dcf0;--ml-grid:rgba(60,80,150,.07)}
:root[data-theme=dark]{--ml1:#6ea0ff;--ml2:#ff7a7a;--ml3:#3be0b3;--ml4:#ffc933;--ml-bg:#0a0e22;--ml-card:#121936;--ml-ink:#e8ecff;--ml-line:rgba(160,175,255,.22);--ml-grid:rgba(150,170,255,.07)}
:root[data-mathlab-color="2"]{--ml:var(--ml2)}:root[data-mathlab-color="3"]{--ml:var(--ml3)}:root[data-mathlab-color="4"]{--ml:var(--ml4)}
:root[data-mathlab-color]{--paper:var(--ml-bg);--card:var(--ml-card);--text:var(--ml-ink);--grid:var(--ml-line);--lapis:var(--ml);--turq:var(--ml);--bar:color-mix(in srgb,var(--ml) 65%,#101830);--ch:var(--ml);--c1:var(--ml1);--c2:var(--ml2);--c3:var(--ml3);--c4:var(--ml4)}
html body{background:radial-gradient(ellipse at 5% 100%,color-mix(in srgb,var(--ml) 12%,transparent),transparent 55%),linear-gradient(var(--ml-grid) 1px,transparent 1px) 0 0/100px 100px,linear-gradient(90deg,var(--ml-grid) 1px,transparent 1px) 0 0/100px 100px,linear-gradient(var(--ml-grid) 1px,transparent 1px) 0 0/20px 20px,linear-gradient(90deg,var(--ml-grid) 1px,transparent 1px) 0 0/20px 20px,var(--paper)}
.math-v3-hero{border-top:7px solid var(--ml);background:linear-gradient(165deg,var(--card),color-mix(in srgb,var(--ml) 5%,var(--card)))}
.math-v3-hero .math-v3-title{color:var(--text)}.math-v3-hero .math-v3-subtitle{color:var(--mute)}
.math-v3-chip{border-inline-start:10px solid var(--ml);background:repeating-linear-gradient(0deg,transparent 0 6px,color-mix(in srgb,var(--ml) 12%,transparent) 6px 7px),var(--card);color:var(--text);padding:10px 16px;border-radius:7px}
.corrected-lesson>.card{background:linear-gradient(165deg,var(--card),color-mix(in srgb,var(--ml) 4%,var(--card)));border:1px solid var(--grid);border-radius:12px;box-shadow:0 16px 28px -20px #0005}
.corrected-lesson .section-title{border-bottom:2px solid var(--ml);padding-bottom:12px}
.corrected-lesson .c-note,.corrected-lesson .book-note{border-inline-start:4px solid var(--ml);background:color-mix(in srgb,var(--ml) 8%,var(--card))}
.corrected-lesson .c-example,.corrected-lesson .book-example{background-image:linear-gradient(var(--ml-grid) 1px,transparent 1px),linear-gradient(90deg,var(--ml-grid) 1px,transparent 1px);background-size:22px 22px}
.corrected-lesson table{width:100%;border-collapse:collapse;background:var(--card);color:var(--text)}.corrected-lesson th{background:color-mix(in srgb,var(--ml) 14%,var(--card));color:var(--text)}.corrected-lesson th,.corrected-lesson td{border:1px solid var(--grid);padding:10px}
.ml-shapes{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}.ml-shape{width:54px;height:54px;padding:6px;border:2px solid var(--grid);border-radius:12px;background:var(--card);color:var(--shape);cursor:pointer}.ml-shape svg{width:100%;height:100%;fill:currentColor;fill-opacity:.2;stroke:currentColor;stroke-width:3;stroke-linejoin:round}.ml-shape[aria-pressed=true]{border-color:currentColor;box-shadow:0 0 0 3px color-mix(in srgb,var(--shape) 22%,transparent)}.ml-shape[aria-pressed=true] svg{fill-opacity:.8}.ml-shape:focus-visible{outline:3px solid var(--gold);outline-offset:4px}
.ml-progress{margin:22px auto;max-width:940px;padding:16px;color:var(--text);background:var(--card);border:1px solid var(--grid);border-radius:12px}.ml-progress p{margin:0 0 8px}.ml-ruler{direction:ltr;position:relative;height:60px;border:2px solid var(--text);border-radius:8px;background:color-mix(in srgb,#ffd43b 18%,var(--card));overflow:hidden}.ml-ruler:before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(90deg,var(--text) 0 1px,transparent 1px 2%) 0 0/100% 12px no-repeat,repeating-linear-gradient(90deg,var(--text) 0 1.5px,transparent 1.5px 10%) 0 0/100% 24px no-repeat}.ml-ruler-fill{position:absolute;inset:0 auto 0 0;background:color-mix(in srgb,var(--ml) 24%,transparent);width:var(--progress,0%)}.ml-ruler-numbers{position:absolute;inset:28px 4px 0;display:flex;justify-content:space-between;font-size:12px;font-weight:700}.ml-ruler-marker{position:absolute;top:0;left:clamp(8px,var(--progress,0%),calc(100% - 8px));border:8px solid transparent;border-top:12px solid var(--ml);transform:translateX(-8px)}
@media print{.ml-shapes,.ml-progress{display:none}}`;

export function installMathLabAdditions(){
 // Nested, sandboxed tools receive the same four-color range as their book.
 const nestedStyle=':root[data-ml]{--lapis:var(--ml-color)!important;--turq:var(--ml-color)!important;--ch:var(--ml-color)!important;--bar:var(--ml-color)!important}';
 const nestedScript='('+function(){
   const root=document.documentElement;let palette='1';
   function paint(){const index=palette==='g'?2:Math.max(0,Math.min(3,Number(palette)-1||0));root.dataset.ml=palette;root.style.setProperty('--ml-color',(root.dataset.theme==='dark'?['#6ea0ff','#ff7a7a','#3be0b3','#ffc933']:['#2f6fed','#e03131','#0ca678','#e8a100'])[index]);}
   addEventListener('message',e=>{if(e.source!==parent)return;const m=e.data;if(m?.type==='erydu:palette'){palette=String(m.palette);paint()}if(m?.type==='erydu:theme'){root.dataset.theme=m.theme==='dark'?'dark':'light';root.style.colorScheme=root.dataset.theme;paint()}});
 }.toString()+')();';
 document.querySelectorAll('iframe[srcdoc]').forEach(f=>{const source=f.getAttribute('srcdoc');if(!source||source.includes('data-ml-tools'))return;f.setAttribute('srcdoc',source.replace('</head>','<style data-ml-tools>'+nestedStyle+'</style></head>').replace('</body>','<script>'+nestedScript+'<\/script></body>'));});

 const root=document.documentElement,group=document.createElement('div');group.className='ml-shapes';group.setAttribute('role','group');group.setAttribute('aria-label','ألوان الرياضيات');
 const shapes=['<path d="M30 8L54 50H6z"/>','<path d="M10 10h40v40H10z"/>','<circle cx="30" cy="30" r="22"/>','<path d="M30 6l21 12v24L30 54 9 42V18z"/>'];
 const names=['أزرق','أحمر','أخضر','ذهبي'];
 shapes.forEach((shape,i)=>{const b=document.createElement('button');b.type='button';b.className='ml-shape';b.dataset.palette=String(i+1);b.style.setProperty('--shape','var(--ml'+(i+1)+')');b.setAttribute('aria-label',names[i]);b.title=names[i];b.innerHTML='<svg viewBox="0 0 60 60" aria-hidden="true">'+shape+'</svg>';group.append(b)});
 const mount=document.querySelector('.math-v3-copy,.hero .wrap,.hero')||document.querySelector('main');if(mount)mount.append(group);
 function paint(p){const value=p==='g'?'3':['1','2','3','4'].includes(p)?p:'1';root.dataset.mathlabColor=value;root.dataset.pal=value==='3'?'g':'';document.querySelectorAll('iframe').forEach(f=>f.contentWindow?.postMessage({type:'erydu:palette',palette:value},'*'));group.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.palette===value)))}
 group.addEventListener('click',e=>{const b=e.target.closest('button[data-palette]');if(!b)return;paint(b.dataset.palette);parent.postMessage({type:'erydu:palette-select',palette:b.dataset.palette},'*')});
 addEventListener('message',e=>{if(e.source!==parent)return;if(e.data?.type==='erydu:theme'){root.dataset.theme=e.data.theme==='dark'?'dark':'light';root.style.colorScheme=root.dataset.theme;document.querySelectorAll('iframe').forEach(f=>f.contentWindow?.postMessage({type:'erydu:theme',theme:root.dataset.theme},'*'));paint(root.dataset.mathlabColor)}if(e.data?.type==='erydu:palette')paint(e.data.palette);});paint(root.dataset.pal);
}

