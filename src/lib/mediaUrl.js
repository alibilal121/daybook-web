// Media files are stored on the API host and served from its /media/ folder,
// but the DB only records the relative path ("/media/images/x.jpg").
//
// The app itself is served from erydu.com, whose .htaccess only proxies /api/* —
// "/media/..." there hits the SPA fallback and returns index.html, so <img> breaks.
// Media therefore has to be resolved against the host that actually serves it.
const MEDIA_ORIGIN = (
  import.meta.env.VITE_MEDIA_URL || 'https://realtime.erydu.com'
).replace(/\/+$/, '');

export function mediaUrl(path) {
  if (!path) return '';
  if (/^(https?:)?\/\//i.test(path)) return path;
  if (path.startsWith('data:') || path.startsWith('blob:')) return path;
  if (path.startsWith('/media/')) return MEDIA_ORIGIN + path;
  if (path.startsWith('/api/uploads/')) return MEDIA_ORIGIN + path;
  if (path.startsWith('/uploads/')) return MEDIA_ORIGIN + path;
  return path;
}
