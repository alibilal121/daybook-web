const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function vector(v,kind='math',label=''){
 if(!v||!Array.isArray(v.paths)||v.paths.length>20000)return '';
 const h=Math.max(1,Math.min(10000,Number(v.height)||1)),w=Math.max(1,Math.min(10000,Number(v.width)||1)),ratio=w/h;
 const em=kind==='figure'?0:Math.max(1.4,Math.min(14,h/34));
 const geometry=v.paths.map(row=>{if(!Array.isArray(row)||typeof row[0]!=='string'||row[0].length>200000||! /^[MmLlHhVvCcSsQqTtAaZz0-9eE.,+\-\s]+$/.test(row[0]))return '';const x=Number(row[1]),y=Number(row[2]);if(!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)>100000||Math.abs(y)>100000)return '';return '<path fill="currentColor" d="'+row[0]+'" transform="translate('+x+','+y+')"/>'}).join('');
 const style=kind==='figure'?'width:100%;height:auto;max-width:800px':'height:'+em+'em;width:'+Math.round(ratio*em*100)/100+'em;max-width:none';
 return '<div class="source-'+kind+'"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+esc(label)+'" style="'+style+'">'+geometry+'</svg></div>';
}

function cellText(v){return String(v).split('\n').map(t=>/[A-Za-z=∝ΔΦε₀₁₂₃]/.test(t)&&t.replace(/[A-Za-z0-9\s_+=∝ΔΦε₀₁₂₃⁻¹²µ·/().,±−ℓ√θω≥]/g,'').length<8?'<bdi dir="ltr">'+esc(t)+'</bdi>':esc(t)).join('<br>')}
function circuit(kind){if(!['series','parallel'].includes(kind))return '';const wire=kind==='series'?'M30 130V30H90M112 30H180M202 30H290V130H168M155 130H30':'M30 130V30H145M165 30H290V130H168M155 130H30M30 75H145M165 75H290';const plates=kind==='series'?'M95 15V45M107 15V45M185 15V45M197 15V45':'M149 15V45M161 15V45M149 60V90M161 60V90';return '<svg viewBox="0 0 320 180" role="img" aria-label="مخطط ربط المتسعات" style="width:100%;height:auto;direction:ltr"><g fill="none" stroke="currentColor" stroke-width="3"><path d="'+wire+'"/><path d="'+plates+'"/><path d="M155 120V140M168 110V150"/></g><g fill="currentColor" font-size="16" text-anchor="middle"><text x="161" y="172">ΔV</text><text x="183" y="126">+</text><text x="140" y="126">−</text></g></svg>'}
export function physicsSourceTexts(item){return [item.title||'',...(item.parts||[]).map(p=>p.text||'')];}
export function renderPhysicsSource(p,registry,index){
 const page=registry[String(p.sourcePdfPage)],item=page?.items?.find(i=>i.id===p.sourceItemId);
 if(!item)return '<section class="card"><p>تعذر تحميل صفحة الدرس. أعد فتح الدرس.</p></section>';
 const original=physicsSourceTexts(item),values=original.map((v,i)=>p.sourceEdits?.[String(i)]??p.sourceTexts?.[i]??v),title=values[0]||item.title;
 const changed=i=>values[i]!=null&&values[i]!==([item.title,...(item.parts||[]).map(t=>t.text||'')][i]);
 const heading='<div class="piece-head"><h2>'+esc(title)+'</h2><span class="source-page">ص '+(item.page-3)+'</span></div>';
 let body='';
 if(item.kind==='table'){
  const rows=item.cells||[],edited=p.tableTexts||[],defaultText=rows.map(r=>r.map(c=>c.text));
  body='<figure class="fig"><div class="compare-wrap"><table class="compare-table source-table"><caption>'+esc(p.caption||title||'جدول الكتاب')+'</caption><tbody>'+rows.map((row,r)=>'<tr>'+row.slice().reverse().map((cell,rev)=>{const c=row.length-1-rev,override=p.tableEdits?.[r+','+c]??edited[r]?.[c],manual=r===0&&item.headers?.[c];return '<'+(r===0||cell.heading?'th':'td')+'>'+ (override!=null&&override!==defaultText[r][c]?cellText(override):manual?cellText(manual):cell.diagram?circuit(cell.diagram):cell.visual?vector(cell.visual,'cell',cell.text):cellText(cell.text))+'</'+(r===0||cell.heading?'th':'td')+'>'}).join('')+'</tr>').join('')+'</tbody></table></div>'+(item.correction?'<p class="source-correction">'+esc(item.correction)+'</p>':'')+'<button class="btn recall-column" type="button" aria-pressed="false">أخفِ عمود الإجابة للاستذكار</button></figure>';
 }else{
  let paragraphs=[];const flush=()=>{if(paragraphs.length){body+='<p>'+paragraphs.join(' ')+'</p>';paragraphs=[];}};
  (item.parts||[]).forEach((part,i)=>{const text=values[i+1]??part.text;
   if(part.kind==='text'){paragraphs.push(esc(text));return}flush();if(changed(i+1)){body+='<bdi dir="ltr" class="eq">'+esc(text)+'</bdi>';return;}
   body+=vector(part.visual,part.kind,part.kind==='figure'?'رسم من الكتاب ص '+(item.page-3):text);
  });flush();
  if(!body)body='<p class="muted">تدريب من الكتاب.</p>';
 }
 let titleArt=esc(title);if(!changed(0)&&item.titleParts?.length&&item.titleVisuals?.length){let n=0;titleArt=item.titleParts.map(p=>p.math?vector(item.titleVisuals[n++],'math',p.text):'<p>'+esc(p.text)+'</p>').join('');}
 const question=item.kind==='question',notes=item.kind==='notes',noteLabel=/^خطوات/.test(title)?'خطوات العمل':/^[اأ]دوات/.test(title)?'أدوات النشاط':/^الاستنتاج/.test(title)?'الاستنتاج':/^قوانين/.test(title)?'قوانين':'ملاحظات';
 const art=question?'<section class="nb"><span class="tab">سؤال الكتاب</span><div class="q">'+titleArt+'</div>'+'<div class="source-answer" hidden>'+body+'</div><button class="btn source-reveal" type="button">أظهر جواب الكتاب</button></section>':notes?'<section class="haz"><span class="nt">'+noteLabel+'</span><h3>'+esc(title)+'</h3>'+body+'</section>':'<section class="card source-reading">'+body+'</section>';
 return '<section class="piece" id="piece-'+index+'" data-piece="'+esc(p.blockId||item.id)+'" data-role="sourceItem">'+(question||notes?'<div class="piece-head"><span class="source-page">ص '+(item.page-3)+'</span></div>':heading)+art+'<button class="btn done-button" type="button" aria-pressed="false">أكملت هذا الجزء</button></section>';
}
