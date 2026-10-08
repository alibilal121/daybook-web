import { useRef, useState } from 'react';
import { FileText, Upload, X } from 'lucide-react';
import api from '../../api/client';
import { useLibText } from '../../pages/library/libHelpers';

const ERR = { BAD_FILE: 'upBadFile', FILE_TOO_LARGE: 'upTooBig', TOO_MANY_BOOKS: 'upFull', QUOTA: 'upFull' };

/** Dialog to add the learner's own PDF / EPUB / TXT. */
export default function UploadBook({ onClose, onAdded }) {
  const { q } = useLibText();
  const input = useRef(null);
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const [pct, setPct] = useState(0);
  const [error, setError] = useState('');

  const pick = (f) => {
    setError('');
    if (!f) return;
    if (!/\.(pdf|epub|txt)$/i.test(f.name)) { setError(q('upBadFile')); return; }
    if (f.size > 60 * 1024 * 1024) { setError(q('upTooBig')); return; }
    setFile(f); setTitle(f.name.replace(/\.(pdf|epub|txt)$/i, ''));
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!file || busy) return;
    setBusy(true); setError(''); setPct(0);
    const form = new FormData(); form.append('title', title); form.append('file', file);
    try {
      const r = await api.post('/library/mine', form, { timeout: 180000, onUploadProgress: (ev) => { if (ev.total) setPct(Math.round((ev.loaded / ev.total) * 100)); } });
      onAdded(r.data);
    } catch (err) {
      setError(q(ERR[err.response?.data?.code] || 'upFailed'));
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-6" onClick={() => !busy && onClose()}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl" aria-label={q('addBookTitle')}>
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-extrabold">{q('addBookTitle')}</h2>
          <button type="button" onClick={onClose} disabled={busy} aria-label={q('close')} className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100"><X size={18} /></button>
        </div>

        <input ref={input} type="file" accept=".pdf,.epub,.txt,application/pdf,application/epub+zip,text/plain" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
        <button type="button" onClick={() => input.current?.click()} disabled={busy}
          className="mt-4 flex w-full items-center gap-3 rounded-2xl border-2 border-dashed border-zinc-300 p-4 text-start hover:border-emerald-400 hover:bg-emerald-50/40">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><FileText size={22} /></span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-bold" dir="auto">{file ? file.name : q('chooseFile')}</span>
            {file && <span className="block text-xs text-zinc-500" dir="ltr">{(file.size / 1024 / 1024).toFixed(1)} MB</span>}
          </span>
        </button>

        {file && (
          <label className="mt-4 block">
            <span className="text-xs font-bold text-zinc-600">{q('bookTitle')}</span>
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} dir="auto" disabled={busy}
              className="mt-1 h-11 w-full rounded-xl border border-zinc-300 px-3 text-sm focus:border-emerald-600 focus:outline-none" />
          </label>
        )}

        {busy && <div className="mt-4 h-2 overflow-hidden rounded-full bg-zinc-100" role="progressbar" aria-valuenow={pct}><div className="h-full bg-emerald-500 transition-all" style={{ width: pct + '%' }} /></div>}
        {error && <p role="alert" className="mt-3 text-sm text-rose-600">{error}</p>}
        <p className="mt-4 text-xs leading-5 text-zinc-500">{q('rightsNote')}</p>

        <div className="mt-5 flex gap-2">
          <button type="submit" disabled={!file || busy || !title.trim()} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-40">
            <Upload size={16} /> {busy ? q('uploading') : q('upload')}
          </button>
          <button type="button" onClick={onClose} disabled={busy} className="h-11 rounded-xl border border-zinc-300 px-5 text-sm font-semibold text-zinc-700 hover:bg-zinc-50">{q('cancel')}</button>
        </div>
      </form>
    </div>
  );
}
