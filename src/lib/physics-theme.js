import {renderPhysicsLabV2} from './physlab-labs-v2';
import labRuntime from './physlab-labs-runtime.js?raw';
import {physicsChapterHero} from './physlab-chapter-heroes';
import {renderPhysicsSource} from './physlab-source-renderer';
import css from './lesson-css/physlab.css?raw';
import extra from './lesson-css/physlab-extra.css?raw';
import symbols from './physlab-symbols.html?raw';
import runtime from './physlab-runtime.js?raw';
import first from './physlab-first.json';
import {PHYSICS_MODELS} from './physlab-models';
export const PHYSICS_PARTS=[['intro','عنوان الدرس'],['definition','تعريف'],['notes','ملاحظات'],['formula','قانون'],['question','سؤال وجواب متدرج'],['table','جدول مقارنة'],['diagram','رسم علمي'],['experiment','تجربة تفاعلية'],['labV2','مختبر موضوعي'],['quiz','سؤال اختبار'],['history','نافذة تاريخية']];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const asJson=v=>JSON.stringify(v).replace(/</g,'\\u003c');
const text=v=>esc(v).replace(/\n/g,'<br>');
const formula=v=>'<bdi dir="ltr" class="eq">'+esc(v)+'</bdi>';
const engineer='<svg class="eng-icon" width="92" height="110" role="img" aria-label="شخصية مختبر الفيزياء"><use href="#eng"/></svg>';
const model=(name,prefix)=>PHYSICS_MODELS[name].replace(/id="([^"]+)"/g,(_,id)=>'id="'+prefix+'-'+id+'"').replace(/url\(#([^\)]+)\)/g,(_,id)=>'url(#'+prefix+'-'+id+')');
export function syncPhysicsLayout(content){
 if(content?.layout?.theme!=='physlab')return content;
 return {...content,blocks:(content.blocks||[]).map(b=>b.props?.physicsRole?{...b,content:[{type:'text',text:String(b.props.text||b.props.title||'')}]}:b),layout:{...content.layout,html:'<div data-physlab="1"></div>',css:'',physicsChapter:Math.max(1,Math.min(4,Number(content.layout.physicsChapter)||1))}};
}
export function makePhysicsBlock(role,makeBlock){
 const block=makeBlock('paragraph');return {...block,content:[{type:'text',text:''}],props:{...block.props,physicsRole:role,title:'',text:'',...(role==='question'?{answer:[]}:{}),...(role==='table'?{headers:['',''],rows:[['','']]}:{}),...(role==='quiz'?{options:['','',''],answerIndex:0,explanation:''}:{}),...(role==='experiment'?{experiment:'conductor'}:{}),...(role==='diagram'?{diagram:'types'}:{})}};
}
export function createPhysicsFirstLesson(){return syncPhysicsLayout(JSON.parse(JSON.stringify(first)));}
function renderPiece(block,index,sourcePages={}){
 if(block.props?.physicsRole==='sourceItem')return renderPhysicsSource({...block.props,blockId:block.id},sourcePages,index);
 const p=block.props||{},role=p.physicsRole||'text',id='piece-'+index;
 const attrs=' class="piece" id="'+id+'" data-piece="'+esc(block.id||id)+'" data-role="'+esc(role)+'"';
 const page=Number(p.page),source=page?'<span class="source-page">ص '+(page-3)+'</span>':'';
 const head='<div class="piece-head"><h2>'+esc(p.title||'')+'</h2>'+source+'</div>';
 const done=role==='quiz'?'':'<button class="btn done-button" type="button" aria-pressed="false">أكملت هذا الجزء</button>';
 let body='';
 if(role==='chapterMap')body='<div class="chapter-links">'+(p.items||[]).map(item=>'<a class="card" href="/school/lessons/'+esc(item.id)+'"><b>'+esc(item.title)+'</b><small>ص '+esc((item.printedPages||[]).join('، '))+'</small></a>').join('')+'</div>';
 else if(role==='definition')body='<section class="cc"><span class="tag">تعريف</span><div><h3>'+esc(p.title)+'</h3><p>'+text(p.text)+'</p></div>'+engineer+'</section>';
 else if(role==='notes')body='<section class="haz"><span class="nt">'+esc(p.title||'ملاحظات')+'</span>'+(p.text?'<p>'+text(p.text)+'</p>':'')+(Array.isArray(p.items)?'<ol class="source-list">'+p.items.map(t=>'<li>'+text(t)+'</li>').join('')+'</ol>':'')+'</section>';
 else if(role==='formula')body='<div class="card formula-card">'+formula(p.formula)+'<p class="muted">'+text(p.text)+'</p></div>';
 else if(role==='question'){
  const answer=Array.isArray(p.answer)?p.answer:[];
  body='<section class="nb"><span class="tab">'+esc(p.year||'السؤال')+'</span>'+(p.years||[]).map(y=>'<span class="year-tag">'+esc(y)+'</span>').join('')+'<div class="q">'+esc(p.title)+'</div><div class="source-answer" hidden><b>الجواب</b>'+answer.map(t=>'<div class="answer-step" hidden>'+(/^[VQ][ =ₜ]/.test(t)?formula(t):text(t))+'</div>').join('')+'</div><button class="btn answer-button" type="button">أظهر الخطوة الأولى</button><div class="feedback" aria-live="polite"></div></section>';
 }
 else if(role==='table'){
  const cols=p.headers||[],rows=p.rows||[];
  body='<figure class="fig"><div class="compare-wrap"><table class="compare-table"><caption>'+esc(p.caption||p.title)+'</caption><thead><tr>'+cols.map(c=>'<th scope="col">'+text(c)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+cols.map((_,i)=>'<td>'+text(row[i]||'')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><div class="chips"><button class="btn recall-column" type="button" aria-pressed="false">أخفِ عمود الإجابة للاستذكار</button></div></figure>';
 }
 else if(role==='diagram'){
  body='<figure class="fig">'+model('types',id)+'<div class="chips type-tabs" role="group" aria-label="أشكال المتسعات"><button class="btn" type="button" data-shape="parallel" aria-pressed="true">صفيحتان</button><button class="btn" type="button" data-shape="cylinder" aria-pressed="false">أسطوانتان</button><button class="btn" type="button" data-shape="sphere" aria-pressed="false">كرتان</button></div><figcaption>إعادة رسم تعليمية للأشكال المذكورة في الكتاب</figcaption></figure><ol class="source-list">'+(p.items||[]).map(t=>'<li>'+text(t)+'</li>').join('')+'</ol>';
 }
 else if(role==='labV2')body=renderPhysicsLabV2(p.experiment,id);
 else if(role==='experiment'){
  const kind=p.experiment==='plates'?'plates':'conductor';
  body='<div class="card physics-lab" data-model="'+kind+'"><p>'+text(p.text)+'</p><div class="'+(kind==='conductor'?'scope':'fig')+'">'+model(kind,id)+'</div><div class="lab-controls"><label for="charge-'+index+'">'+(kind==='plates'?'مقدار الشحنة':'الشحنة النسبية')+'</label><input id="charge-'+index+'" class="charge" type="range" min="0" max="5" value="2" step="1"><bdi class="charge-value">2</bdi></div><div class="lab-readout" aria-live="polite"></div>'+(kind==='plates'?'<div class="chips"><button class="btn discharge" type="button">تفريغ المتسعة</button><button class="btn charge-again" type="button">شحن المتسعة</button></div><p class="feedback" aria-live="polite">اضغط على أحد أجزاء الرسم لمعرفة وظيفته.</p>':'<p class="lab-caption">المحوران نسبيان. لا يفترض النموذج قيمة عددية لجهد انهيار الهواء.</p>')+'</div>';
 }
 else if(role==='quiz'){
  body='<section class="card q-card" data-answer="'+Math.max(0,Math.min((p.options||[]).length-1,Number(p.answerIndex)||0))+'"><div class="q">'+text(p.title)+'</div><div class="opts">'+(p.options||[]).map((t,i)=>'<button class="opt" type="button" data-option="'+i+'">'+text(t)+'</button>').join('')+'</div><div class="feedback" aria-live="polite"></div><p class="quiz-reason" hidden>'+text(p.explanation)+'</p></section>';
 }
 else if(role==='history')body='<details class="card history"><summary>'+esc(p.title)+'</summary><p>'+text(p.text)+'</p></details>';
 else body='<section class="card">'+head+'<p>'+text(p.text||(block.content||[]).map(v=>v.text||'').join(''))+'</p></section>';
 return '<section'+attrs+'>'+(role!=='question'&&role!=='notes'&&role!=='definition'&&role!=='history'?head:'<div class="piece-head">'+source+'</div>')+body+done+'</section>';
}
export function buildPhysicsDocument(content,stored={},lessonId='preview',sourcePages={}){
 const blocks=content?.blocks||[],intro=blocks.find(b=>b.props?.physicsRole==='intro')?.props||{};
 const chapter=Math.max(1,Math.min(4,Number(content?.layout?.physicsChapter)||1));
 const title=intro.title||'مختبر الفيزياء',pieces=blocks.filter(b=>b.props?.physicsRole!=='intro');
 const source=content.physicsBook||{},key='erydu:physics:'+lessonId+':physlab-v1';
 const config={key,chapter,formulas:blocks.filter(b=>b.props?.formula).map(b=>b.props.formula)};
 const body=pieces.map((b,i)=>renderPiece(b,i,sourcePages)).join('');
 const gauge='<section class="card gauge piece"><h2>مؤشر تقدّمك</h2><svg viewBox="0 0 200 126" role="img" aria-label="مؤشر إكمال أجزاء الدرس"><path d="M20 100A80 80 0 0 1 180 100" fill="none" stroke="var(--line)" stroke-width="14" stroke-linecap="round"/><path id="gp" d="M20 100A80 80 0 0 1 180 100" fill="none" stroke="var(--ch)" stroke-width="14" stroke-linecap="round" stroke-dasharray="0 252"/><g id="nd" style="transform-origin:100px 100px"><path d="M100 100V36" stroke="var(--text)" stroke-width="4" stroke-linecap="round"/></g><circle cx="100" cy="100" r="8" fill="var(--text)"/><text id="gv" x="100" y="122" text-anchor="middle" font-size="16" font-weight="900" fill="var(--text)" style="direction:ltr">0%</text></svg><div class="progress-chips" id="progress-chips"></div><p class="completion" id="completion" role="status"></p><p class="muted" id="quiz-score" aria-live="polite"></p></section>';
 const html='<!doctype html><html lang="ar" dir="rtl" data-ch="'+chapter+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="color-scheme" content="light dark"><title>'+esc(title)+' · PhysLab</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cairo:wght@500;700;900&family=Caveat:wght@600&display=swap"><style>'+css+'\n'+extra+'</style><script>window.physicsConfig='+asJson(config)+';window.physicsInitialStorage='+asJson(stored)+';</script></head><body><a class="skip-link" href="#lesson-pieces">انتقل إلى محتوى الدرس</a><div id="amb" aria-hidden="true"></div><div class="progress-sticky" aria-hidden="true"><i id="reading-bar"></i></div>'+symbols+'<main class="wrap"><nav class="top" aria-label="أدوات الدرس"><span class="brand" dir="ltr"><b>Ph</b>ysLab</span><span class="top-meta">الفيزياء · السادس العلمي</span><span class="sp"></span><button class="btn" id="mode" type="button">الوضع الداكن</button></nav><header class="card hero"><div><span class="eyebrow">الفصل '+['الأول','الثاني','الثالث','الرابع'][chapter-1]+' · الجزء الأول</span><h1>'+esc(title)+'</h1><p class="muted">'+text(intro.text)+'</p><div class="chs" id="chs" role="group" aria-label="ألوان قنوات الفصول"></div><p class="muted">اقرأ السؤال، اكشف خطوات الجواب، ثم اختبر فهمك.</p></div><div class="scope">'+physicsChapterHero(chapter)+'<div class="rd">'+esc(intro.symbol||'Q')+' · '+esc(intro.unit||'')+'</div></div></header><div class="wv" aria-hidden="true"></div><section class="card lp"><div class="tile" aria-hidden="true"><i>CH'+chapter+'</i><b>'+esc(intro.symbol||'Q')+'</b><small>'+esc(intro.unit||'الفيزياء')+'</small></div><div><h3>'+esc(title)+'</h3><p class="muted">'+(source.printedPages?.length?'صفحات الكتاب '+source.printedPages.join('، '):'مفاهيم وتجارب وتطبيق')+'</p></div></section><nav class="study-nav" id="study-nav" aria-label="أجزاء الدرس"></nav><div id="lesson-pieces">'+body+'</div><div class="wv" aria-hidden="true"></div><details class="card pocket"><summary>جيب القوانين</summary>'+config.formulas.map(formula).join('')+'</details>'+gauge+'<footer class="footer"><span><b dir="ltr">PhysLab</b> · الفيزياء · السادس العلمي</span><span>'+(source.printedPages?.length?'ص '+source.printedPages.join('، '):'الجزء الأول')+'</span></footer></main><script>'+runtime.replace(/<\/script/gi,'<\\/script')+'</script><script>'+labRuntime.replace(/<\/script/gi,'<\\/script')+'</script></body></html>';
 const additions=content.layout?.physicsAdditions;
 let documentHtml=html;
 if(additions){documentHtml=documentHtml.replace('<div id="lesson-pieces">','<div id="lesson-pieces">'+(additions.html||''));documentHtml=documentHtml.replace('</head>','<style>'+(additions.css||'').replace(/<\/style/gi,'<\\/style')+'</style></head>').replace('</body>','<script>'+(additions.js||'').replace(/<\/script/gi,'<\\/script')+'</script></body>');}
 return '<!-- PDF pages: '+(source.pdfPages||[]).join(', ')+' -->\n'+documentHtml;
}
