import css from './lesson-css/islamic.css?raw';

export const ISLAMIC_PARTS = [
  { role: 'hero', label: 'Lesson title', labelAr: 'عنوان الدرس', type: 'heading' },
  { role: 'intro', label: 'Introduction', labelAr: 'مقدمة', type: 'paragraph' },
  { role: 'section', label: 'Section heading', labelAr: 'عنوان القسم', type: 'heading' },
  { role: 'text', label: 'Text', labelAr: 'نص', type: 'paragraph' },
  { role: 'verse', label: 'Quran verse', labelAr: 'آية قرآنية', type: 'paragraph' },
  { role: 'qaGroup', label: 'Question with answer blocks', labelAr: 'سؤال مع بلوكات الإجابة', type: 'paragraph' },
  { role: 'question', label: 'Question and answer', labelAr: 'سؤال وجواب', type: 'paragraph' },
  { role: 'notes', label: 'Golden notes', labelAr: 'ملاحظات ذهبية', type: 'paragraph' },
  { role: 'table', label: 'Explanation table', labelAr: 'جدول توضيحي', type: 'paragraph' },
  { role: 'comparison', label: 'Comparison examples', labelAr: 'أمثلة مقارنة', type: 'paragraph' },
  { role: 'formula', label: 'Rule formula', labelAr: 'قاعدة توضيحية', type: 'paragraph' },
  { role: 'callout', label: 'Note / definition / homework', labelAr: 'ملاحظة / تعريف / واجب', type: 'paragraph' },
  { role: 'diagram', label: 'Relationship diagram', labelAr: 'مخطط العلاقات', type: 'paragraph' },
  { role: 'summary', label: 'Summary', labelAr: 'خلاصة', type: 'paragraph' },
];

const escape = (value) => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const number = value => String(value).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
const ornament = `<svg class="orn" viewBox="0 0 80 80" aria-hidden="true"><polygon points="40,4 49.2,17.8 65.5,14.5 62.2,30.8 76,40 62.2,49.2 65.5,65.5 49.2,62.2 40,76 30.8,62.2 14.5,65.5 17.8,49.2 4,40 17.8,30.8 14.5,14.5 30.8,17.8" fill="#c9a44c" stroke="#fbe6b0" stroke-width="1.2"/><circle cx="40" cy="40" r="11" fill="#123f3d" stroke="#fbe6b0" stroke-width="1.5"/></svg>`;
const marker = block => `<div data-block="${escape(block.id)}"></div>`;

export function makeIslamicBlock(role, makeBlock) {
  const part = ISLAMIC_PARTS.find(p => p.role === role) || ISLAMIC_PARTS[3];
  const block = makeBlock(part.type);
  block.props = { ...block.props, islamicRole: part.role };
  if (role === 'hero') Object.assign(block.props, { level: 1, islamicBadge: 'التربية الإسلامية · السادس الإعدادي', islamicSubtitle: '', islamicAuthor: 'الفريق العراقي', islamicExam: '' });
  if (role === 'section') Object.assign(block.props, { level: 2, islamicNumber: '', islamicPage: '' });
  if (['intro', 'question', 'notes', 'summary'].includes(role)) Object.assign(block.props, { islamicTitle: role === 'intro' ? 'مقدمة الدرس' : role === 'notes' ? 'الملاحظات الذهبية' : role === 'summary' ? 'خلاصة الدرس' : '', islamicOpen: role === 'notes' });
  if (role === 'qaGroup') Object.assign(block.props,{islamicAnswerIds:[],islamicOpen:false});
  if (role === 'question') Object.assign(block.props, { islamicNumber: '', islamicExam: '' });
  if (['question', 'notes'].includes(role)) block.props.islamicList = true;
  if (role === 'table') Object.assign(block.props, {islamicTitle: 'جدول توضيحي', tableColumns: ['المصطلح', 'التوضيح'], tableRows: [['', '']]});
  if (role === 'comparison') Object.assign(block.props, {islamicTitle: 'أمثلة مقارنة', visualCards: [{title: 'المثال الأول',text:''},{title:'المثال الثاني',text:''}]});
  if (role === 'formula') Object.assign(block.props, {islamicTitle:'القاعدة',formulaParts:['', '+', '', '=', '']});
  if (role === 'callout') Object.assign(block.props, {islamicTitle:'ملاحظة',visualTone:'gold'});
  if (role === 'diagram') Object.assign(block.props, {islamicTitle:'مخطط العلاقات',diagramRelations:[{from:'',label:'',to:'',note:''}]});
  return block;
}

