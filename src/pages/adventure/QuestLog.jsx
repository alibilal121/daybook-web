import { uiText } from "../../lib/uiText.js";
// QuestLog.jsx — the ledger. Active, ready-to-claim, and claimed quests.

import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import AdventureShell, { useUI, Panel, EmptyState, SectionHeading, chipStyle } from './AdventureShell.jsx';
import { adventureApi } from '../../api/adventure';
import { useLocale } from '../../contexts/LocaleContext';

export default function QuestLog() {
  const UI = useUI();
  const { lang, t } = useLocale();
  const isAr = lang === 'ar';

  const [quests, setQuests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [claiming, setClaiming] = useState(null);

  const load = async () => {
    try { setQuests(await adventureApi.listQuests()); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const claim = async (id) => {
    setClaiming(id);
    try {
      const r = await adventureApi.claimQuest(id);
      toast.success(`+${r.reward_xp} ${lang === 'ar' ? 'نقطة خبرة' : 'XP'} · +${r.reward_gems} 💎`);
      await load();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Claim failed');
    } finally {
      setClaiming(null);
    }
  };

  if (loading) return (
    <AdventureShell title_en="Quests" title_ar="المهام">
      <Panel><div style={{ textAlign: 'center', color: UI.textDim, padding: 20 }}>…</div></Panel>
    </AdventureShell>
  );

  const ready   = quests.filter(q => !q.claimed && q.complete);
  const active  = quests.filter(q => !q.claimed && !q.complete);
  const claimed = quests.filter(q => q.claimed);

  return (
    <AdventureShell
      titleKey="adv.questLog"
      subtitle={`${t('adv.questsActive', { n: active.length })} · ${t('adv.questsReady', { n: ready.length })}`}
    >
      {quests.length === 0 ? (
        <EmptyState icon="📜" enKey="adv.noQuests" />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>

          {ready.length > 0 && (
            <section>
              <SectionHeading enKey="adv.readyToClaim" count={ready.length} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {ready.map(q => <QuestCard key={q.id} q={q} UI={UI} isAr={isAr} highlight onClaim={() => claim(q.id)} claiming={claiming === q.id} />)}
              </div>
            </section>
          )}

          {active.length > 0 && (
            <section>
              <SectionHeading enKey="adv.active" count={active.length} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {active.map(q => <QuestCard key={q.id} q={q} UI={UI} isAr={isAr} />)}
              </div>
            </section>
          )}

          {claimed.length > 0 && (
            <section>
              <SectionHeading enKey="adv.completed" count={claimed.length} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {claimed.map(q => <QuestCard key={q.id} q={q} UI={UI} isAr={isAr} claimed />)}
              </div>
            </section>
          )}
        </div>
      )}
    </AdventureShell>
  );
}

function QuestCard({ q, UI, isAr, highlight, claimed, onClaim, claiming }) {
  const { t } = useLocale();
  const target = Number(q.requirement_json?.count || q.target || 1) || 1;
  const progress = Math.min(q.progress || 0, target);
  const pct = Math.round(progress / target * 100);

  return (
    <div style={{
      background: highlight
        ? `linear-gradient(135deg, rgba(232,200,122,0.18), rgba(7,9,22,0.88))`
        : 'rgba(7,9,22,0.75)',
      backdropFilter: UI.blur,
      WebkitBackdropFilter: UI.blur,
      border: `1px solid ${highlight ? UI.edgeLit : UI.edge}`,
      borderRadius: 6,
      padding: '18px 22px 16px',
      opacity: claimed ? 0.62 : 1,
      transition: 'all 0.2s',
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        gap: 16,
      }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            marginBottom: 4,
          }}>
            <span style={{ fontSize: 18 }}>{claimed ? '⭐' : highlight ? '✨' : '📜'}</span>
            <div style={{
              fontFamily: UI.serif,
              fontSize: 17,
              fontWeight: 600,
              color: highlightedColor(UI, claimed, highlight),
              letterSpacing: 0.3,
            }}>
              {q.title_en}
            </div>
          </div>
          {q.title_ar && (
            <div style={{
              fontFamily: UI.arabic,
              fontSize: 14,
              color: UI.textDim,
              direction: 'rtl',
              marginBottom: 8,
            }}>
              {q.title_ar}
            </div>
          )}
          {q.description_ar && !isAr && (
            <div style={{
              fontFamily: UI.arabic,
              fontSize: 12,
              color: UI.textDim,
              direction: 'rtl',
              lineHeight: 1.5,
              marginBottom: 8,
            }}>
              {q.description_ar}
            </div>
          )}
          {isAr && q.title_en && q.description_ar == null && (
            <div style={{
              fontFamily: UI.sans,
              fontSize: 12,
              color: UI.textDim,
              lineHeight: 1.5,
              marginBottom: 8,
            }}>
              {q.title_en}
            </div>
          )}

          {/* progress */}
          {!claimed && (
            <div style={{ marginTop: 10 }}>
              <div style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 10.5,
                letterSpacing: 1.2,
                textTransform: 'uppercase',
                color: UI.goldDim,
                fontFamily: UI.sans,
                fontWeight: 700,
                marginBottom: 6,
              }}>
                <span>{t('adv.progress')}</span>
                <span>{progress} / {target}</span>
              </div>
              <div style={{
                height: 3,
                background: 'rgba(232,200,122,0.10)',
                borderRadius: 2,
                overflow: 'hidden',
              }}>
                <div style={{
                  width: `${pct}%`,
                  height: '100%',
                  background: `linear-gradient(90deg, rgba(232,200,122,0.4), ${UI.goldLit})`,
                  transition: 'width 0.6s',
                }} />
              </div>
            </div>
          )}
        </div>

        {/* reward + action */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
          gap: 8,
          flexShrink: 0,
        }}>
          <div style={{ display: 'flex', gap: 6 }}>
            <span style={chipStyle(UI)}>+{q.reward_xp}{uiText(" XP")}</span>
            <span style={chipStyle(UI)}>+{q.reward_gems} 💎</span>
          </div>
          {highlight && !claimed && (
            <button
              onClick={onClaim}
              disabled={claiming}
              style={{
                padding: '8px 18px',
                borderRadius: 999,
                border: 'none',
                background: `linear-gradient(135deg, ${UI.goldLit}, #C4765A)`,
                color: UI.ink,
                fontFamily: UI.sans,
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: 1.4,
                textTransform: 'uppercase',
                cursor: claiming ? 'wait' : 'pointer',
                boxShadow: '0 8px 24px rgba(232,200,122,0.35)',
                opacity: claiming ? 0.6 : 1,
              }}
            >
              {claiming ? '…' : t('adv.claim')}
            </button>
          )}
          {claimed && (
            <span style={{ ...chipStyle(UI), opacity: 0.7 }}>
              {t('adv.claimed')}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function highlightedColor(UI, claimed, highlight) {
  if (claimed) return UI.textDim;
  if (highlight) return UI.goldLit;
  return UI.text;
}
