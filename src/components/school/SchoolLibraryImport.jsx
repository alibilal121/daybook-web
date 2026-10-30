import {useEffect,useRef,useState} from 'react';
import {useNavigate} from 'react-router-dom';
import api from '../../api/client';
import {useLocale} from '../../contexts/LocaleContext';
export function useSchoolLibraryImports(){
  const [state,setState]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(false);
  const gate=useRef(false),alive=useRef(true);
  const load=async()=>{try{const r=await api.get('/school/me/library-imports');if(alive.current){setState(r.data);setError(false)}}catch{if(alive.current)setError(true)}};
  useEffect(()=>{alive.current=true;load();return()=>{alive.current=false}},[]);
  const toggle=async(id)=>{if(gate.current||!state?.grade_id)return;gate.current=true;setBusy(true);try{const r=await api.put('/school/me/library-imports/'+encodeURIComponent(id),{imported:!state.book_ids.includes(id)});if(alive.current){setState(r.data);setError(false)}}catch{if(alive.current)setError(true)}finally{gate.current=false;if(alive.current)setBusy(false)}};
  return {state,busy,error,toggle,load};
}
export default function SchoolLibraryImport({bookId,selection}){
  const {lang}=useLocale(),ar=lang==='ar'||lang==='ku',nav=useNavigate();
  const {state,busy,error,toggle,load}=selection,selected=state?.book_ids.includes(bookId);
  const label=error?(ar?'أعد تحميل خيار كتب الصف':'Retry class-book selection'):!state?(ar?'جارٍ التحميل…':'Loading…'):!state.grade_id?(ar?'اختر صفك لإضافة الكتاب':'Choose your grade to add this book'):selected?(ar?'إزالة من كتب الصف':'Remove from class books'):(ar?'إضافة إلى كتب الصف':'Add to class books');
  return <button type="button" aria-pressed={!!selected} disabled={busy||(!state&&!error)} className="mt-2 w-full rounded-lg border border-line bg-surface px-2 py-2 text-xs font-semibold text-ink disabled:opacity-50" onClick={e=>{e.preventDefault();e.stopPropagation();if(error)load();else if(!state?.grade_id)nav('/school');else toggle(bookId)}}>{label}</button>;
}