export function getIslamicTopics(content) {
  const topics = new Map(); let last='topic-1';
  for(const block of content.blocks || []) {
    const p=block.props || {}; if(p.islamicRole==='hero')continue;
    const id=p.islamicTopicId || last;last=id;
    if(!topics.has(id))topics.set(id,{id,title:p.islamicTopicTitle || 'موضوع الدرس',blockIds:[],sourcePdfPages:[]});
    const topic=topics.get(id);topic.blockIds.push(block.id);
    if(p.sourcePdfPage&&!topic.sourcePdfPages.includes(p.sourcePdfPage))topic.sourcePdfPages.push(p.sourcePdfPage);
  }
  return [...topics.values()];
}

export function buildIslamicLayout(blocks, previous = {}) {
  let sectionNumber = 0, questionNumber = 0;
  const byId=new Map((blocks || []).map(b=>[b.id,b]));
  const children=new Set((blocks || []).flatMap(b=>b.props?.islamicRole==='qaGroup'?(b.props.islamicAnswerIds || []).filter(id=>byId.has(id)):[]));
  let reading=false,lastTopic=null,topicNumber=0;
  const heroTitle=(blocks || []).find(b=>b.props?.islamicRole==='hero')?.content?.[0]?.text || '';
  const closeReading=()=>{if(!reading)return '';reading=false;return '</div>';};
  const html = (blocks || []).filter(b=>!children.has(b.id)).map(block => {
    const p = block.props || {}, role = p.islamicRole || 'text', content = marker(block);
    const title = escape(p.islamicTitle);
    let panel='';
    if(role!=='hero' && p.islamicTopicId && p.islamicTopicId!==lastTopic){
      panel=closeReading();lastTopic=p.islamicTopicId;topicNumber++;
      panel+=`<div class="topic-panel"><span class="topic-index" aria-hidden="true">${number(topicNumber)}</span><h2>${escape(p.islamicTopicTitle || '')}</h2></div>`;
    }
    if(p.islamicHiddenReference)return panel+`<div class="islamic-reference">${content}</div>`;

    if(role==='text') { const open=reading?'':'<div class="reading-panel">';reading=true;return panel+open+content; }
    const close=panel+closeReading();
    if(role==='qaGroup') {
      const ids=(p.islamicAnswerIds || []).filter(id=>byId.has(id));
      const alternatives=(p.islamicAlternates || []).map(a=>`<p>${escape(a.text)} ${a.exam?`<small>${escape(a.exam)}</small>`:''}</p>`).join('');
      if(!ids.length)return close+`<div class="reading-panel"><strong class="it-topic-label">سؤال</strong>${content}</div>`;
      return close+`<details class="qa it-question"${p.islamicOpen?' open':''}><summary class="bh"><span class="bt">${content}${p.islamicExam?`<small class="exam">${escape(p.islamicExam)}</small>`:''}</span><span class="chev" aria-hidden="true"></span></summary><div class="bc">${alternatives?`<div class="it-alternates"><strong>صيغة أخرى للسؤال</strong>${alternatives}</div>`:''}${ids.map(id=>{const b=byId.get(id);return b.props?.islamicJoinPrevious?marker(b)+'</div>':b.props?.islamicJoinNext?'<div class="joined-reading">'+marker(b)+' ':b.props?.islamicRole==='verse'?'<div class="ayat">'+marker(b)+'</div>':marker(b);}).join('')}</div></details>`;
    }
    if (role === 'hero') return close+`<header class="hero">${ornament}${p.islamicBadge ? `<span class="tag">${escape(p.islamicBadge)}</span>` : ''}${content}${p.islamicSubtitle ? `<div class="sub">${escape(p.islamicSubtitle)}</div>` : ''}<div class="hmeta">${[p.islamicAuthor,p.islamicExam].filter(Boolean).map(v=>`<span>${escape(v)}</span>`).join('')}</div></header>`;
    if (role === 'section') {
      const value=(block.content || []).map(c=>c.text || '').join('');
      const repeated=value===heroTitle || value===p.islamicTopicTitle;
      return close+`<div class="source-heading${repeated?' is-repeated':''}">${content}${p.islamicPage?`<span class="pk">${escape(p.islamicPage)}</span>`:''}</div>`;
    }
    if (role === 'verse') return close+`<div class="ayat">${content}</div>`;
    if (['intro','question','notes'].includes(role)) {
      const question = role === 'question';
      if (question) questionNumber++;
      const id = 'islamic-toggle-' + escape(block.id);
      const icon = question ? `<span class="qn">${escape(p.islamicNumber || number(questionNumber))}</span>` : '<span class="ico">✦</span>';
      const exam = p.islamicExam ? `<span class="exam">${escape(p.islamicExam)}</span>` : '';
      const body = role === 'notes' ? `<div class="bc"><div class="notes">${content}</div></div>` : `<div class="${question ? 'ans' : 'bc'}">${content}</div>`;
      return close+`<div class="${question ? 'qa' : role === 'notes' ? 'box gold' : 'box'}"><input class="tg" type="checkbox" id="${id}"${p.islamicOpen ? ' checked' : ''}><label class="bh" for="${id}">${icon}<span class="bt">${title || (question ? 'سؤال' : '')}${exam}</span><span class="chev"></span></label><div class="bb"><div class="bi">${body}</div></div></div>`;
    }
    if (role === 'summary') return close+`<div class="sum">${title ? `<h3>${title}</h3>` : ''}${content}</div>`;
    return close+content;
  }).join('\n')+closeReading();
  const coverEnd=html.indexOf("</header>");
  const wrapped=coverEnd<0?`<div class="sheet">${html}</div>`:html.slice(0,coverEnd+9)+`<div class="sheet">${html.slice(coverEnd+9)}</div>`;
  return { ...previous, theme: 'islamic', html: `<div class="il" dir="rtl">\n${wrapped}\n</div>`, css };
}

