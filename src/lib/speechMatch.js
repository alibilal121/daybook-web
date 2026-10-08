const DIGITS = {0:'零',1:'一',2:'二',3:'三',4:'四',5:'五',6:'六',7:'七',8:'八',9:'九',10:'十'};
export function normalizeSpeech(text = '', lang = 'zh-CN') {
  const locale=String(lang || '').toLowerCase();
  let result=String(text).normalize('NFC');
  if (locale.startsWith('zh')) result=result.replace(/\d+/g,d=>DIGITS[Number(d)] ?? d);
  if (locale.startsWith('ar')) result=result.replace(/[\u064B-\u065F\u0670\u0640]/g,'');
  result=result.replace(/[\p{P}\p{Z}\s]/gu,'');
  return locale.startsWith('tr') ? result.toLocaleLowerCase('tr') : result.toLowerCase();
}
export function speechMatches(heard, target, lang = 'zh-CN') {
  const expected=normalizeSpeech(target,lang);
  return Boolean(expected) && normalizeSpeech(heard,lang)===expected;
}
