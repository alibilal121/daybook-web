import { uiText } from "../../lib/uiText.js";
// Passport.jsx — every book the player is enrolled in, unlocked or locked,
// displayed as a curated collection.

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdventureShell, { useUI, Panel, SectionHeading, chipStyle } from './AdventureShell.jsx';
import { adventureApi } from '../../api/adventure';
import { useLocale } from '../../contexts/LocaleContext';

export default function Passport() {
  const UI = useUI();
  const { lang, t } = useLocale();
  const nav = useNavigate();
  const isAr = lang === 'ar';

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adventureApi.getPassport()
      .then(setRows)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const unlockedCount = rows.filter(r => r.unlocked).length;
  const total = rows.length;
  const pct = total ? Math.round(unlockedCount / total * 100) : 0;

  return (
    <AdventureShell
      titleKey="adv.passport"
      subtitle={t('adv.discoveredOf', { n: unlockedCount, total })}
      wide
    >
      {/* master progress */}
      <Panel style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 12 }}>
          <div style={chipStyle(UI)}>{pct}%</div>
          <div style={{
            flex: 1,
            height: 4,
            background: 'rgba(232,200,122,0.10)',
            borderRadius: 3,
            overflow: 'hidden',
          }}>
            <div style={{
              width: `${pct}%`,
              height: '100%',
              background: `linear-gradient(90deg, rgba(232,200,122,0.4), ${UI.goldLit})`,
              transition: 'width 0.8s cubic-bezier(0.16,1,0.3,1)',
              boxShadow: `0 0 12px ${UI.goldDim}`,
            }} />
          </div>
        </div>
        <div style={{
          fontFamily: UI.sans,
          fontSize: 12,
          color: UI.textDim,
          letterSpacing: 0.4,
        }}>
          {isAr
            ? 'افتح المزيد من المواقع بإكمال الدروس'
            : uiText("Unlock more locations by completing lessons")}
        </div>
      </Panel>

      {loading ? (
        <Panel><div style={{ textAlign: 'center', color: UI.textDim, padding: 20 }}>…</div></Panel>
      ) : total === 0 ? (
        <Panel><div style={{ textAlign: 'center', color: UI.textDim }}>{t('adv.noLocations')}</div></Panel>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
          gap: 14,
        }}>
          {rows.map(r => {
            const tEn = r.title_en || '';
            const tAr = r.title_ar || '';
            const locked = !r.unlocked;
            return (
              <div
                key={r.id}
                onClick={() => r.unlocked && nav(`/adventure?book=${r.id}`)}
                style={{
                  cursor: r.unlocked ? 'pointer' : 'default',
                  background: r.unlocked
                    ? 'linear-gradient(160deg, rgba(232,200,122,0.14), rgba(7,9,22,0.88))'
                    : 'rgba(7,9,22,0.65)',
                  border: `1px solid ${r.unlocked ? UI.edgeLit : UI.edge}`,
                  borderRadius: 5,
                  padding: '20px 20px 16px',
                  transition: 'all 0.24s cubic-bezier(0.16,1,0.3,1)',
                  opacity: locked ? 0.55 : 1,
                  position: 'relative',
                  overflow: 'hidden',
                }}
                onMouseEnter={e => {
                  if (r.unlocked) {
                    e.currentTarget.style.transform = 'translateY(-3px)';
                    e.currentTarget.style.boxShadow = '0 20px 44px rgba(0,0,0,0.5)';
                  }
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.transform = '';
                  e.currentTarget.style.boxShadow = '';
                }}
              >
                {/* unlock_order badge */}
                <div style={{
                  position: 'absolute', top: 12, right: 12,
                  width: 26, height: 26, borderRadius: '50%',
                  background: r.unlocked
                    ? `linear-gradient(135deg, ${UI.goldLit}, #C9A15A)`
                    : 'rgba(232,200,122,0.10)',
                  color: r.unlocked ? UI.ink : UI.goldDim,
                  fontFamily: UI.sans,
                  fontSize: 10.5, fontWeight: 800,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  border: r.unlocked ? 'none' : `1px solid ${UI.edge}`,
                }}>
                  {r.unlock_order + 1}
                </div>

                {/* gem icon */}
                <div style={{
                  width: 52, height: 52, marginBottom: 14,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 34,
                  filter: r.unlocked ? 'none' : 'grayscale(1)',
                  opacity: r.unlocked ? 1 : 0.6,
                }}>
                  {r.unlocked ? '◆' : '🔒'}
                </div>

                <div style={{
                  fontFamily: UI.serif,
                  fontSize: 17,
                  fontWeight: 600,
                  color: r.unlocked ? UI.goldLit : UI.textDim,
                  letterSpacing: 0.3,
                  marginBottom: 4,
                }}>
                  {tEn}
                </div>
                {tAr && (
                  <div style={{
                    fontFamily: UI.arabic,
                    fontSize: 15,
                    color: r.unlocked ? UI.text : UI.textDim,
                    direction: 'rtl',
                    lineHeight: 1.3,
                  }}>
                    {tAr}
                  </div>
                )}

                {r.unlocked && r.fact_text_en && (
                  <div style={{
                    marginTop: 12,
                    paddingTop: 10,
                    borderTop: `1px solid ${UI.edge}`,
                    fontFamily: UI.sans,
                    fontSize: 11,
                    lineHeight: 1.55,
                    color: UI.textDim,
                  }}>
                    {r.fact_text_en}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </AdventureShell>
  );
}
