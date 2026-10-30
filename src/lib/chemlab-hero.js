/* Source-relevant molecule lens from the supplied ChemLab reference. */
(()=>{'use strict';
const M={
 H2O:{name:'الماء',formula:'H₂O',scale:70,atoms:[['O',0,0,0],['H',.76,.59,0],['H',-.76,.59,0]],bonds:[[0,1],[0,2]]},
 CO2:{name:'ثاني أكسيد الكربون',formula:'CO₂',scale:62,atoms:[['C',0,0,0],['O',1.16,0,0],['O',-1.16,0,0]],bonds:[[0,1],[0,2]]},
 CH4:{name:'الميثان',formula:'CH₄',scale:78,atoms:[['C',0,0,0],['H',.63,.63,.63],['H',.63,-.63,-.63],['H',-.63,.63,-.63],['H',-.63,-.63,.63]],bonds:[[0,1],[0,2],[0,3],[0,4]]},
 NH3:{name:'الأمونيا',formula:'NH₃',scale:78,atoms:[['N',0,.4,0],['H',.94,-.15,0],['H',-.47,-.15,.81],['H',-.47,-.15,-.81]],bonds:[[0,1],[0,2],[0,3]]}
};
const COLORS={H:['#fff','#e8eef2','#aab6bf'],C:['#8a96a0','#454f58','#1d2328'],O:['#ff9d97','#e5322d','#8e1511'],N:['#9db6ff','#3566e8','#16308f']},RAD={H:.3,C:.42,O:.4,N:.4};
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
function mount(scope){
 if(!scope)return {destroy(){}};
 const header=scope.querySelector('.chem-book-header,.lesson-hero,.chemlab-shell-hero');
 if(!header||header.dataset.moleculeMounted)return {destroy(){}};
 const text=[...scope.querySelectorAll('.paper')].map(p=>p.textContent).join(' ').replace(/[₀-₉]/g,d=>'₀₁₂₃₄₅₆₇₈₉'.indexOf(d)).replace(/\s+/g,'');
 const available=Object.keys(M).filter(k=>text.includes(k));
 if(!available.length)return {destroy(){}};
 header.dataset.moleculeMounted='true';
 const panel=el('div','chemlab-molecule-panel'),lens=el('div','chemlab-lens'),canvas=el('canvas');
 canvas.width=600;canvas.height=600;canvas.tabIndex=0;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','نموذج جزيئي توضيحي: اسحب للتدوير أو استخدم أسهم لوحة المفاتيح');
 canvas.style.touchAction='pan-y';lens.append(canvas);panel.append(lens);
 const choices=el('div','chemlab-molecule-choices'),caption=el('p','chemlab-molecule-caption'),note=el('small','chemlab-molecule-note','تمثيل بنيوي توضيحي، وليس مقياساً لأحجام الذرات أو تجربة قياس.');
 caption.setAttribute('aria-live','polite');panel.append(choices,caption,note);
 const existing=header.querySelector('.chemlab-shell-art');
 if(existing)existing.replaceChildren(panel);
 else{const copy=el('div','chemlab-hero-copy');while(header.firstChild)copy.append(header.firstChild);header.append(copy,panel);header.classList.add('chemlab-live-hero');}
 const ctx=canvas.getContext('2d');if(!ctx)return {destroy(){panel.remove();delete header.dataset.moleculeMounted;}};
 let selected=available[0],ax=.35,ay=.6,drag=false,lx=0,ly=0,frame=0,playing=false,destroyed=false;
 const media=matchMedia('(prefers-reduced-motion:reduce)'),cleanups=[];
 const on=(target,type,fn)=>{target.addEventListener(type,fn);cleanups.push(()=>target.removeEventListener(type,fn));};
 function draw(){const m=M[selected],c=Math.cos,s=Math.sin;ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,300,300);const points=m.atoms.map(([e,x,y,z])=>{const x1=x*c(ay)+z*s(ay),z1=-x*s(ay)+z*c(ay);return {e,x:150+x1*m.scale,y:150+(y*c(ax)-z1*s(ax))*m.scale,z:y*s(ax)+z1*c(ax)}});const items=[...m.bonds.map(([i,j])=>({i,j,z:(points[i].z+points[j].z)/2})),...points.map(p=>({p,z:p.z}))].sort((a,b)=>a.z-b.z);for(const item of items){if(item.p){const p=item.p,r=Math.max(1,RAD[p.e]*m.scale*(1+p.z*.07)),g=ctx.createRadialGradient(p.x-r*.35,p.y-r*.35,r*.1,p.x,p.y,r),colors=COLORS[p.e];g.addColorStop(0,colors[0]);g.addColorStop(.35,colors[1]);g.addColorStop(1,colors[2]);ctx.fillStyle=g;ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fill();}else{ctx.strokeStyle='#8a9aa6';ctx.lineWidth=7;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(points[item.i].x,points[item.i].y);ctx.lineTo(points[item.j].x,points[item.j].y);ctx.stroke();}}}
 function select(key){selected=key;caption.replaceChildren(Object.assign(el('bdi'),{dir:'ltr',textContent:M[key].formula}),document.createTextNode(' · '+M[key].name));choices.querySelectorAll('[data-molecule]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.molecule===key)));draw();}
 for(const key of available){const b=el('button','btn');b.type='button';b.dataset.molecule=key;b.append(Object.assign(el('bdi'),{dir:'ltr',textContent:M[key].formula}));on(b,'click',()=>select(key));choices.append(b);}
 const play=el('button','btn','تدوير النموذج');play.type='button';play.setAttribute('aria-pressed','false');choices.append(play);
 function loop(){frame=0;if(!playing||destroyed||document.hidden||media.matches||!panel.isConnected)return;if(!drag)ay+=.008;draw();frame=requestAnimationFrame(loop);}
 function stop(){playing=false;cancelAnimationFrame(frame);frame=0;play.setAttribute('aria-pressed','false');play.textContent='تدوير النموذج';}
 on(play,'click',()=>{if(playing){stop();return;}if(media.matches){ay+=Math.PI/4;draw();return;}playing=true;play.setAttribute('aria-pressed','true');play.textContent='إيقاف التدوير';frame=requestAnimationFrame(loop);});
 on(canvas,'pointerdown',e=>{drag=true;lx=e.clientX;ly=e.clientY;canvas.setPointerCapture(e.pointerId);});
 on(canvas,'pointermove',e=>{if(!drag)return;ay+=(e.clientX-lx)*.012;ax+=(e.clientY-ly)*.012;lx=e.clientX;ly=e.clientY;draw();});
 on(canvas,'pointerup',()=>drag=false);on(canvas,'pointercancel',()=>drag=false);
 on(canvas,'keydown',e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();if(e.key==='ArrowLeft')ay-=.15;if(e.key==='ArrowRight')ay+=.15;if(e.key==='ArrowUp')ax-=.15;if(e.key==='ArrowDown')ax+=.15;draw();});
 on(document,'visibilitychange',()=>{cancelAnimationFrame(frame);frame=0;if(!document.hidden&&playing&&!media.matches)frame=requestAnimationFrame(loop);});
 if(media.addEventListener)on(media,'change',()=>{if(media.matches)stop();});
 select(selected);
 return {destroy(){destroyed=true;stop();cleanups.forEach(f=>f());panel.remove();delete header.dataset.moleculeMounted;}};
}
window.ChemLabHero={mount};
})();
