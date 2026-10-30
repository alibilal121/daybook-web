const MEDIA_ORIGIN='https://realtime.erydu.com';
let catalog=null,loading=null;
const sessionChoices=new Map(),locallyChanged=new Set();
const keyPattern=/^[a-f0-9]{64}$/;
export function validateVoiceCatalog(data){
 if(data?.schema_version!==1||!Array.isArray(data.languages)||data.languages.length>30)throw Error('Invalid voice catalog');
 const locales=new Set();
 for(const language of data.languages){
  if(!/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(language.locale)||locales.has(language.locale)||!Array.isArray(language.variants)||language.variants.length>12)throw Error('Invalid voice language');
  for(const base of language.source_base_urls||[]){
   const u=new URL(base);if(u.origin!==MEDIA_ORIGIN||!u.pathname.startsWith('/media/audio/')||!u.pathname.endsWith('/')||u.search||u.hash||u.username||u.password||/[\s\\]/.test(base))throw Error('Invalid source recording location');
  }
  locales.add(language.locale);const ids=new Set();
  for(const voice of language.variants){
   const url=new URL(voice.base_url);
   if(url.origin!==MEDIA_ORIGIN||!url.pathname.startsWith('/media/audio/')||!url.pathname.endsWith('/')||url.search||url.hash||url.username||url.password||/[\s\\]/.test(voice.base_url))throw Error('Invalid recording location');
   if(voice.complete!==true||!/^[A-Za-z0-9_-]{1,100}$/.test(voice.id)||ids.has(voice.id)||typeof voice.name!=='string'||!voice.name.trim()||voice.name.length>100||!Array.isArray(voice.recording_keys)||!voice.recording_keys.length||voice.recording_keys.some(k=>!keyPattern.test(k)))throw Error('Incomplete voice pack');
   ids.add(voice.id);
  }
  if(!ids.has(language.default_variant))throw Error('Missing default voice');
 }return data;
}
export async function loadCourseVoices(){
 if(catalog)return catalog;
 if(!loading)loading=fetch('/course-voices/catalog.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Voice catalog unavailable');return r.json();}).then(data=>{catalog=validateVoiceCatalog(data);return catalog;}).catch(e=>{loading=null;throw e;});
 return loading;
}
export function voicesForRecording(url,data=catalog){
 if(typeof url!=='string'||!data)return null;
 for(const language of data.languages)for(const base of [...language.variants.map(v=>v.base_url),...(language.source_base_urls||[])]){
  if(!url.startsWith(base))continue;
  const filename=url.slice(base.length);if(!/^[a-f0-9]{64}\.mp3$/.test(filename))continue;
  const key=filename.slice(0,-4);
  const voices=language.variants.filter(v=>v.complete&&v.recording_keys.includes(key));if(!voices.length)continue;
  return {locale:language.locale,key,defaultVariant:language.default_variant,voices};
 }return null;
}
function browserStorage(){try{return localStorage;}catch{return null;}}
export function chosenVoice(choices,storage=browserStorage()){
 if(!choices)return null;let id=sessionChoices.get(choices.locale);
 if(!id){try{id=storage?.getItem('course-voice:'+choices.locale);}catch{}}
 return choices.voices.find(v=>v.id===id)||choices.voices.find(v=>v.id===choices.defaultVariant)||choices.voices[0];
}
export function resolveCourseRecording(url,data=catalog,storage=browserStorage()){
 const choices=voicesForRecording(url,data);if(!choices)return url;
 const selected=chosenVoice(choices,storage);return selected?selected.base_url+choices.key+'.mp3':url;
}
export function selectCourseVoice(locale,id,data=catalog,storage=browserStorage()){
 if(!data?.languages.some(l=>l.locale===locale&&l.variants.some(v=>v.complete&&v.id===id)))return false;
 sessionChoices.set(locale,id);locallyChanged.add(locale);try{storage?.setItem('course-voice:'+locale,id);}catch{}return true;
}
export function hydrateCourseVoices(settings,data=catalog,storage=browserStorage()){
 if(!data||!settings||typeof settings!=='object')return;
 for(const l of data.languages){const id=settings['course_voice_'+l.locale];
  if(locallyChanged.has(l.locale)||!l.variants.some(v=>v.id===id&&v.complete))continue;
  sessionChoices.set(l.locale,id);try{storage?.setItem('course-voice:'+l.locale,id);}catch{}
 }
}


export function voicesForLocale(locale,data=catalog,lessonId=null){
 const language=data?.languages.find(l=>l.locale===locale);
 return language?{locale:language.locale,defaultVariant:language.default_variant,voices:language.variants.filter(v=>v.complete&&(!(language.primary_only_lesson_prefixes||[]).some(prefix=>lessonId===prefix||lessonId?.startsWith(prefix+'-'))||v.id===language.default_variant))}:null;
}
