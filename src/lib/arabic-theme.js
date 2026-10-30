import css from './lesson-css/arabic.css?raw';

// Ordinary school blocks carry editable Arabic roles. Interactive checks retain
// their native block types and scoring; layout generation never evaluates text.
export const ARABIC_PARTS = [
  { role: 'hero', label: 'Lesson title', labelAr: 'عنوان الدرس', type: 'heading' },
  { role: 'intro', label: 'Learning goals', labelAr: 'أهداف الدرس', type: 'paragraph' },
  { role: 'section', label: 'Section heading', labelAr: 'عنوان القسم', type: 'heading' },
  { role: 'text', label: 'Explanation', labelAr: 'شرح', type: 'paragraph' },
  { role: 'rule', label: 'Grammar rule', labelAr: 'القاعدة النحوية', type: 'paragraph' },
  { role: 'example', label: 'Worked example', labelAr: 'مثال محلول', type: 'paragraph' },
  { role: 'parsing', label: 'Sentence analysis', labelAr: 'إعراب تفاعلي', type: 'paragraph' },
  { role: 'table', label: 'Grammar table', labelAr: 'جدول القواعد', type: 'paragraph' },
  { role: 'comparison', label: 'Compare sentences', labelAr: 'قارن الجمل', type: 'paragraph' },
  { role: 'formula', label: 'Rule formula', labelAr: 'تركيب القاعدة', type: 'paragraph' },
  { role: 'diagram', label: 'Grammar map', labelAr: 'خريطة نحوية', type: 'paragraph' },
  { role: 'experiment', label: 'Sentence experiment', labelAr: 'مختبر الجملة', type: 'paragraph' },
  { role: 'question', label: 'Question and answer', labelAr: 'سؤال وجواب', type: 'paragraph' },
  { role: 'notes', label: 'Common mistake / note', labelAr: 'خطأ شائع / ملاحظة', type: 'paragraph' },
  { role: 'summary', label: 'Lesson summary', labelAr: 'خلاصة الدرس', type: 'paragraph' },
  { role: 'construction', label: 'Build a sentence model', labelAr: 'بناء نموذج الجملة', type: 'paragraph' },
  { role: 'source', label: 'Source reference', labelAr: 'مرجع المصدر', type: 'paragraph' },
];
export const ARABIC_VISUAL_ROLES = ['table', 'comparison', 'formula', 'diagram', 'parsing', 'experiment', 'rule', 'construction'];
const textOf = b => (b.content || []).map(c => c.text || '').join('\n');
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const number = value => String(value).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
const marker = b => `<div data-block="${escape(b.id)}"></div>`;

export function makeArabicBlock(role, makeBlock) {
  const part = ARABIC_PARTS.find(p => p.role === role) || ARABIC_PARTS[3];
  const block = makeBlock(part.type);
  const previousRole = block.props?.arabicRole;
  block.props = { ...block.props, arabicRole: part.role };
  // Role switching preserves written text, IDs and shared data. Defaults fill
  // missing fields, rather than erasing a teacher's existing table or example.
  const defaults = { arabicTitle: part.labelAr };
  if (role === 'hero') Object.assign(defaults, {level:1, arabicBadge:'قواعد اللغة العربية', arabicSubtitle:'', arabicAuthor:''});
  if (role === 'section') defaults.level = 2;
  if (role === 'table') Object.assign(defaults, {tableColumns:['المثال','التحليل'],tableRows:[['','']]});
  if (role === 'comparison') defaults.visualCards = [{title:'قبل التغيير',text:''},{title:'بعد التغيير',text:''}];
  if (role === 'formula') defaults.formulaParts = ['', '+', '', '←', ''];
  if (role === 'diagram') defaults.diagramRelations = [{from:'',label:'',to:'',note:''}];
  if (role === 'parsing') defaults.arabicTokens = [{word:'',role:'',case:'',reason:''}];
  if (role === 'construction') defaults.arabicSentence = '';
  if (role === 'rule') defaults.arabicRecallTerms = [];
  if (role === 'experiment') defaults.arabicVariants = [{label:'الجملة الأصلية',sentence:'',observation:''},{label:'بعد التغيير',sentence:'',observation:''}];
  if (['intro','question','notes','summary'].includes(role)) defaults.arabicOpen = role !== 'question';
  for (const [key,value] of Object.entries(defaults)) if (block.props[key] === undefined || (key==='arabicTitle' && previousRole !== part.role && !block.props[key])) block.props[key] = value;
  if (role === 'hero') block.props.level = 1;
  if (role === 'section') block.props.level = 2;
  return block;
}

