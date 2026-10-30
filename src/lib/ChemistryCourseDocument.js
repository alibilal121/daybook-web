import sourcePages from './chemlab-source-pages.json';
import data from './chemlab-approved-course.json';
import css from './lesson-css/chemlab-course.css?raw';
import extra from './lesson-css/chemlab-course-extra.css?raw';
import symbols from './chemlab-course-symbols.html?raw';
import quizMarkup from './chemlab-course-quiz.html?raw';
import labScript from './chemlab-labs.js?raw';
import courseScript from './chemlab-course-runtime.js?raw';
import {getChemistrySourceTemplate,chemistryBlockHtml,getChemistryLabTemplate} from './chemistry-theme';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const json=v=>JSON.stringify(v).replace(/</g,'\\u003c');
export const hasApprovedCourseLesson=id=>Boolean(data[id]);
export function buildChemistryCourseDocument(blocks,stored,lessonId,autoLabs=true,customTitle=''){
 const meta=data[lessonId];if(!meta)return '';
 const title=customTitle||meta.title,chapter=meta.chapter;
 const explicit=(blocks||[]).filter(b=>b.props?.chemistryRole==='experiment');
 const experiments=explicit.length?explicit.flatMap(b=>getChemistryLabTemplate(b.props.chemistryLabTemplate)?.experiments||[]):autoLabs?meta.experiments:[];
 const placed=new Set(),lab=(experiment)=>{placed.add(experiment.id);return '<section class="course-lab-slot" id="'+esc(experiment.id)+'" data-course-lab="'+esc(experiment.id)+'"></section>';};
 let body='';
 for(const block of blocks||[]){const p=block.props||{};
  if(p.chemistryRole==='sourcePage'){
   const page=Number(p.sourcePdfPage);
   const trustedTemplate=sourcePages[String(p.sourcePdfPage)]?.template;
   let source=trustedTemplate?trustedTemplate.replace(/@@CHEM_TEXT_(\d+)@@/g,(_,i)=>esc(p.chemistryTexts?.[Number(i)]?.text||'')):'<section class="card">'+(p.chemistryTexts||[]).map(t=>'<p>'+esc(t.text)+'</p>').join('')+'</section>';
   source+=chemistryAuditNotes(p);
   if(page===93)source=source.replace(/Q\s*(&gt;|&lt;|=)\s*K(<sub>c<\/sub>)/g,'<bdi dir="ltr">Q $1 K$2</bdi>');
   body+='<div class="rxn" aria-hidden="true"></div><section class="source-page" id="reading-'+page+'" data-reading-page="'+page+'"><div class="source-page-head"><span class="source-page-label">ص '+(page-1)+'</span></div>'+source+'<button class="btn source-reading-done" type="button" data-read="reading-'+page+'">أكملت قراءة هذا الجزء</button></section>';
   for(const e of experiments)if(!placed.has(e.id)&&Math.max(...e.pages)===page)body+=lab(e);
  }else if(p.chemistryRole==='experiment'){
   for(const e of getChemistryLabTemplate(p.chemistryLabTemplate)?.experiments||[])if(!placed.has(e.id))body+=lab(e);
  }else if(p.chemistryRole)body+=chemistryBlockHtml(block);
  else{const text=(block.content||[]).map(v=>v.text||'').join('');if(text)body+='<section class="card">'+(block.type==='heading'?'<h2>'+esc(text)+'</h2>':'<p>'+esc(text).replace(/\n/g,'<br>')+'</p>')+'</section>';}
 }
 for(const e of experiments)if(!placed.has(e.id))body+=lab(e);
 const symbol=['ΔH','Kc','pH','E°'][chapter-1];
 const header='<div id="amb" aria-hidden="true"></div>'+symbols+'<main class="wrap"><nav class="top" aria-label="أدوات الدرس"><span class="brand" dir="ltr"><b>Ch</b>emLab</span><span class="top-meta">الكيمياء · السادس العلمي</span><span class="sp"></span><button class="btn" id="mode" type="button">سبّورة</button></nav><header class="card hero"><div><span class="eyebrow">الفصل '+['الأول','الثاني','الثالث','الرابع'][chapter-1]+' · الجزء الأول</span><h1>'+esc(title)+'</h1><p class="muted">اقرأ الشرح، واتبع أمثلة الكتاب، ثم جرّب تطبيقات الدرس.</p><div class="rack" id="rack" role="group" aria-label="ألوان الفصول"></div><p class="rack-caption">ألوان الفصول الأربعة</p><div class="lesson-meta"><span class="pill">الدرس <bdi>'+chapter+'-'+Number(lessonId.split('-').pop())+'</bdi></span><span class="pill">مفاهيم وتطبيق</span></div></div><div><div class="lens course-model" id="course-model" role="img" aria-label="نموذج من مختبر هذا الدرس"></div><div class="chips"><button class="btn" id="hero-action" type="button">افتح مختبر الدرس</button></div><p class="hero-caption" id="hero-caption"></p></div></header><div class="rxn" aria-hidden="true"></div><section class="card lp"><div class="tile" aria-hidden="true"><i>'+chapter+'-'+Number(lessonId.split('-').pop())+'</i><b>'+symbol+'</b><small>الكيمياء</small></div><div><h2>'+esc(title)+'</h2><p class="muted">شرح الكتاب وأنشطة التطبيق</p></div></section><nav class="source-study-nav" id="study-nav" aria-label="أجزاء الدرس"></nav><div class="course-year-filters" id="year-filters" aria-label="تصفية التطبيقات حسب السنة"></div>';
 const pocket='<div class="rxn" aria-hidden="true"></div><details class="card course-formulas" id="course-formulas"><summary>جيب القوانين · استذكر معادلات هذا الدرس</summary><div id="formula-list"></div></details>';
 const config={...meta,title,experiments};
 const initial='<script>const initialStorage='+json(stored||{})+';window.lessonStorage={getItem:key=>initialStorage[key]??null,setItem:(key,value)=>{initialStorage[key]=String(value);parent.postMessage({type:"erydu:first-storage",key,value:String(value)},"*")}};window.courseConfig='+json(config)+';</script>';
 const scripts='<script>'+labScript.replace(/<\/script/gi,'<\\/script')+'</script><script>'+courseScript.replace(/<\/script/gi,'<\\/script')+'</script>';
 return '<!doctype html><html lang="ar" dir="rtl" data-ch="'+chapter+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>'+esc(title)+'</title>'+initial+'<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cairo:wght@500;700;900&family=Caveat:wght@600&display=swap"><style>'+css+'\n'+extra+'</style></head><body>'+header+body+pocket+quizMarkup+'<footer class="footer"><span><b>ChemLab</b> · الكيمياء · السادس العلمي</span><span>ص '+meta.pages.map(p=>p-1).join('، ')+'</span></footer></main>'+scripts+'</body></html>';
}

function chemistryAuditNotes(p){return (Array.isArray(p.chemistrySourceNotes)?p.chemistrySourceNotes:[]).map(n=>'<aside class="nb source-note" id="'+esc(n.id||'')+'"><div class="tab">'+esc(n.title||'تنبيه تدقيقي على المصدر')+'</div><p>'+esc(n.text||'')+'</p></aside>').join('');}
