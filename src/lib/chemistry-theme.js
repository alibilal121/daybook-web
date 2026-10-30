import sourcePages from './chemlab-source-pages.json';
import {APPROVED_CHEMLAB_SYMBOLS} from './chemlab-assets.js';
import chemLabCss from './lesson-css/chemlab.css?raw';
import chemLabData from './chemlab-labs-data.json';
export const CHEMLAB_CSS=chemLabCss;
const CHEMLAB_LIBRARY={...chemLabData,...Object.fromEntries(Object.values(chemLabData).flatMap(lesson=>lesson.experiments.map(experiment=>[experiment.id,{...lesson,experiments:[experiment]}])))};
export const getChemistryLabTemplate=id=>CHEMLAB_LIBRARY[id];
import sharedCss from './lesson-css/chemistry.css?raw';

export const CHEMISTRY_THEME = 'chemistry';
export const CHEMISTRY_GROUPS = [
 {id:'reading',labelAr:'بنية الدرس والقراءة'},
 {id:'explanation',labelAr:'الشرح والقواعد والملاحظات'},
 {id:'visual',labelAr:'الجداول والرسوم'},
 {id:'practice',labelAr:'الأمثلة والتدريب والمراجعة'},
];
export const CHEMISTRY_PARTS = [
 {role:'experiment',labelAr:'تجربة تفاعلية',type:'paragraph',group:'visual'},
 {role:'hero',labelAr:'عنوان الدرس',type:'heading',group:'reading'},
 {role:'intro',labelAr:'مقدمة وأهداف الدرس',type:'paragraph',group:'reading'},
 {role:'heading',labelAr:'عنوان القسم',type:'heading',group:'reading'},
 {role:'text',labelAr:'نص وشرح',type:'paragraph',group:'reading'},
 {role:'definition',labelAr:'تعريف علمي',type:'paragraph',group:'explanation'},
 {role:'note',labelAr:'ملاحظة أو تنبيه',type:'paragraph',group:'explanation'},
 {role:'formula',labelAr:'معادلة كيميائية',type:'paragraph',group:'explanation'},
 {role:'steps',labelAr:'خطوات الحل',type:'paragraph',group:'explanation'},
 {role:'table',labelAr:'جدول توضيحي',type:'paragraph',group:'visual'},
 {role:'comparison',labelAr:'جدول مقارنة',type:'paragraph',group:'visual'},
 {role:'diagram',labelAr:'مخطط علاقات',type:'paragraph',group:'visual'},
 {role:'image',labelAr:'شكل مع تعليق',type:'paragraph',group:'visual'},
 {role:'question',labelAr:'سؤال وجواب',type:'paragraph',group:'practice'},
 {role:'example',labelAr:'مثال محلول',type:'paragraph',group:'practice'},
 {role:'summary',labelAr:'خلاصة ومراجعة',type:'paragraph',group:'practice'},
];
const esc=value=>String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const SOURCE_COLORS={"#88298d": "--chem-accent-1", "#287688": "--chem-accent-2", "#698b32": "--chem-accent-3", "#8c2935": "--chem-accent-4", "#dab1d5": "--chem-tint-1", "#d8ecef": "--chem-tint-2", "#e5edce": "--chem-tint-3", "#f0d9dc": "--chem-tint-4"};
const sourceCss=css=>String(css||'').replace(/#(?:88298d|287688|698b32|8c2935|dab1d5|d8ecef|e5edce|f0d9dc)\b/gi,color=>SOURCE_COLORS[color.toLowerCase()].includes('accent')?'var(--chem-accent)':'var(--chem-tint)');
// Imported source declarations must follow the app theme too. Keep their light
// colors, while giving each ink/fill/border a readable dark counterpart.
function adaptiveCss(css){
 css=css.replace(/([^{}]+)\{([^{}]+)\}/g,(rule,selector,body)=>{
  if(/background(?:-color)?\s*:\s*var\(--chem-accent\)/.test(body))return selector+'{'+body.replace(/(^|;)\s*color\s*:\s*(?:white|#fff(?:fff)?)\b/gi,'$1color:var(--chem-surface)')+'}';
  return rule;
 });
 const tokens=new Map();
 const result=css.replace(/((?:[\w-]*color|background(?:-color)?|border(?:-[\w-]+)?|fill|stroke))\s*:\s*([^;}]+)/gi,(all,property,value)=>{
  const kind=/^(?:background|fill)/i.test(property)?'fill':/^border/i.test(property)?'line':'ink';
  return property+':'+value.replace(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi,hex=>{
   const full=hex.length===4?'#'+hex.slice(1).split('').map(c=>c+c).join(''):hex;
   const key='--chem-source-'+kind+'-'+full.slice(1).toLowerCase();
   const rgb=[1,3,5].map(i=>parseInt(full.slice(i,i+2),16));
   const lum=rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
   const target=kind==='fill'?(lum>100?'color-mix(in srgb,'+full+' 12%,#19212d)':'color-mix(in srgb,'+full+' 50%,#19212d)'):kind==='line'?'color-mix(in srgb,'+full+' 35%,#93a1b5)':lum>200?full:'color-mix(in srgb,'+full+' 35%,#f3f5fa)';
   tokens.set(key,target);return 'var('+key+','+hex+')';
  });
 });
 return result+'\n.dark .chem-book,[data-theme="dark"] .chem-book{'+[...tokens].map(([k,v])=>k+':'+v).join(';')+'}';
}
const lines=value=>esc(value).replace(/\n/g,'<br>');
export function makeChemistryBlock(role,makeBlock){
 const part=CHEMISTRY_PARTS.find(p=>p.role===role)||CHEMISTRY_PARTS.find(p=>p.role==='text');
 const block=makeBlock(part.type);
 block.props={...block.props,chemistryRole:part.role,chemistryTitle:part.labelAr,chemistryAnswer:''};
 if(['table','comparison'].includes(role))Object.assign(block.props,{chemistryColumns:role==='table'?['المصطلح','التوضيح']:['وجه المقارنة','الأول','الثاني'],chemistryRows:role==='table'?[['','']]:[['','','']]});
 if(role==='experiment')Object.assign(block.props,{chemistryLabTemplate:'lesson-g12-chem-1-1-04-lab-1',chemistryTitle:'تجربة تفاعلية'});
 if(role==='heading')block.props.level=2;
 if(role==='hero')block.props.level=1;
 if(role==='image')Object.assign(block.props,{chemistryImageUrl:'',chemistryImageAlt:''});
 if(role==='diagram')Object.assign(block.props,{chemistryRelations:[{from:'',label:'',to:''}]});
 if(['question','example'].includes(role))Object.assign(block.props,{chemistryExam:'',chemistryCollapsible:false});
 if(role==='note')block.props.chemistryTone='note';
 return block;
}
export function getChemistrySourceTemplate(props={}){
 if(props.chemistrySemanticTemplate)return props.chemistrySemanticTemplate;
 const page=sourcePages[String(props.sourcePdfPage)];
 return page&&page.originalTemplate===props.chemistryTemplate?page.template:String(props.chemistryTemplate||'');
}
export function chemistryBlockHtml(block){
 const p=block.props||{},role=p.chemistryRole,text=(block.content||[]).map(c=>c.text||'').join('');
 if(role==='experiment'){const id=p.chemistryLabTemplate;return '<section class="card"><h3>'+esc(p.chemistryTitle||'تجربة تفاعلية')+'</h3>'+(text?'<p>'+lines(text)+'</p>':'')+(CHEMLAB_LIBRARY[id]?'<div data-chemlab-lesson="'+esc(id)+'"></div>':'<p>اختر قالب التجربة من محرر الكيمياء.</p>')+'</section>';}
 if(role==='sourcePage')return '<section class="source-page approved-content" data-source-page="'+esc(p.sourcePdfPage)+'"><div class="source-page-label">ص '+esc(Number(p.sourcePdfPage)-1)+'</div>'+getChemistrySourceTemplate(p).replace(/@@CHEM_TEXT_(\d+)@@/g,(_,i)=>esc(p.chemistryTexts?.[Number(i)]?.text||''))+chemistryAuditNotes(p)+'</section>';
 if(['table','comparison'].includes(role))return '<section class="fig"><h3>'+esc(p.chemistryTitle)+'</h3><div class="chem-table-scroll"><table class="compare-table"><thead><tr>'+(p.chemistryColumns||[]).map(v=>'<th>'+lines(v)+'</th>').join('')+'</tr></thead><tbody>'+(p.chemistryRows||[]).map(row=>'<tr>'+(p.chemistryColumns||[]).map((_,i)=>'<td>'+lines(row[i])+'</td>').join('')+'</tr>').join('')+'</tbody></table></div></section>';
 if(role==='hero')return '<header class="card hero"><small>الكيمياء</small><h1>'+lines(text)+'</h1></header>';
 if(role==='heading')return '<h2 class="section-heading">'+lines(text)+'</h2>';
 if(['question','example'].includes(role)){
  const title='<h3>'+esc(p.chemistryTitle||(role==='example'?'مثال محلول':'سؤال'))+(p.chemistryExam?'<small class="year-tag">'+esc(p.chemistryExam)+'</small>':'')+'</h3><p>'+lines(text)+'</p>';
  const answer='<div class="source-answer"><strong>'+(role==='example'?'الحل':'الجواب')+'</strong><p>'+lines(p.chemistryAnswer)+'</p></div>';
  return p.chemistryCollapsible?'<details class="nb"><summary>'+title+'</summary>'+answer+'</details>':'<section class="nb">'+title+answer+'</section>';
 }
 if(role==='formula')return '<section class="card"><h3>'+esc(p.chemistryTitle||'المعادلة')+'</h3><div class="eq" dir="ltr">'+lines(text)+'</div></section>';
 if(role==='note')return '<aside class="label'+(p.chemistryTone==='warning'?' chem-warning':'')+'"><h3>'+esc(p.chemistryTitle||'ملاحظة')+'</h3><p>'+lines(text)+'</p></aside>';
 if(['intro','definition','summary'].includes(role))return '<section class="card '+role+'"><h3>'+esc(p.chemistryTitle)+'</h3><p>'+lines(text)+'</p></section>';
 if(role==='steps')return '<section class="card"><h3>'+esc(p.chemistryTitle||'خطوات الحل')+'</h3><ol class="chem-steps">'+text.split('\n').filter(v=>v.trim()).map(v=>'<li>'+lines(v)+'</li>').join('')+'</ol></section>';
 if(role==='diagram')return '<section class="card"><h3>'+esc(p.chemistryTitle)+'</h3><div class="chem-relations">'+(p.chemistryRelations||[]).map(r=>'<div class="chem-relation"><strong>'+lines(r.from)+'</strong><span>'+lines(r.label)+' ←</span><strong>'+lines(r.to)+'</strong></div>').join('')+'</div></section>';
 if(role==='image')return '<figure class="fig"><svg class="prof" viewBox="0 0 100 120" role="img" aria-label="الأستاذ المرشد"><use href="#prof"></use></svg><figcaption>'+lines(p.chemistryTitle)+' '+lines(text)+'</figcaption></figure>';
 if(role==='text')return '<section class="card text"><p>'+lines(text)+'</p></section>';
 return '<div data-block="'+esc(block.id)+'"></div>';
}
export function syncChemistryLayout(content){
 if(!['chemistry','chemistry-g12-2027'].includes(content?.layout?.theme))return content;
 // Legacy imports stay intact until the explicit source-page migration runs.
 if(content.layout.theme==='chemistry-g12-2027')return content;
 const blocks=(content.blocks||[]).map(b=>{
  let p=b.props||{};let text;
  if(Number(p.sourcePdfPage)===93&&p.chemistryRole==='sourcePage'){const texts=(p.chemistryTexts||[]).map((t,i)=>i===15&&t.text==='2) إذا كانت قيمة Q < K'?{...t,text:'2) إذا كانت قيمة Q > K'}:i===18&&t.text==='3) إذا كانت قيمة Q > K'?{...t,text:'3) إذا كانت قيمة Q < K'}:t);p={...p,chemistryTexts:texts};b={...b,props:p};}
  if(p.chemistryRole==='sourcePage')text=(p.chemistryTexts||[]).map(v=>v.text).join(' ');
  if(['table','comparison'].includes(p.chemistryRole))text=[(p.chemistryColumns||[]).join(' — '),...(p.chemistryRows||[]).map(r=>r.join(' — '))].join('\n');
  if(p.chemistryRole==='diagram')text=(p.chemistryRelations||[]).map(r=>[r.from,r.label,r.to].join(' — ')).join('\n');
  return text===undefined?b:{...b,content:[{type:'text',text}]};
 });
 const chapter=[1,2,3,4].includes(Number(content.layout.chemistryChapter))?Number(content.layout.chemistryChapter):1;
 const title=content.layout.chemistryTitle||['علم الثرموداينميك','الاتزان الكيميائي','الاتزان الأيوني','الكيمياء الكهربائية'][chapter-1];
 const sourcePages=blocks.filter(b=>b.props?.chemistryRole==='sourcePage').map(b=>Number(b.props.sourcePdfPage)).sort((a,b)=>a-b);
 const sourceMap={"4,5": "lesson-g12-chem-1-1-01", "6": "lesson-g12-chem-1-1-02", "7": "lesson-g12-chem-1-1-03", "8,9,10": "lesson-g12-chem-1-1-04", "11": "lesson-g12-chem-1-1-05", "12": "lesson-g12-chem-1-1-06", "13,14": "lesson-g12-chem-1-1-07", "15": "lesson-g12-chem-1-1-08", "16,17": "lesson-g12-chem-1-1-09", "18": "lesson-g12-chem-1-1-10", "19": "lesson-g12-chem-1-1-11", "20,21,22,23,24,25,26,27,28,29": "lesson-g12-chem-1-1-12", "30,31,32,33,34,35,36,37,38,39": "lesson-g12-chem-1-1-13", "40": "lesson-g12-chem-1-1-14", "41,42,43,44,45,46": "lesson-g12-chem-1-1-15", "47,48,49,50,51,52,53,54,55,56,57,58,59,60,61": "lesson-g12-chem-1-1-16", "62,63": "lesson-g12-chem-1-1-17", "64,65": "lesson-g12-chem-1-2-01", "66": "lesson-g12-chem-1-2-02", "67": "lesson-g12-chem-1-2-03", "68,69,70,71,72": "lesson-g12-chem-1-2-04", "73,74,75,76,77,78,79,80": "lesson-g12-chem-1-2-05", "81,82,83,84,85,86": "lesson-g12-chem-1-2-06", "87,88,89,90,91,92": "lesson-g12-chem-1-2-07", "93,94,95": "lesson-g12-chem-1-2-08", "96,97,98": "lesson-g12-chem-1-2-09", "99,100,101": "lesson-g12-chem-1-2-10", "102,103,104,105,106,107,108,109": "lesson-g12-chem-1-2-11", "110,111,112": "lesson-g12-chem-1-2-12", "113,114,115,116,117,118,119": "lesson-g12-chem-1-3-01", "120,121,122,123,124,125,126,127,128": "lesson-g12-chem-1-3-02", "129,130,131": "lesson-g12-chem-1-3-03", "132,133,134,135,136,137,138": "lesson-g12-chem-1-3-04", "139,140,141,142,143,144,145,146,147": "lesson-g12-chem-1-3-05", "148,149,150,151,152,153": "lesson-g12-chem-1-3-06", "154,155,156,157,158,159,160,161,162,163,164,165,166": "lesson-g12-chem-1-3-07", "167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183": "lesson-g12-chem-1-3-08", "184,185,186,187,188": "lesson-g12-chem-1-3-09", "189,190,191,192,193,194": "lesson-g12-chem-1-4-01", "195,196,197": "lesson-g12-chem-1-4-02", "198,199,200,201": "lesson-g12-chem-1-4-03", "202": "lesson-g12-chem-1-4-04", "203,204": "lesson-g12-chem-1-4-05", "205,206,207,208,209,210,211,212,213,214,215,216,217,218,219,220,221": "lesson-g12-chem-1-4-06", "222,223,224,225,226,227,228,229,230,231,232,233,234,235,236,237,238": "lesson-g12-chem-1-4-07", "239,240,241": "lesson-g12-chem-1-4-08", "242,243,244,245,246,247,248,249,250,251": "lesson-g12-chem-1-4-09", "252,253": "lesson-g12-chem-1-4-10"};
 const isSourceBook=content.sourceBook?.pdfSha256==='148b61f9afea61baf8620ee3a54d741b4d56371827d2adc53c29028adcb3172d';
 const labId=content.layout.chemistryLabTemplate||(isSourceBook?sourceMap[sourcePages.join(',')]:undefined);
 const autoLabs=content.layout.chemistryExperiments!==false&&!blocks.some(b=>b.props?.chemistryRole==='experiment')&&chemLabData[labId]?'<section class="card"><h2>مختبر الدرس</h2><div data-chemlab-lesson="'+esc(labId)+'"></div></section>':'';
 if(isSourceBook&&["lesson-g12-chem-1-1-04", "lesson-g12-chem-1-1-05", "lesson-g12-chem-1-1-06", "lesson-g12-chem-1-1-07", "lesson-g12-chem-1-1-08", "lesson-g12-chem-1-1-09", "lesson-g12-chem-1-1-10", "lesson-g12-chem-1-1-11", "lesson-g12-chem-1-1-12", "lesson-g12-chem-1-1-13", "lesson-g12-chem-1-1-14", "lesson-g12-chem-1-1-15", "lesson-g12-chem-1-1-16", "lesson-g12-chem-1-1-17", "lesson-g12-chem-1-2-01", "lesson-g12-chem-1-2-02", "lesson-g12-chem-1-2-03", "lesson-g12-chem-1-2-04", "lesson-g12-chem-1-2-05", "lesson-g12-chem-1-2-06", "lesson-g12-chem-1-2-07", "lesson-g12-chem-1-2-08", "lesson-g12-chem-1-2-09", "lesson-g12-chem-1-2-10", "lesson-g12-chem-1-2-11", "lesson-g12-chem-1-2-12", "lesson-g12-chem-1-3-01", "lesson-g12-chem-1-3-02", "lesson-g12-chem-1-3-03", "lesson-g12-chem-1-3-04", "lesson-g12-chem-1-3-05", "lesson-g12-chem-1-3-06", "lesson-g12-chem-1-3-07", "lesson-g12-chem-1-3-08", "lesson-g12-chem-1-3-09", "lesson-g12-chem-1-4-01", "lesson-g12-chem-1-4-02", "lesson-g12-chem-1-4-03", "lesson-g12-chem-1-4-04", "lesson-g12-chem-1-4-05", "lesson-g12-chem-1-4-06", "lesson-g12-chem-1-4-07", "lesson-g12-chem-1-4-08", "lesson-g12-chem-1-4-09", "lesson-g12-chem-1-4-10"].includes(labId))return {...content,blocks,layout:{...content.layout,themeVersion:6,html:'<div data-approved-chemistry-course="'+labId+'" data-labs="'+(content.layout.chemistryExperiments!==false?'1':'0')+'" data-title="'+esc(title)+'"></div>',css:'.approved-chemistry-course{width:100%;}'}};
 if(isSourceBook&&['lesson-g12-chem-1-1-02','lesson-g12-chem-1-1-03'].includes(labId))return {...content,blocks,layout:{...content.layout,themeVersion:5,html:'<div data-approved-chemistry-lesson="'+labId+'"></div>',css:'.approved-chemistry-lesson{width:100%;}'}};
 if(isSourceBook&&labId==='lesson-g12-chem-1-1-01')return {...content,blocks,layout:{...content.layout,themeVersion:5,html:'<div data-approved-chemistry-first="1"></div>',css:'.approved-chemistry-first{width:100%;}'}};
 const lessonId=labId||sourcePages.join('-');
 const tubes=[1,2,3,4].map(n=>'<button class="tube" type="button" aria-label="لون الفصل '+n+'" aria-pressed="'+(n===chapter)+'"><span class="gl"><span class="lq" data-tube="'+n+'"></span><b>'+n+'</b></span></button>').join('');
 const header='<div class="top"><div class="brand"><b>Chem</b>الكيمياء</div><span class="sp"></span><span class="muted">السادس العلمي · الجزء الأول</span></div><header class="card hero"><div><h1>'+esc(title)+'</h1><p class="muted">الكيمياء · الفصل '+['الأول','الثاني','الثالث','الرابع'][chapter-1]+'</p><div class="rack">'+tubes+'</div></div><div class="lens"><canvas class="chemlab-approved-canvas" width="560" height="560" tabindex="0" role="img" aria-label="نموذج علمي تفاعلي"></canvas></div></header><div class="rxn" aria-hidden="true"></div><div class="lp"><div class="tile"><i>'+chapter+'</i><b>'+['ΔH','Kc','pH','E°'][chapter-1]+'</b><small>الكيمياء</small></div><h2>'+esc(title)+'</h2></div>';
 return {...content,blocks,layout:{...content.layout,theme:'chemistry',themeVersion:4,html:'<div class="chem-book chem-lab-theme chemlab-approved" data-ch="'+chapter+'" data-lesson-id="'+esc(lessonId)+'" dir="rtl">'+APPROVED_CHEMLAB_SYMBOLS+'<div class="wrap">'+header+blocks.map(chemistryBlockHtml).join('\n')+autoLabs+'<footer class="source-page-label">الكيمياء · السادس العلمي · الجزء الأول</footer></div></div>',css:'.chem-book.chemlab-approved{min-width:0;width:100%;max-width:100%;} .chem-book.chemlab-approved [hidden]{display:none!important;} '}};
}

function chemistryAuditNotes(p){return (Array.isArray(p.chemistrySourceNotes)?p.chemistrySourceNotes:[]).map(n=>'<aside class="nb source-note" id="'+esc(n.id||'')+'"><div class="tab">'+esc(n.title||'تنبيه تدقيقي على المصدر')+'</div><p>'+esc(n.text||'')+'</p></aside>').join('');}
