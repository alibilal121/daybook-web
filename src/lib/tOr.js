// Translate with a readable fallback. LocaleContext's t() returns the KEY itself when a translation is
// missing, which would show "lesson.play" on screen. tOr shows the English fallback instead, and fills
// {name} placeholders the same way t() does.
export function tOr(t, key, fallback, vars) {
  let out = t(key);
  if (!out || out === key) out = fallback;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) out = out.replace(new RegExp('\\{' + k + '\\}', 'g'), String(v));
  }
  return out;
}