// All edits, reordering, imports and saves regenerate markers from current blocks.
export function syncIslamicLayout(content) {
  if (content?.layout?.theme !== 'islamic') return content;
  const blocks = (content.blocks || []).map(block => {
    const p=block.props || {}; let text;
    if (p.islamicRole==='table') text=[(p.tableColumns || []).join(' — '), ...(p.tableRows || []).map(row=>row.join(' — '))].join('\n');
    if (p.islamicRole==='comparison') text=(p.visualCards || []).map(card=>card.title+': '+card.text).join('\n');
    if (p.islamicRole==='formula') text=(p.formulaParts || []).join(' ');
    if (p.islamicRole==='diagram') text=(p.diagramRelations || []).map(r=>[r.from,r.label,r.to,r.note].filter(Boolean).join(' — ')).join('\n');
    return text===undefined ? {...block,props:{...p}} : {...block,props:{...p},content:[{type:'text',text}]};
  });
  let topicId='topic-1',topicTitle='موضوع الدرس';
  for(const block of blocks){if(block.props?.islamicRole==='hero')continue;const p=block.props;if(p.islamicTopicId){topicId=p.islamicTopicId;topicTitle=p.islamicTopicTitle || topicTitle;}else{p.islamicTopicId=topicId;p.islamicTopicTitle=topicTitle;}}
  const questions=new Map(blocks.filter(b=>b.props?.islamicRole==='qaGroup').map(b=>[b.id,b]));
  questions.forEach(q=>{q.props.islamicAnswerIds=[];});
  for(const block of blocks){
    const p=block.props || {},question=questions.get(p.islamicParentGroup);
    if(question&&question.id!==block.id&&p.islamicRole!=='qaGroup'&&question.props.islamicTopicId===p.islamicTopicId)question.props.islamicAnswerIds.push(block.id);
    else if(p.islamicParentGroup)delete p.islamicParentGroup;
  }
  return { ...content, blocks, topicPages:getIslamicTopics({...content,blocks}), layout: buildIslamicLayout(blocks, content.layout) };
}
