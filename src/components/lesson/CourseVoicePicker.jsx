import { uiText } from "../../lib/uiText.js";
import {useEffect,useState} from 'react';
import api from '../../api/client';
import {useLocale} from '../../contexts/LocaleContext';
import {tOr} from '../../lib/tOr';
import {chosenVoice,hydrateCourseVoices,loadCourseVoices,selectCourseVoice,voicesForRecording,voicesForLocale} from '../../lib/courseVoices';
let preferences=null;
function accountPreferences(){
 let signedIn=false;try{signedIn=!!localStorage.getItem('token');}catch{}
 if(!signedIn)return Promise.resolve(null);
 if(!preferences)preferences=api.get('/settings').then(({data})=>data).catch(()=>null);
 return preferences;
}
export function CourseVoicePicker({audioUrl,locale,lessonId,onChange}){
 const {t,lang}=useLocale();
 const [choices,setChoices]=useState(null),[selected,setSelected]=useState(''),[saveFailed,setSaveFailed]=useState(false),[saving,setSaving]=useState(false);
 useEffect(()=>{let active=true;
  loadCourseVoices().then(async catalog=>{const settings=await accountPreferences();if(!active)return;
   hydrateCourseVoices(settings,catalog);const available=voicesForRecording(audioUrl,catalog)||voicesForLocale(locale,catalog,lessonId);
   setChoices(available);setSelected(chosenVoice(available)?.id||'');
  }).catch(()=>{});return()=>{active=false;};
 },[audioUrl,locale,lessonId]);
 if(!choices?.voices.length)return null;
 const label=tOr(t,'lesson.voice',lang==='ar'?'الصوت':'Voice');
 if(choices.voices.length<2)return <span className="text-xs text-slate">{label}: {choices.voices[0].name}</span>;
 const choose=async event=>{const id=event.target.value;if(!selectCourseVoice(choices.locale,id))return;
  onChange?.();setSelected(id);setSaveFailed(false);let signedIn=false;try{signedIn=!!localStorage.getItem('token');}catch{}
  if(signedIn){setSaving(true);try{await api.post('/settings',{key:'course_voice_'+choices.locale,value:id});}catch{setSaveFailed(true);}finally{setSaving(false);}}
 };
 return <label className="flex flex-wrap items-center gap-2 text-sm text-ink"><span>{label}</span>
  <select aria-label={label} value={selected} disabled={saving} onChange={choose} className="h-11 max-w-full rounded-xl border-2 border-line bg-surface px-3 font-semibold">
   {choices.voices.map(v=><option key={v.id} value={v.id}>{v.name}</option>)}
  </select>
  {saveFailed&&<span role="status" className="text-xs text-slate">{tOr(t,'lesson.voiceSavedLocally',lang==='ar'?'تم حفظ الصوت على هذا الجهاز فقط.':uiText("Voice saved on this device only."))}</span>}
 </label>;
}

