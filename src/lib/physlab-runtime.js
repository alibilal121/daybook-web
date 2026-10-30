(()=>{
'use strict';
const root=document.documentElement,$=s=>document.querySelector(s),all=(s,p=document)=>Array.from(p.querySelectorAll(s));
const embedded=parent!==window,config=window.physicsConfig||{},cache=window.physicsInitialStorage||{},key=config.key||'erydu:physics:preview:physlab-v1';
const reduce=matchMedia('(prefers-reduced-motion:reduce)'),send=m=>{if(embedded)parent.postMessage(m,'*')};
const read=k=>{if(Object.prototype.hasOwnProperty.call(cache,k))return cache[k];try{return localStorage.getItem(k)}catch{return null}};
const write=(k,v)=>{cache[k]=v;if(embedded)send({type:'physlab:storage',key:k,value:v});else try{localStorage.setItem(k,v)}catch{}};
let done=new Set();try{const v=JSON.parse(read(key)||'[]');if(Array.isArray(v))done=new Set(v.filter(x=>typeof x==='string'))}catch{}
const pieces=all('[data-piece]'),ids=new Set(pieces.map(s=>s.dataset.piece));done=new Set([...done].filter(id=>ids.has(id)));
const nav=$('#study-nav'),chips=$('#progress-chips');
pieces.forEach((p,i)=>{const a=document.createElement('a');a.href='#'+p.id;a.textContent=(i+1)+' · '+(p.querySelector('h2,h3,.q,summary,.nt')?.textContent||'جزء الدرس').slice(0,42);a.dataset.for=p.dataset.piece;nav.append(a);const c=document.createElement('span');c.textContent=String(i+1);c.dataset.for=p.dataset.piece;chips.append(c)});
function progress(){
 const value=pieces.length?Math.round(done.size/pieces.length*100):0;
 $('#gv').textContent=value+'%';$('#gp').style.strokeDasharray=(value/100*251.3)+' 252';$('#nd').style.transform='rotate('+(-90+value*1.8)+'deg)';
 $('#completion').textContent=value===100?'أنهيت الدرس!':'';
 all('[data-for]').forEach(n=>n.dataset.done=String(done.has(n.dataset.for)));
 pieces.forEach(p=>{const b=p.querySelector('.done-button');if(!b)return;const v=done.has(p.dataset.piece);b.setAttribute('aria-pressed',String(v));b.textContent=v?'✓ اكتمل هذا الجزء':'أكملت هذا الجزء'});
 send({type:'physlab:progress',value});
}
function mark(p,yes=true){if(!p)return;yes?done.add(p.dataset.piece):done.delete(p.dataset.piece);write(key,JSON.stringify([...done]));progress()}
pieces.forEach(p=>p.querySelector('.done-button')?.addEventListener('click',()=>mark(p,!done.has(p.dataset.piece))));
const mode=$('#mode');
function theme(t){root.dataset.theme=t;root.style.colorScheme=t;mode.textContent=t==='dark'?'الوضع الفاتح':'الوضع الداكن';mode.setAttribute('aria-label',mode.textContent)}
const stored=read('daybook:theme');theme(['dark','light'].includes(stored)?stored:matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light');
mode.addEventListener('click',()=>{const t=root.dataset.theme==='dark'?'light':'dark';theme(t);write('daybook:theme',t);send({type:'physlab:theme-request',mode:t})});
window.addEventListener('message',e=>{if(e.source!==parent)return;const m=e.data;if(m?.type==='erydu:theme'&&['light','dark'].includes(m.theme))theme(m.theme);if(m?.type==='erydu:viewport'&&Number.isFinite(m.height)&&Number.isFinite(m.top)){const amb=$('#amb');amb.style.position='absolute';amb.style.height=Math.max(200,Math.min(5000,m.height))+'px';amb.style.bottom='auto';amb.style.transform='translateY('+Math.max(0,m.top)+'px)'}});
for(let n=1;n<=4;n++){const b=document.createElement('button');b.className='chb';b.type='button';b.style.setProperty('--lc','var(--c'+n+')');b.setAttribute('aria-pressed',String(n===config.chapter));b.setAttribute('aria-label','لون الفصل '+n);b.innerHTML='CH'+n+'<i aria-hidden="true"></i>';b.addEventListener('click',()=>{root.dataset.ch=n;all('.chb').forEach(t=>t.setAttribute('aria-pressed',String(t===b)))});$('#chs').append(b)}
['V = kQ/r','+Q','−Q','Qₜ = 0','A','d','E'].forEach((t,i)=>{const s=document.createElement('span');s.className='fm';s.textContent=t;s.style.cssText='left:'+((i*23+9)%87)+'%;top:'+((i*19+8)%91)+'%;--x:18px;--y:-12px;--r:8deg;--d:'+(15+i)+'s';$('#amb').append(s)});
for(let i=0;i<8;i++){const e=document.createElement('i');e.className='el';e.style.cssText='top:'+(i*12+3)+'%;--d:'+(11+i)+'s;animation-delay:-'+i+'s';$('#amb').append(e)}
all('.source-reveal').forEach(b=>{const section=b.closest('[data-piece]'),answer=section.querySelector('.source-answer'),steps=Array.from(answer.children);let count=0;steps.forEach(s=>s.hidden=true);b.textContent='أظهر الخطوة الأولى';const full=document.createElement('button');full.type='button';full.className='btn source-all';full.textContent='أظهر الجواب كاملاً';b.after(full);b.addEventListener('click',()=>{if(count===steps.length){count=0;steps.forEach(s=>s.hidden=true);answer.hidden=true;b.textContent='أظهر الخطوة الأولى';return;}answer.hidden=false;if(steps[count])steps[count++].hidden=false;b.textContent=count===steps.length?'إخفاء الجواب والبدء من جديد':'الخطوة التالية ('+(count+1)+' / '+steps.length+')';b.setAttribute('aria-expanded','true');if(count===steps.length)mark(section)});full.addEventListener('click',()=>{answer.hidden=false;steps.forEach(s=>s.hidden=false);count=steps.length;b.textContent='إخفاء الجواب والبدء من جديد';mark(section)});});
all('.answer-button').forEach(b=>{let revealed=0;const section=b.closest('[data-piece]'),steps=all('.answer-step',section);b.disabled=!steps.length;if(!steps.length)b.textContent='أضف الجواب في الاستوديو';b.addEventListener('click',()=>{section.querySelector('.source-answer').hidden=false;if(revealed<steps.length)steps[revealed++].hidden=false;const complete=revealed===steps.length;b.textContent=complete?'أُظهرت جميع الخطوات':'أظهر الخطوة التالية ('+(revealed+1)+' / '+steps.length+')';b.disabled=complete;if(complete){mark(section);section.querySelector('.feedback').textContent='اكتملت خطوات جواب الكتاب.'}})});
all('.recall-column').forEach(b=>b.addEventListener('click',()=>{const hide=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(hide));b.textContent=hide?'أظهر عمود الإجابة':'أخفِ عمود الإجابة للاستذكار';all('tbody tr',b.closest('figure')).forEach(row=>row.lastElementChild?.classList.toggle('concealed',hide));if(!hide)mark(b.closest('[data-piece]'))}));
all('.compare-table tbody tr').forEach(row=>{row.tabIndex=0;const toggle=()=>row.classList.toggle('selected');row.addEventListener('click',toggle);row.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toggle()}})});
all('[data-shape]').forEach(b=>b.addEventListener('click',()=>{const p=b.closest('[data-piece]');all('[data-shape]',p).forEach(n=>n.setAttribute('aria-pressed',String(n===b)));['parallel','cylinder','sphere'].forEach(s=>{const g=p.querySelector('[id$="shape-'+s+'"]');if(g)g.style.display=s===b.dataset.shape?'':'none'});mark(p)}));
all('.physics-lab').forEach(lab=>{
 const slider=lab.querySelector('.charge'),readout=lab.querySelector('.lab-readout'),piece=lab.closest('[data-piece]');
 const find=id=>lab.querySelector('[id$="'+id+'"]');
 function update(touched=false){const n=Math.max(0,Math.min(5,Number(slider.value)||0));lab.querySelector('.charge-value').textContent=String(n);
  if(lab.dataset.model==='conductor'){
   find('sphere-signs').textContent=n?Array(n).fill('+').join(' '):'0';const x=228+n*52.4,y=230-n*38,dot=find('conductor-dot');dot.setAttribute('cx',x);dot.setAttribute('cy',y);find('conductor-drop').setAttribute('d','M'+x+' 230V'+y+'H228');readout.textContent='Q/Q₀ = '+n+'  →  V/V₀ = '+n+'   (r ثابت)';
  }else{
   find('positive-signs').textContent=n?Array(n+1).fill('+').join('   '):'0';find('negative-signs').textContent=n?Array(n+1).fill('−').join('   '):'0';find('field-lines').style.opacity=n?String(.35+n*.13):'0';readout.textContent=n?'Qₜ = (+'+n+'Q₀) + (−'+n+'Q₀) = 0':'Q = 0  ·  Qₜ = 0';
  }if(touched)mark(piece);
 }
 slider.addEventListener('input',()=>update(true));update();
 lab.querySelector('.discharge')?.addEventListener('click',()=>{slider.value=0;update(true)});lab.querySelector('.charge-again')?.addEventListener('click',()=>{slider.value=3;update(true)});
 const labels={'plate-positive':'الصفيحة المتصلة بالقطب الموجب تحمل شحنة موجبة (+Q).','plate-negative':'الصفيحة المتصلة بالقطب السالب تحمل شحنة سالبة (−Q)، مساوية بالمقدار لشحنة الصفيحة الأخرى.','dielectric':'عازل يفصل بين الصفيحتين. يُرسم المجال من الصفيحة الموجبة إلى السالبة، ويُهمل تأثير الحافات عندما يكون البعد صغيراً جداً مقارنة بأبعاد الصفيحتين.'};
 Object.entries(labels).forEach(([id,label])=>{const el=find(id);if(!el)return;const activate=()=>{lab.querySelector('.feedback').textContent=label;mark(piece)};el.addEventListener('click',activate);el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();activate()}})});
});
function score(){const q=all('.q-card'),correct=q.filter(c=>c.dataset.solved==='true').length;$('#quiz-score').textContent=q.length?'الاختبار: '+correct+' / '+q.length:''}
all('.q-card').forEach(card=>all('.opt',card).forEach(b=>b.addEventListener('click',()=>{const ok=Number(b.dataset.option)===Number(card.dataset.answer),feedback=card.querySelector('.feedback');b.classList.add(ok?'ok':'no');feedback.dataset.state=ok?'ok':'no';feedback.textContent=ok?'صحيح!':'جرّب مرة أخرى وفكّر في جواب الكتاب.';if(ok){card.dataset.solved='true';all('.opt',card).forEach(n=>n.disabled=true);card.querySelector('.quiz-reason').hidden=false;mark(card.closest('[data-piece]'));score()}})));
all('.q-card').forEach(card=>{if(!done.has(card.closest('[data-piece]').dataset.piece))return;card.dataset.solved='true';all('.opt',card).forEach(b=>{b.disabled=true;if(Number(b.dataset.option)===Number(card.dataset.answer))b.classList.add('ok')});card.querySelector('.quiz-reason').hidden=false;card.querySelector('.feedback').textContent='أُجيب عنه بصورة صحيحة سابقاً.'});
document.addEventListener('click',e=>{const link=e.target.closest('a[href^="/school/lessons/"]');if(link&&embedded){e.preventDefault();send({type:'physlab:navigate',path:link.getAttribute('href')});return;}const a=e.target.closest('a[href^="#"]');if(!a)return;const target=document.getElementById(a.hash.slice(1));if(!target)return;if(embedded){e.preventDefault();send({type:'physlab:anchor',top:target.getBoundingClientRect().top+window.scrollY})}});
const dialog=document.createElement('dialog');dialog.className='physics-figure-dialog';const close=document.createElement('button');close.className='btn';close.type='button';close.textContent='إغلاق الشكل';const figure=document.createElement('div');dialog.append(close,figure);document.body.append(dialog);close.addEventListener('click',()=>dialog.close());all('.source-figure').forEach(box=>{box.tabIndex=0;box.setAttribute('role','button');box.setAttribute('aria-label','تكبير رسم الكتاب');const open=()=>{figure.replaceChildren(box.querySelector('svg').cloneNode(true));dialog.showModal();close.focus()};box.addEventListener('click',open);box.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}})});
function reading(){const y=window.scrollY,max=Math.max(1,document.documentElement.scrollHeight-innerHeight);$('#reading-bar').style.width=Math.max(0,Math.min(100,y/max*100))+'%'}
window.addEventListener('scroll',reading,{passive:true});
let lastHeight=0;function size(){const h=Math.ceil($('.wrap').getBoundingClientRect().bottom+window.scrollY+16);if(h!==lastHeight){lastHeight=h;send({type:'physlab:size',height:h})}}
new ResizeObserver(size).observe($('.wrap'));window.addEventListener('resize',size);document.fonts?.ready.then(size);progress();score();reading();size();
})();