export function applyArabicTheme(content) {
  let heroFound=false;
  const blocks=(content.blocks || []).map(b => {
    if(b.props?.arabicRole){if(b.props.arabicRole==='hero')heroFound=true;return b;}
    if(b.type==='heading'){
      const role=!heroFound && (b.props?.level || 1)===1?'hero':'section';
      if(role==='hero')heroFound=true;
      return makeArabicBlock(role,()=>({...b,props:{...b.props}}));
    }
    return b.type==='paragraph'?{...b,props:{...b.props,arabicRole:'text'}}:b;
  });
  return syncArabicLayout({...content,blocks,layout:{...content.layout,theme:'arabic'}});
}

export function arabicFallbackText(block) {
  const p = block.props || {};
  switch (p.arabicRole) {
    case 'construction': return String(p.arabicSentence || '');
    case 'table': return [(p.tableColumns || []).join(' — '), ...(p.tableRows || []).map(r => r.join(' — '))].join('\n');
    case 'comparison': return (p.visualCards || []).map(v => [v.title,v.text].filter(Boolean).join(': ')).join('\n');
    case 'formula': return (p.formulaParts || []).join(' ');
    case 'diagram': return (p.diagramRelations || []).map(r => [r.from,r.label,r.to,r.note].filter(Boolean).join(' — ')).join('\n');
    case 'parsing': return (p.arabicTokens || []).map(t => [t.word,t.role,t.case,t.reason].filter(Boolean).join(' — ')).join('\n');
    case 'experiment': return (p.arabicVariants || []).map(v => [v.label,v.sentence,v.observation].filter(Boolean).join(' — ')).join('\n');
    default: return textOf(block);
  }
}

export function buildArabicLayout(blocks, previous = {}) {
 const parts=(blocks||[]).map(b=>{
  const p=b.props||{},role=p.arabicRole||'text',body=marker(b),title=escape(p.arabicTitle||'');
  if(role==='hero')return '<header class="ar-hero"><div class="ar-hero-inner"><span class="ar-badge">'+escape(p.arabicBadge||'قواعد اللغة العربية')+'</span>'+body+(p.arabicSubtitle?'<p class="ar-subtitle">'+escape(p.arabicSubtitle)+'</p>':'')+(p.arabicAuthor?'<p class="ar-author">'+escape(p.arabicAuthor)+'</p>':'')+'<div class="ar-hero-actions"><label class="ar-night-label" for="ar-reading-night"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 13.4A8.7 8.7 0 0 1 10.6 3.5 8.8 8.8 0 1 0 20.5 13.4Z"/></svg>القراءة الليلية</label></div></div></header>';
  if(role==='section')return '<div class="ar-section">'+body+'</div>';
  if(b.id==='objective')return '<div class="ar-objective">'+body+'</div>';
  if(role==='source')return '<details class="ar-source"><summary>مرجع الدرس</summary>'+body+'</details>';
  if(ARABIC_VISUAL_ROLES.includes(role))return body;
  if(['question','intro','notes','summary'].includes(role))return '<details class="ar-disclosure ar-'+role+'"'+(p.arabicOpen?' open':'')+'><summary>'+title+'</summary><div class="ar-answer">'+body+'</div></details>';
  if(role==='example')return '<section class="ar-box ar-example">'+(title?'<h3>'+title+'</h3>':'')+body+'</section>';
  if(b.type==='custom.flashcards'||b.type==='custom.writing')return '<details class="ar-disclosure ar-review"><summary>'+(b.type==='custom.flashcards'?'بطاقات المراجعة':'تطبيق كتابي')+'</summary><div class="ar-answer ar-practice">'+body+'</div></details>';
  if(b.type.startsWith('custom.')&&!['custom.callout','custom.image','custom.audio','custom.video'].includes(b.type))return '<section class="ar-practice">'+body+'</section>';
  return '<div class="ar-reading">'+body+'</div>';
 }).join('\n');
 const end=parts.indexOf('</header>');
 const wrapped=end<0?'<div class="ar-sheet">'+parts+'</div>':parts.slice(0,end+9)+'<div class="ar-sheet">'+parts.slice(end+9)+'</div>';
 return {...previous,theme:'arabic',html:'<article class="arabic-lesson" dir="rtl" lang="ar"><input class="ar-night" type="checkbox" id="ar-reading-night" aria-label="القراءة الليلية">'+wrapped+'</article>',css};
}

export function syncArabicLayout(content) {
  if (content?.layout?.theme !== 'arabic') return content;
  const blocks=(content.blocks || []).map(b => ARABIC_VISUAL_ROLES.includes(b.props?.arabicRole)
    ? {...b,content:[{type:'text',text:arabicFallbackText(b)}]} : b);
  const layout=buildArabicLayout(blocks,content.layout);
  // Keep locale copies aligned. Older clients may prefer i18n.ar over root.
  const i18n=content.i18n?.ar ? {...content.i18n,ar:{...content.i18n.ar,blocks,layout}} : content.i18n;
  return {...content,blocks,layout,...(i18n?{i18n}:{})};
}
