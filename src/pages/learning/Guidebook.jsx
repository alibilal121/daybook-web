import { useEffect, useState } from 'react';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, BookOpen, Lightbulb, MessageSquare, Star,
} from 'lucide-react';
import api from '../../api/client';
import { normalizeGuidebook } from '../../api/guidebookContent';

import { useLocale } from '../../contexts/LocaleContext';
export default function Guidebook() {
  const { t, lang } = useLocale();
  const { unitId } = useParams();
  const nav = useNavigate();
  const [guide, setGuide] = useState(null);
  const [loading, setLoading] = useState(true);

  useSetPageTitle({ title: t('auto.guidebook'), subtitle: guide?.unit_title });

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.get(`/learning/guidebook/${unitId}`, { params: { lang } })
      .then(r => { if (active) setGuide(normalizeGuidebook(r.data)); })
      .catch(() => {})
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [unitId, lang]);

  if (loading) {
    return (
      <div className="h-full flex flex-col">
        <div className="flex-1 flex items-center justify-center">
          <div className="w-6 h-6 border-2 border-line border-t-emerald-600 rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">

      <main className="flex-1 overflow-y-auto">
        <div className="px-6 lg:px-8 py-6 pb-24 max-w-3xl mx-auto space-y-6">

          {!guide ? (
            <div className="bg-surface rounded-xl border border-line px-6 py-16 text-center">
              <BookOpen size={48} className="text-zinc-200 mx-auto mb-4" />
              <div className="text-base font-semibold text-ink mb-1">{t('auto.no_guidebook_yet')}</div>
              <div className="text-sm text-slate">{t('auto.this_unit_has_no_guidebook')}</div>
            </div>
          ) : (
            <>
              {/* Hero */}
              <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-6 text-white">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center">
                    <BookOpen size={22} />
                  </div>
                  <div className="text-[11px] font-semibold tracking-[0.15em] uppercase opacity-80">{t('auto.unit_guidebook')}</div>
                </div>
                <GuideImage url={guide.image_url} alt={guide.image_alt} hero />
                <h2 dir="auto" className="text-xl font-semibold tracking-tight mt-2">
                  {guide.title || t('learn.grammarPhrases')}
                </h2>
              </div>

              {/* Grammar section */}
              {guide.grammar && (
                <Section
                  icon={<Star size={18} className="text-emerald-600" />}
                  title={t('auto.grammar')}
                  content={guide.grammar}
                />
              )}

              {/* Key phrases */}
              {guide.key_phrases && Array.isArray(guide.key_phrases) && (
                <div className="bg-surface rounded-xl border border-line p-6">
                  <div className="flex items-center gap-2 mb-4">
                    <MessageSquare size={18} className="text-emerald-600" />
                    <h3 className="text-base font-semibold tracking-tight text-ink">{t('auto.key_phrases')}</h3>
                  </div>
                  <div className="space-y-3">
                    {guide.key_phrases.map((p, i) => (
                      <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-paper">
                        {/* Shared unit art belongs in the hero, not repeated after every phrase. */}
                        {p.image_url !== guide.image_url && <GuideImage url={p.image_url} alt={p.image_alt} />}
                        <div className="flex-1 min-w-0">
                          <div dir="auto" className="text-base font-semibold text-ink">
                            {p.phrase || p.text}
                          </div>
                          {p.translation && (
                            <div dir="auto" className="text-sm text-slate mt-0.5">
                              {p.translation}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tips */}
              {guide.tips && Array.isArray(guide.tips) && guide.tips.length > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-6">
                  <div className="flex items-center gap-2 mb-3">
                    <Lightbulb size={18} className="text-amber-600" />
                    <h3 className="text-base font-semibold tracking-tight text-amber-900">{t('auto.tips')}</h3>
                  </div>
                  <ul className="space-y-2">
                    {guide.tips.map((t, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-amber-900">
                        <span className="text-amber-600 mt-0.5">•</span>
                        <span dir="auto" className="whitespace-pre-wrap">{typeof t === 'string' ? t : t.text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Raw content fallback */}
              {!guide.grammar && !guide.key_phrases && !guide.tips && guide.content && (
                <Section
                  icon={<BookOpen size={18} className="text-emerald-600" />}
                  title={t('auto.notes')}
                  content={guide.content}
                />
              )}
            </>
          )}

        </div>
      </main>
    </div>
  );
}

function Section({ icon, title, content }) {
  return (
    <div className="bg-surface rounded-xl border border-line p-6">
      <div className="flex items-center gap-2 mb-4">
        {icon}
        <h3 className="text-base font-semibold tracking-tight text-ink">
          {title}
        </h3>
      </div>
      <div dir="auto" className="text-sm text-ink leading-relaxed whitespace-pre-wrap">
        {content}
      </div>
    </div>
  );
}

function GuideImage({ url, alt, hero = false }) {
  if (typeof url !== 'string' ||
      !url.startsWith('https://realtime.erydu.com/media/learning/')) return null;
  // A2 Home and Neighborhood is a 540×180 illustration. The old forced
  // 112×112 square reduced it to a tiny 112×37 strip. Preserve the original
  // aspect ratio while still constraining square art on phones/desktops.
  return <img
    src={url}
    alt={alt || ''}
    loading="lazy"
    className={hero ? 'block object-contain mx-auto mb-3' : 'block object-contain shrink-0'}
    style={{
      width: 'auto', height: 'auto',
      maxWidth: hero ? 'min(100%, 420px)' : '112px',
      maxHeight: hero ? '176px' : '100px',
    }}
    onError={e => { e.currentTarget.hidden = true; }}
  />;
}
