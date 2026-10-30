// A lesson-owned HTML/CSS/JS document, executed only in an opaque-origin sandbox.
// No host application tokens, DOM access, form submission or remote scripts.
const text=value=>String(value??'');
export function buildPdfMirrorDocument(source){
 const title=text(source.title||'الأدب والنصوص').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const css=text(source.css).replace(/<\/style/gi,'<\\/style');
 const js=text(source.js).replace(/<\/script/gi,'<\\/script');
 return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src https://realtime.erydu.com data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; font-src https://realtime.erydu.com https://fonts.gstatic.com; base-uri 'none'; form-action 'none'"><title>${title}</title><style>${css}</style></head><body>${text(source.html)}<script>${js}</script></body></html>`;
}
