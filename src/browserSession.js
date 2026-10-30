const API='https://realtime.erydu.com/api';
const scope=location.hostname==='realtime.erydu.com'?'admin':'web';
const key=scope==='admin'?'admin_token':'token';
export const cookieMode=['erydu.com','www.erydu.com','realtime.erydu.com'].includes(location.hostname)&&location.protocol==='https:'&&!sessionStorage.getItem('erydu:native-session');
const logoutKey='erydu:logout-pending:'+scope;
const nativeFetch=window.fetch.bind(window);
let csrf=null;
export async function csrfToken(refresh=false){
 if(!cookieMode)return null;
 if(refresh)csrf=null;
 if(!csrf){const r=await nativeFetch(API+'/auth/browser/csrf',{credentials:'include',cache:'no-store',headers:{'x-erydu-client':scope}});if(!r.ok)throw new Error('Could not initialize secure session');csrf=(await r.json()).csrfToken;}
 return csrf;
}
async function bootstrap(){
 if(!cookieMode)return null;
 const old=localStorage.getItem(key);
 // Never persist a bearer token once this browser uses cookie sessions.
 if(old&&!old.startsWith('cookie-session:'))localStorage.removeItem(key);
 try{
  const c=await csrfToken();
  if(localStorage.getItem(logoutKey)){
    const ended=await nativeFetch(API+'/auth/browser/logout',{method:'POST',credentials:'include',headers:{'x-erydu-client':scope,'x-erydu-csrf':c}});
    if(ended.ok)localStorage.removeItem(logoutKey);
    localStorage.removeItem(key);return null;
  }
  if(old&&!old.startsWith('cookie-session:')){
   const r=await nativeFetch(API+'/auth/browser/migrate',{method:'POST',credentials:'include',headers:{'x-erydu-client':scope,'x-erydu-csrf':c,Authorization:'Bearer '+old}});
   if(r.ok){const d=await r.json();localStorage.setItem(key,d.token);}
  }
  const r=await nativeFetch(API+'/auth/browser/session',{credentials:'include',cache:'no-store',headers:{'x-erydu-client':scope}});
  if(!r.ok){if(r.status===401)localStorage.removeItem(key);return null;}
  const d=await r.json();localStorage.setItem(key,d.token);localStorage.setItem(scope==='admin'?'admin_user':'user',JSON.stringify(d.user));return d;
 }catch{return null;}
}
export const sessionReady=bootstrap();
export async function browserFetch(input,init={}){
 const url=new URL(typeof input==='string'||input instanceof URL?input:input.url,location.href);
 if(!cookieMode||url.origin!=='https://realtime.erydu.com'||!url.pathname.startsWith('/api/'))return nativeFetch(input,init);
 await sessionReady;
 const request=input instanceof Request?input:null;
 const headers=new Headers(init.headers||request?.headers);
 headers.delete('Authorization');headers.set('x-erydu-client',scope);
 const method=(init.method||request?.method||'GET').toUpperCase();
 if(!['GET','HEAD','OPTIONS'].includes(method))headers.set('x-erydu-csrf',await csrfToken());
 const opts={...init,headers,credentials:'include'};
 let r=await nativeFetch(input,opts);
 if(r.status===403&&!request){const d=await r.clone().json().catch(()=>({}));if(d.code==='CSRF_INVALID'){headers.set('x-erydu-csrf',await csrfToken(true));r=await nativeFetch(input,opts);}}
 return r;
}
if(cookieMode)window.fetch=browserFetch;
export async function endBrowserSession(){
 if(!cookieMode)return;
 localStorage.setItem(logoutKey,'1');
 try{const c=await csrfToken();const r=await nativeFetch(API+'/auth/browser/logout',{method:'POST',credentials:'include',headers:{'x-erydu-client':scope,'x-erydu-csrf':c}});if(r.ok)localStorage.removeItem(logoutKey);}catch{}finally{csrf=null;}
}
export async function socketAuth(token){
 if(!cookieMode)return {token};
 await sessionReady;return {browserScope:scope,csrfToken:await csrfToken()};
}
