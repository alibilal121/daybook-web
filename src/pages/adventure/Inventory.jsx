// Inventory.jsx — the satchel. Every artifact the student has collected.

import { useEffect, useState } from 'react';
import AdventureShell, { useUI, Panel, EmptyState, chipStyle } from './AdventureShell.jsx';
import { adventureApi } from '../../api/adventure';
import { useLocale } from '../../contexts/LocaleContext';

const RARITY = {
  common:    { color: '#9CA3AF', accent: '#D1D5DB', label: { en: 'Common',    ar: 'عادي' } },
  uncommon:  { color: '#10B981', accent: '#6EE7B7', label: { en: 'Uncommon',  ar: 'غير شائع' } },
  rare:      { color: '#3B82F6', accent: '#93C5FD', label: { en: 'Rare',      ar: 'نادر' } },
  epic:      { color: '#8B5CF6', accent: '#C4B5FD', label: { en: 'Epic',      ar: 'ملحمي' } },
  legendary: { color: '#F59E0B', accent: '#FCD34D', label: { en: 'Legendary', ar: 'أسطوري' } },
};

const TYPE_EMOJI = {
  artifact: '🏺',
  coin:     '🪙',
  key:      '🗝',
  scroll:   '📜',
  weapon:   '⚔️',
  book:     '📖',
  gem:      '💎',
};

export default function Inventory() {
  const UI = useUI();
  const { lang, t } = useLocale();
  const isAr = lang === 'ar';

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [broken, setBroken] = useState({});

  useEffect(() => {
    adventureApi.getInventory()
      .then(setItems)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const totalCount = items.reduce((a, b) => a + (b.quantity || 1), 0);

  return (
    <AdventureShell
      titleKey="adv.satchel"
      subtitle={`${t('adv.itemsCount', { n: items.length })} · ${t('adv.itemsTotal', { n: totalCount })}`}
      wide
    >
      {loading ? (
        <Panel><div style={{ textAlign: 'center', color: UI.textDim, padding: 20 }}>…</div></Panel>
      ) : items.length === 0 ? (
        <EmptyState
          icon="🎒"
          en="Your satchel is empty"
          ar="حقيبتك فارغة"
        />
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
          gap: 16,
        }}>
          {items.map(it => {
            const r = RARITY[it.rarity] || RARITY.common;
            const emoji = TYPE_EMOJI[it.item_type] || '✦';
            const useImg = it.icon_url && !broken[it.id];
            return (
              <div key={it.id} style={{
                background: `linear-gradient(180deg, rgba(7,9,22,0.9), rgba(7,9,22,0.75))`,
                border: `1px solid ${UI.edge}`,
                borderRadius: 6,
                padding: '20px 18px 16px',
                position: 'relative',
                overflow: 'hidden',
                transition: 'all 0.24s',
              }}>
                {/* rarity bar */}
                <div style={{
                  position: 'absolute',
                  top: 0, left: 0, right: 0, height: 3,
                  background: `linear-gradient(90deg, transparent, ${r.color}, transparent)`,
                }} />

                {/* icon */}
                <div style={{
                  width: 88, height: 88, margin: '0 auto 14px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  borderRadius: '50%',
                  background: `radial-gradient(circle at 50% 50%, ${r.color}22, transparent 70%)`,
                  border: `1px solid ${r.color}55`,
                  boxShadow: `inset 0 0 24px ${r.color}22`,
                }}>
                  {useImg ? (
                    <img
                      src={it.icon_url}
                      alt=""
                      onError={() => setBroken(b => ({ ...b, [it.id]: true }))}
                      style={{ width: 56, height: 56, objectFit: 'contain' }}
                    />
                  ) : (
                    <span style={{ fontSize: 40 }}>{emoji}</span>
                  )}
                </div>

                {/* name */}
                <div style={{
                  textAlign: 'center',
                  fontFamily: UI.serif,
                  fontSize: 15.5,
                  fontWeight: 600,
                  color: UI.goldLit,
                  letterSpacing: 0.3,
                  lineHeight: 1.25,
                }}>
                  {it.title_en}
                </div>
                {it.title_ar && (
                  <div style={{
                    textAlign: 'center',
                    fontFamily: UI.arabic,
                    fontSize: 13.5,
                    color: UI.textDim,
                    direction: 'rtl',
                    marginTop: 2,
                  }}>
                    {it.title_ar}
                  </div>
                )}

                {/* footer */}
                <div style={{
                  marginTop: 14,
                  paddingTop: 10,
                  borderTop: `1px solid ${UI.edge}`,
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                }}>
                  <span style={{
                    fontFamily: UI.sans,
                    fontSize: 9.5,
                    fontWeight: 800,
                    letterSpacing: 1.6,
                    textTransform: 'uppercase',
                    color: r.color,
                  }}>
                    {isAr ? r.label.ar : r.label.en}
                  </span>
                  {it.quantity > 1 && (
                    <span style={chipStyle(UI)}>×{it.quantity}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AdventureShell>
  );
}
