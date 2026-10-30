import {withSchoolBookBridge} from './schoolBookBridge';
import {hasApprovedCourseLesson,buildChemistryCourseDocument} from './ChemistryCourseDocument';
import {useEffect,useMemo,useRef,useState} from 'react';
import approvedDocument from './chemlab-first-approved.html?raw';
import approvedDocument2 from './chemlab-approved-02.html?raw';
import approvedDocument3 from './chemlab-approved-03.html?raw';
import {useTheme} from '../contexts/ThemeContext';
const progressKey=id=>'erydu:chemistry:'+id+':approved';
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function buildApprovedFirstDocument(blocks,stored={},lessonId='lesson-g12-chem-1-1-01',autoLabs=true,courseTitle=''){
 if(hasApprovedCourseLesson(lessonId))return buildChemistryCourseDocument(blocks,stored,lessonId,autoLabs,courseTitle);
 let html=lessonId.endsWith('-02')?approvedDocument2:lessonId.endsWith('-03')?approvedDocument3:approvedDocument;
 if(!lessonId.endsWith('-01')){
  const pages=Object.fromEntries((blocks||[]).filter(b=>b.props?.chemistryRole==='sourcePage').map(b=>[String(b.props.sourcePdfPage),b.props.chemistryTexts||[]]));
  html=html.replace(/@@DOC_TEXT_(\d+)_(\d+)@@/g,(_,p,i)=>escape(pages[p]?.[Number(i)]?.text||''));
  const values=JSON.stringify(Object.fromEntries((pages['7']||[]).map((t,i)=>[i,t.text]))).replace(/</g,'\\u003c');
  html=html.replace('<head>','<head><script>window.chemLessonSource='+values+';<'+ '/script>');
 }

 const source=lessonId.endsWith('-01')?blocks?.find(b=>Number(b.props?.sourcePdfPage)===5)?.props?.chemistryTexts||[]:[];
 const baseline=["الكيمياء", "الجزء الاول", "علم الثرموداينمك", "هو علم يهتم بدراسة الطاقة وتحولاتها ويهدف نحو تحويل أكبر قدر ممكن من الطاقة الحرارية الناتجة من احتراق الوقود الى طاقات اخرى.", "علل", "علم الثرموداينمك يهتم بدراسة الطاقة وتحولاتها ولا يستطيع ان يبين سرعة حدوث التغير؟", "ج/", " لأن هذا من اختصاص علم الحركيات.", "لا يهتم علم الثرموداينمك ", "بعامل الزمن", " الذي يستغرقه التفاعل فهو يهتم فقط إذا كان تفاعل معين (او تغير) ", "قابل للحدوث", " او ", "غير قابل للحدوث", " دون ان يبين ", "سرعة حدوث", " هذا التغير.", "س/", "ما هي الظواهر التي يفسرها علم الثرموداينمك؟", "سبب حدوث التفاعلات الكيميائية.", "التنبؤ بحدوث تغيرات كيميائية او فيزيائية عندما توجد مادة او اكثر عند ظروف معينة.", "حدوث بعض التفاعلات تلقائياً وغير تلقائياً عند نفس الظروف.", "سبب حدوث الطاقة المصاحبة للتفاعلات.", "تقسم الطاقة الى", "01", "طاقة كامنة:", "هي الطاقة المخزونة في الوقود وبعض المواد", "02", "طاقة حركية:", "هي طاقة موجودة في معظم الأجسام المتحركة"];
 const bindings=[
 [3,'هو علم يهتم بدراسة الطاقة وتحولاتها ويهدف نحو تحويل أكبر قدر ممكن من الطاقة الحرارية الناتجة من احتراق الوقود إلى طاقات أخرى.'],
 [7,'لأن هذا من اختصاص علم الحركيات.'],
 [19,'سبب حدوث التفاعلات الكيميائية.'],
 [20,'التنبؤ بحدوث تغيرات كيميائية أو فيزيائية عندما توجد مادة أو أكثر عند ظروف معينة.'],
 [21,'حدوث بعض التفاعلات تلقائياً وغير تلقائياً عند نفس الظروف.'],
 [22,'سبب حدوث الطاقة المصاحبة للتفاعلات.'],
 [26,'هي الطاقة المخزونة في الوقود وبعض المواد.'],
 [29,'هي الطاقة موجودة في معظم الأجسام المتحركة.']
 ];
 // Editable source values are inserted as text, never executable markup.
 for(const [index,original] of bindings){const value=source[index]?.text?.trim();if(value&&value!==String(baseline[index]||'').trim())html=html.replace(escape(original),escape(value));}
 const initial=JSON.stringify(stored).replace(/</g,'\\u003c');
 const storage='<script>const initialStorage='+initial+';window.lessonStorage={getItem:key=>initialStorage[key]??null,setItem:(key,value)=>{initialStorage[key]=String(value);parent.postMessage({type:"erydu:first-storage",key,value:String(value)},"*")}};<'+ '/script>';
 return html.replace('<head>','<head>'+storage);
}
export default function ChemistryFirstLesson({blocks,onReadingProgress,lessonId='lesson-g12-chem-1-1-01',autoLabs=true,courseTitle=''}){
 const PROGRESS_KEY=progressKey(lessonId);
 const frame=useRef(null),[height,setHeight]=useState(600);
 const theme=useTheme();
 const doc=useMemo(()=>{const stored={};for(const key of [PROGRESS_KEY,'daybook:theme'])try{stored[key]=localStorage.getItem(key)}catch{}return buildApprovedFirstDocument(blocks,stored,lessonId,autoLabs,courseTitle)},[blocks,lessonId,autoLabs,courseTitle]);
 const publishViewport=()=>{const f=frame.current;if(!f)return;const r=f.getBoundingClientRect();f.contentWindow?.postMessage({type:'erydu:viewport',height:window.innerHeight,top:Math.max(0,-r.top)},'*')};
 const publishTheme=()=>{const root=document.documentElement;frame.current?.contentWindow?.postMessage({type:'erydu:theme',theme:root.classList.contains('dark')||root.dataset.theme==='dark'?'dark':'light'},'*');publishViewport()};
 useEffect(()=>{const receive=event=>{if(event.source!==frame.current?.contentWindow)return;const m=event.data;
 if(m?.type==='erydu:first-size'&&Number.isFinite(m.height))setHeight(Math.max(240,Math.min(100000,m.height)));
 if(m?.type==='erydu:first-storage'&&[PROGRESS_KEY,'daybook:theme'].includes(m.key)&&typeof m.value==='string'&&m.value.length<50000)try{localStorage.setItem(m.key,m.value)}catch{}
 if(m?.type==='erydu:first-theme'&&['light','dark'].includes(m.mode)){if(theme?.setMode)theme.setMode(m.mode);else{document.documentElement.classList.toggle('dark',m.mode==='dark');document.documentElement.dataset.theme=m.mode;document.documentElement.style.colorScheme=m.mode;}publishTheme();}
 if(m?.type==='erydu:first-anchor'&&Number.isFinite(m.top)){let container=frame.current.parentElement;while(container&&!/(auto|scroll)/.test(getComputedStyle(container).overflowY))container=container.parentElement;const top=frame.current.getBoundingClientRect().top+m.top-90,behavior=matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth';if(container)container.scrollTo({top:container.scrollTop+top-container.getBoundingClientRect().top,behavior});else window.scrollTo({top:scrollY+top,behavior});}
 };window.addEventListener('message',receive);let viewportFrame=0;const view=()=>{cancelAnimationFrame(viewportFrame);viewportFrame=requestAnimationFrame(publishViewport)};window.addEventListener('scroll',view,{passive:true,capture:true});window.addEventListener('resize',view);const observer=new MutationObserver(publishTheme);observer.observe(document.documentElement,{attributes:true,attributeFilter:['class','data-theme','style']});return()=>{window.removeEventListener('message',receive);observer.disconnect();cancelAnimationFrame(viewportFrame);window.removeEventListener('scroll',view,true);window.removeEventListener('resize',view)}},[doc,theme?.setMode,lessonId]);
 useEffect(()=>{if(!onReadingProgress)return;let raf=0;const update=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{if(!frame.current)return;const r=frame.current.getBoundingClientRect();onReadingProgress(Math.max(0,Math.min(100,Math.round((90-r.top)/Math.max(1,r.height-innerHeight+90)*100))))})};window.addEventListener('scroll',update,{passive:true,capture:true});window.addEventListener('resize',update);update();return()=>{cancelAnimationFrame(raf);window.removeEventListener('scroll',update,true);window.removeEventListener('resize',update)}},[height,onReadingProgress]);
 return <iframe ref={frame} data-approved-chemistry-first="1" title={courseTitle|| (lessonId.endsWith('-02')?'وحدات الطاقة ودرجة الحرارة':lessonId.endsWith('-03')?'بعض المصطلحات الثرموداينميكية':'علم الثرموداينمك')} data-school-book-frame="1" srcDoc={withSchoolBookBridge(doc)} onLoad={publishTheme} sandbox="allow-scripts" referrerPolicy="no-referrer" style={{display:'block',width:'100%',height,border:0,background:'transparent'}}/>;
}
