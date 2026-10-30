(()=>{const $=id=>document.getElementById(id),R=document.documentElement,RM=matchMedia('(prefers-reduced-motion:reduce)').matches;const dark=()=>R.dataset.theme==='dark';
// microscope: living cell
const cv=$("cv"),ctx=cv.getContext("2d");let kind="a",zoom=100,sel=-1,tgt=55,T=0;const OR=[];
const INFO={n:["النواة","تحتوي المادة الوراثية DNA وتتحكم في نشاط الخلية."],m:["الميتوكوندريا","تنتج الطاقة ATP بالتنفس الخلوي."],g:["جهاز غولجي","يعدّل البروتينات ويعبّئها ويرسلها خارج الخلية."],c:["البلاستيدة الخضراء","موقع البناء الضوئي وصنع الغذاء."],v:["الفجوة العصارية","تخزّن الماء والأملاح وتحافظ على انتفاخ الخلية."]};
const LAY={a:[["n",-.05,-.05,.34],["m",-.55,.4,.2],["m",.55,.42,.2],["m",.4,-.5,.2],["g",-.55,-.45,.2]],p:[["v",0,0,.5],["n",-.62,-.38,.22],["c",.6,-.5,.18],["c",.62,.45,.18],["c",-.6,.5,.18],["m",0,-.72,.14]]};
const RIB=Array.from({length:18},(_,i)=>[Math.cos(i*2.4)*(.35+(i*.37)%.6),Math.sin(i*2.4)*(.3+(i*.29)%.55)]);
const zk=()=>.6+(zoom-40)/360*.9;
function info(){$("mi").innerHTML=sel<0?"اضغط على أي عضية لتعرف وظيفتها.":`<b>${INFO[OR[sel].t][0]}</b>: ${INFO[OR[sel].t][1]}`}
function foc(){const d=Math.abs(+$("fc").value-tgt);cv.style.filter=`blur(${Math.min(9,d*.1).toFixed(1)}px)`;$("fs").textContent=d<5?"الصورة واضحة ✓":"غير واضحة"}
let playing=false,raf=0;function frame(){cancelAnimationFrame(raf);
  const col=getComputedStyle(R).getPropertyValue("--ch").trim()||"#c2255c",k=zk(),Rr=100*k,cx=150+Math.sin(T*.4)*5,cy=150+Math.cos(T*.33)*5,glow=dark();
  ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,300,300);ctx.shadowBlur=0;
  // membrane / wall
  ctx.beginPath();
  if(kind=="a"){for(let i=0;i<=90;i++){const a=i/90*6.2832,rr=1+.03*Math.sin(3*a+T)+.02*Math.sin(5*a-T*.8),x=cx+Math.cos(a)*Rr*1.05*rr,y=cy+Math.sin(a)*Rr*.9*rr;i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.closePath()}
  else{const w=Rr*2.1,h=Rr*1.75;ctx.roundRect?ctx.roundRect(cx-w/2,cy-h/2,w,h,26*k):ctx.rect(cx-w/2,cy-h/2,w,h)}
  ctx.globalAlpha=.2;ctx.fillStyle=col;ctx.fill();ctx.globalAlpha=1;ctx.strokeStyle=kind=="a"?col:"#37b24d";ctx.lineWidth=kind=="a"?3:7*k;if(glow){ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=12}ctx.stroke();ctx.shadowBlur=0;
  // ribosomes
  ctx.fillStyle=glow?"rgba(255,255,255,.7)":"rgba(40,60,55,.55)";RIB.forEach(([a,b])=>{ctx.beginPath();ctx.arc(cx+a*Rr*.95,cy+b*Rr*.8,2*k+.6,0,7);ctx.fill()});
  OR.length=0;
  LAY[kind].forEach(([t,ux,uy,ur],i)=>{
    const x=cx+ux*Rr+Math.sin(T*.7+i*1.7)*4*k,y=cy+uy*Rr+Math.cos(T*.6+i*2.1)*4*k,r=ur*Rr;OR.push({t,x,y,r:Math.max(14,r*(t=="m"?1.5:1.1))});
    ctx.save();ctx.translate(x,y);if(glow){ctx.shadowBlur=16}
    if(t=="n"){ctx.shadowColor="#9775fa";ctx.fillStyle="rgba(112,72,232,.6)";ctx.strokeStyle="#9775fa";ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(0,0,r,0,7);ctx.fill();ctx.stroke();ctx.fillStyle="#d0bfff";ctx.beginPath();ctx.arc(-r*.2,-r*.15,r*.3,0,7);ctx.fill()}
    if(t=="m"){ctx.rotate(i*1.1+T*.15);ctx.shadowColor="#f08c00";ctx.fillStyle="rgba(240,140,0,.8)";ctx.beginPath();ctx.ellipse(0,0,r*1.5,r*.8,0,0,7);ctx.fill();ctx.strokeStyle="rgba(255,255,255,.8)";ctx.lineWidth=1.6;ctx.beginPath();for(let j=-1;j<=1;j++){ctx.moveTo(j*r*.6,-r*.55);ctx.quadraticCurveTo(j*r*.6+r*.25,0,j*r*.6,r*.55)}ctx.stroke()}
    if(t=="g"){ctx.shadowColor="#e64980";ctx.strokeStyle="#e64980";ctx.lineWidth=5*k;ctx.lineCap="round";for(let j=-1;j<=1;j++){ctx.beginPath();ctx.arc(0,j*r*.55+r*.4,r,3.6,5.8);ctx.stroke()}}
    if(t=="c"){ctx.rotate(i);ctx.shadowColor="#51cf66";ctx.fillStyle="rgba(55,178,77,.85)";ctx.beginPath();ctx.ellipse(0,0,r*1.3,r*.8,0,0,7);ctx.fill();ctx.fillStyle="rgba(10,80,30,.55)";for(let j=-1;j<=1;j++)ctx.fillRect(j*r*.6-r*.12,-r*.45,r*.24,r*.9)}
    if(t=="v"){ctx.shadowColor="#74c0fc";ctx.fillStyle="rgba(116,192,252,.28)";ctx.strokeStyle="rgba(116,192,252,.8)";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(0,0,r*1.15,r*.95,0,0,7);ctx.fill();ctx.stroke()}
    if(i==sel){ctx.shadowBlur=14;ctx.shadowColor="#fff";ctx.strokeStyle="#fff";ctx.lineWidth=3;ctx.setLineDash([6,5]);ctx.beginPath();ctx.arc(0,0,OR[i].r+6,0,7);ctx.stroke();ctx.setLineDash([])}
    ctx.restore()});
  if(!RM)T+=.016;if(playing&&!RM)raf=requestAnimationFrame(frame)
}
cv.onpointerdown=e=>{const b=cv.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*300,y=(e.clientY-b.top)/b.height*300,h=OR.findIndex(o=>Math.hypot(o.x-x,o.y-y)<o.r);sel=h;info();frame()};
[["a","خلية حيوانية"],["p","خلية نباتية"]].forEach(([k,n],i)=>{const b=document.createElement("button");b.className="btn";b.type="button";b.textContent=n;b.setAttribute("aria-pressed",i==0);b.onclick=()=>{kind=k;sel=-1;info();frame();document.querySelectorAll("#kb .btn").forEach(x=>x.setAttribute("aria-pressed",x==b))};$("kb").append(b)});
[40,100,400].forEach(z=>{const b=document.createElement("button");b.className="btn";b.type="button";b.innerHTML=`<bdi>×${z}</bdi>`;b.setAttribute("aria-pressed",z==100);b.onclick=()=>{zoom=z;sel=-1;tgt=30+Math.random()*50;$("fc").value=Math.round(Math.random()*100);info();foc();frame();document.querySelectorAll("#zb .btn").forEach(x=>x.setAttribute("aria-pressed",x==b))};$("zb").append(b)});
$("fc").oninput=foc;tgt=55;info();foc();frame();


const motion=document.createElement('button');motion.type='button';motion.className='btn';motion.textContent='تحريك الخلية';motion.setAttribute('aria-pressed','false');$('kb').append(motion);motion.disabled=RM;motion.onclick=()=>{playing=!playing;motion.setAttribute('aria-pressed',String(playing));motion.textContent=playing?'إيقاف الحركة':'تحريك الخلية';cancelAnimationFrame(raf);frame()};
const keyboard=document.createElement('div');keyboard.className='microscope-hotspots';keyboard.setAttribute('role','group');keyboard.setAttribute('aria-label','عضيات المجهر');Object.entries(INFO).forEach(([k,[n,desc]])=>{const b=document.createElement('button');b.type='button';b.className='btn';b.textContent=n;b.onclick=()=>{const i=OR.findIndex(x=>x.t===k);if(i<0){$('mi').textContent=n+' غير ممثلة في الخلية المعروضة.';return}sel=i;info();frame()};keyboard.append(b)});$('mi').after(keyboard);new MutationObserver(()=>frame()).observe(R,{attributes:true,attributeFilter:['data-theme','data-ch']});cv.onkeydown=e=>{if(['ArrowRight','ArrowLeft','Enter',' '].includes(e.key)){e.preventDefault();sel=(sel+1)%OR.length;info();frame()}};

})();
