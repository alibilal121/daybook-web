import {useEffect,useState} from 'react';
import api from '../api/client';
import {useLocale} from '../contexts/LocaleContext';
import {selectedStoryCourse} from './storyCourse';
// Same selection rules as Stories. Never substitute another language's course.
export function usePracticeCourse(){
 const {learningCourseId,learningLang}=useLocale();
 const key=JSON.stringify([learningCourseId,learningLang]);
 const [state,setState]=useState({key:null,id:null,loading:true});
 useEffect(()=>{let live=true;setState({key,id:null,loading:true});
 api.get('/learning/courses',{params:{lang:'en'}}).then(({data})=>{
  if(live)setState({key,id:selectedStoryCourse(data||[],learningCourseId,learningLang)?.id||null,loading:false});
 }).catch(()=>{if(live)setState({key,id:null,loading:false})});
 return()=>{live=false};},[key]);
 return state.key===key?{courseId:state.id,courseLoading:state.loading}:{courseId:null,courseLoading:true};
}
