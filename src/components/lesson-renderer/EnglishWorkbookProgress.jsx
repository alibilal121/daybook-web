import {useEffect,useState} from 'react';
import {createPortal} from 'react-dom';
import {Link} from 'react-router-dom';
import LessonTasks from '../school/LessonTasks';

export default function EnglishWorkbookProgress({learning,result,labels:l,focusTask}){
 const [target,setTarget]=useState(null);
 useEffect(()=>{let current;const bind=()=>{const found=document.getElementById('ep01-progress-slot');if(current!==found){current=found;setTarget(found)}};const observer=new MutationObserver(bind);observer.observe(document.body,{childList:true,subtree:true});bind();return()=>observer.disconnect()},[]);
 if(!target)return null;
 const done=!!result||learning.state?.lesson_completed===true&&learning.canFinish;
 return createPortal(<section className="ep-progress-section" aria-labelledby="ep01-progress-title" dir="rtl">
  <h2 id="ep01-progress-title">{l.title}</h2><p>{l.description}</p>
  <progress max="100" value={learning.state?.percent||0} aria-label={l.title}/>
  <p><bdi>{learning.state?.percent||0}%</bdi></p>
  <LessonTasks learning={learning} focusTask={focusTask}/>
  {done&&<section className="ep-completion-notice" role="status"><h3>{l.completed}</h3><p>{l.stay}</p>{result&&<p>{l.xp}: <bdi>+{Number(result.xp_earned)||0}</bdi> · {l.gems}: <bdi>+{Number(result.gems_earned)||0}</bdi></p>}{result?.next_lesson?.id&&<Link to={'/school/lessons/'+result.next_lesson.id}>{l.next}</Link>}</section>}
 </section>,target);
}
