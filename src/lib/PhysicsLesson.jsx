import {withSchoolBookBridge} from './schoolBookBridge';
import {useTheme} from '../contexts/ThemeContext';
import {loadPhysicsSources} from './physlab-sources';
import {useEffect,useMemo,useRef,useState} from 'react';
import {buildPhysicsDocument} from './physics-theme';
export default function PhysicsLesson({blocks,layout,physicsBook,onReadingProgress}){
 const appearance=useTheme();
 const frame=useRef(null),[height,setHeight]=useState(600);
 const lessonId=layout?.physicsLessonId||physicsBook?.lessonKey||blocks?.find(b=>b.props?.physicsRole==='intro')?.id||'lesson';
 const key='erydu:physics:'+lessonId+':physlab-v1';
 const [sourcePages,setSourcePages]=useState(null),[sourceError,setSourceError]=useState(false);
 useEffect(()=>{let active=true;setSourceError(false);loadPhysicsSources(blocks,physicsBook).then(v=>{if(active)setSourcePages(v)}).catch(()=>{if(active)setSourceError(true)});return()=>{active=false}},[blocks,physicsBook?.sourceArchive]);
 const doc=useMemo(()=>{const stored={};for(const k of [key,'daybook:theme'])try{stored[k]=localStorage.getItem(k)}catch{}return buildPhysicsDocument({blocks,layout,physicsBook},stored,lessonId,sourcePages||{})},[blocks,layout,physicsBook,lessonId,sourcePages]);
 const viewport=()=>{const f=frame.current;if(!f)return;const r=f.getBoundingClientRect();f.contentWindow?.postMessage({type:'erydu:viewport',height:innerHeight,top:Math.max(0,-r.top)},'*')};
 const theme=()=>{const r=document.documentElement;frame.current?.contentWindow?.postMessage({type:'erydu:theme',theme:r.classList.contains('dark')||r.dataset.theme==='dark'?'dark':'light'},'*');viewport()};
 useEffect(()=>{const receive=e=>{if(e.source!==frame.current?.contentWindow)return;const m=e.data;
  if(m?.type==='physlab:size'&&Number.isFinite(m.height))setHeight(Math.max(240,Math.min(100000,m.height)));
  if(m?.type==='physlab:storage'&&[key,'daybook:theme'].includes(m.key)&&typeof m.value==='string'&&m.value.length<20000)try{localStorage.setItem(m.key,m.value)}catch{}
  if(m?.type==='physlab:theme-request'&&['light','dark'].includes(m.mode)){if(appearance?.setMode)appearance.setMode(m.mode);else{document.documentElement.classList.toggle('dark',m.mode==='dark');document.documentElement.style.colorScheme=m.mode;}theme()}
  if(m?.type==='physlab:navigate'&&typeof m.path==='string'&&/^\/school\/lessons\/lesson-g12-phys-1-[1-3]-[0-9]{2}$/.test(m.path)&&/^(www\.)?erydu\.com$/.test(location.hostname))location.assign(m.path);
  if(m?.type==='physlab:anchor'&&Number.isFinite(m.top)){const top=frame.current.getBoundingClientRect().top+m.top-90;let container=frame.current.parentElement;while(container&&!/(auto|scroll)/.test(getComputedStyle(container).overflowY))container=container.parentElement;const behavior=matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth';if(container)container.scrollTo({top:container.scrollTop+top-container.getBoundingClientRect().top,behavior});else window.scrollTo({top:scrollY+top,behavior})}
 };window.addEventListener('message',receive);const observer=new MutationObserver(theme);observer.observe(document.documentElement,{attributes:true,attributeFilter:['class','data-theme','style']});let raf=0;const update=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{viewport();if(onReadingProgress&&frame.current){const r=frame.current.getBoundingClientRect();onReadingProgress(Math.max(0,Math.min(100,Math.round((90-r.top)/Math.max(1,r.height-innerHeight+90)*100))))}})};window.addEventListener('scroll',update,{capture:true,passive:true});window.addEventListener('resize',update);return()=>{observer.disconnect();window.removeEventListener('message',receive);window.removeEventListener('scroll',update,true);window.removeEventListener('resize',update);cancelAnimationFrame(raf)}},[doc,key,onReadingProgress,appearance?.setMode]);
 if(sourceError)return <p role="alert">تعذر تحميل صفحات الكتاب. حدّث الصفحة لإعادة المحاولة.</p>;
 if(sourcePages===null)return <p role="status">جارٍ تجهيز صفحات الدرس…</p>;
 return <iframe ref={frame} title="مختبر الفيزياء PhysLab" data-school-book-frame="1" srcDoc={withSchoolBookBridge(doc)} onLoad={theme} sandbox="allow-scripts" referrerPolicy="no-referrer" style={{display:'block',width:'100%',height,border:0,background:'transparent'}}/>;
}
