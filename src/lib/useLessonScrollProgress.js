import {useEffect,useState} from 'react';
import {scrollPercent} from './schoolLessonProgress';
// Observe the actual lesson surface, including auto-sized book iframes. Reading
// percentage is a position indicator, not an answer or an XP claim.
export function useLessonScrollProgress(rootRef,lessonId,enabled,content,readingSize){
 const [percent,setPercent]=useState(0);
 useEffect(()=>{setPercent(0);if(!enabled)return;const root=rootRef.current;if(!root)return;
  const doc=root.ownerDocument,win=doc.defaultView;let frame=0,observed=null,stopped=false;
  const resize=new win.ResizeObserver(()=>schedule());
  function measure(){frame=0;if(stopped)return;const node=root.querySelector('.school-lesson-content');if(!node)return;
   if(observed!==node){if(observed)resize.unobserve(observed);resize.observe(node);observed=node;}
   let parent=node.parentElement,scroller=null;
   while(parent&&parent!==doc.body&&parent!==doc.documentElement){const css=win.getComputedStyle(parent);if(/auto|scroll/.test(css.overflowY)&&parent.scrollHeight>parent.clientHeight+1){scroller=parent;break}parent=parent.parentElement;}
   const viewport=scroller?scroller.getBoundingClientRect():{top:0,bottom:win.innerHeight};
   const header=root.querySelector('.school-lesson-topbar')?.getBoundingClientRect(),footer=root.querySelector('.school-lesson-bottombar')?.getBoundingClientRect();
   const top=Math.max(viewport.top,header&&header.bottom>viewport.top&&header.top<viewport.bottom?header.bottom:viewport.top);
   const bottom=Math.min(viewport.bottom,footer&&footer.top>top&&footer.top<viewport.bottom?footer.top:viewport.bottom);
   const box=node.getBoundingClientRect();const next=scrollPercent({top:box.top,height:box.height,viewportTop:top,viewportHeight:bottom-top});
   setPercent(previous=>previous===next?previous:next);
  }
  function schedule(){if(!stopped&&!frame)frame=win.requestAnimationFrame(measure);}
  win.addEventListener('scroll',schedule,{capture:true,passive:true});win.addEventListener('resize',schedule);root.addEventListener('load',schedule,true);
  const changes=new win.MutationObserver(schedule);changes.observe(root,{childList:true,subtree:true});resize.observe(root);doc.fonts?.ready.then(schedule);schedule();
  return()=>{stopped=true;if(frame)win.cancelAnimationFrame(frame);win.removeEventListener('scroll',schedule,true);win.removeEventListener('resize',schedule);root.removeEventListener('load',schedule,true);changes.disconnect();resize.disconnect()};
 },[rootRef,lessonId,enabled,content,readingSize]);
 return percent;
}
