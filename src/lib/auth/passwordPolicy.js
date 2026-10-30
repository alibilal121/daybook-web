export function passwordError(value,lang=document.documentElement.lang) {
  if(Array.from(value).length<15)return lang==='ar'?'استخدم 15 محرفًا على الأقل لكلمة المرور الجديدة.':'Use at least 15 characters for the new password.';
  if(new TextEncoder().encode(value).length>72)return lang==='ar'?'كلمة المرور طويلة جدًا. استخدم عبارة أقصر.':'The password is too long. Use a shorter passphrase.';
  return null;
}