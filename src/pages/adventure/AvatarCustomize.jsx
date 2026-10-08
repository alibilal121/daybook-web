import { uiText } from "../../lib/uiText.js";
import { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { adventureApi } from '../../api/adventure';
import { drawCharacter } from './engine/character.js';
import RiderPicker, { readStoredRider, storeRider } from './RiderPicker.jsx';
import NameInline from './NameInline.jsx';
import { useLocale } from '../../contexts/LocaleContext';

import SoundPicker from './SoundPicker.jsx';
/* ------------------------------------------------------------------ */
/* Outfit sub-tabs (accessories are their own section)                 */
/* ------------------------------------------------------------------ */
const OUTFIT_TABS = [
  { key: 'hair',          get label() { return uiText("Hair"); } },
  { key: 'outfit_top',    get label() { return uiText("Top"); } },
  { key: 'outfit_bottom', get label() { return uiText("Bottom"); } },
];

/* ------------------------------------------------------------------ */
/* Cosmetic → renderer style maps                                      */
/* ------------------------------------------------------------------ */
const HAIR_KNOWN = {
  'cos-hair-1': { type: 'messy',      primary: '#2B1E17', secondary: '#1A120D' },
  'cos-hair-2': { type: 'sweep',      primary: '#3B2418', secondary: '#241209' },
  'cos-hair-3': { type: 'high-bun',   primary: '#5C3A22', secondary: '#3E2513' },
  'cos-hair-4': { type: 'twin-tails', primary: '#2A1810', secondary: '#1A0C06' },
  'cos-hair-5': { type: 'ponytail',   primary: '#6B3B22', secondary: '#4A2814' },
  'cos-hair-6': { type: 'hat',        primary: '#8B2E2E', secondary: '#5C1E1E' },
  'cos-hair-7': { type: 'bushy',      primary: '#4A2E1F', secondary: '#2E1A10' },
  'cos-hair-8': { type: 'leaf-crown', primary: '#5C3A22', secondary: '#3E2513' },
};
const TOP_KNOWN = {
  'cos-top-1': { primary: '#4A7AB5', secondary: '#2E4E7E', trim: '#F0CE86', cape: null },
  'cos-top-2': { primary: '#8B4A8B', secondary: '#5C2E5C', trim: '#F7DCA0', cape: '#6B2E6B' },
  'cos-top-3': { primary: '#C4765A', secondary: '#7A3A22', trim: '#F0CE86', cape: '#8B3A1A' },
  'cos-top-4': { primary: '#3E8C82', secondary: '#1F4F4C', trim: '#F0CE86', cape: null },
  'cos-top-5': { primary: '#C06A3E', secondary: '#7A3A22', trim: '#F7DCA0', cape: '#8B4A22' },
  'cos-top-6': { primary: '#5C6BC0', secondary: '#2E3A7E', trim: '#F0CE86', cape: '#3E4A9E' },
};
const BOTTOM_COLORS = ['#3B2A1A','#5C2E5C','#2E4E7E','#1F4F4C','#7A3A22','#4A3A6E','#8E2431'];
const ACC_SHAPES = ['gem','star','ring','leaf','bell','book'];
const ACC_COLORS = ['#F5DCA0','#7FD8C8','#E88A9B','#D0E8FF','#E8C87A','#FFE0B8'];

function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function hairFrom(cos) {
  if (!cos) return null;
  if (HAIR_KNOWN[cos.id]) return HAIR_KNOWN[cos.id];
  const k = hashStr(cos.id);
  const types = ['messy','sweep','bushy','high-bun','twin-tails','ponytail','hat','leaf-crown'];
  const cols = ['#2B1E17','#3B2418','#5C3A22','#2A1810','#6B3B22','#8B2E2E','#4A2E1F','#C4571F'];
  return { type: types[k % types.length], primary: cols[k % cols.length] };
}
function topFrom(cos) {
  if (!cos) return null;
  if (TOP_KNOWN[cos.id]) return TOP_KNOWN[cos.id];
  const palettes = Object.values(TOP_KNOWN);
  return palettes[hashStr(cos.id) % palettes.length];
}
function bottomFrom(cos) {
  if (!cos) return null;
  return { color: BOTTOM_COLORS[hashStr(cos.id) % BOTTOM_COLORS.length] };
}
function accessoryFrom(cos) {
  if (!cos) return null;
  const k = hashStr(cos.id);
  return { type: ACC_SHAPES[k % ACC_SHAPES.length], color: ACC_COLORS[(k >>> 3) % ACC_COLORS.length] };
}

/* ------------------------------------------------------------------ */
/* Big preview                                                         */
/* ------------------------------------------------------------------ */
function Preview({ variant, hair, top, bottom, accessory }) {
  const ref = useRef(null);
  useEffect(() => {
    const cvs = ref.current; if (!cvs) return;
    const ctx = cvs.getContext('2d');
    const base = { code: 'boy', style: 'broomrider', variant };
    const trail = [];
    let ct = 0, raf = 0;
    function draw() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = cvs.clientWidth, H = cvs.clientHeight;
      if (cvs.width !== W * dpr || cvs.height !== H * dpr) {
        cvs.width = W * dpr; cvs.height = H * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ct += 0.016;
      ctx.clearRect(0, 0, W, H);

      const bg = ctx.createRadialGradient(W / 2, H * 0.42, 0, W / 2, H * 0.42, Math.max(W, H) * 0.7);
      bg.addColorStop(0, 'rgba(232,200,122,0.22)');
      bg.addColorStop(0.4, 'rgba(120,90,200,0.14)');
      bg.addColorStop(1, 'rgba(10,8,26,0)');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = 'rgba(255,246,224,0.5)';
      for (let i = 0; i < 48; i++) {
        const sx = (i * 137 + 23) % W;
        const sy = (i * 83 + 11) % H;
        ctx.fillRect(sx, sy, i % 7 === 0 ? 2 : 1, i % 7 === 0 ? 2 : 1);
      }

      const targetHeight = H * 0.85;
      const scale = targetHeight / 90;
      ctx.save();
      ctx.translate(W / 2, H * 0.8);
      ctx.scale(scale, scale);

      trail.unshift({ x: -34, y: 4 });
      if (trail.length > 16) trail.pop();
      for (let i = 0; i < trail.length; i++) trail[i].x -= 1.1;

      drawCharacter(ctx, 0, 0, ct, 0, 0.25, trail, base, hair, top, bottom, accessory);
      ctx.restore();
      raf = requestAnimationFrame(draw);
    }
    draw();
    return () => cancelAnimationFrame(raf);
  }, [variant, hair, top, bottom, accessory]);
  return <canvas ref={ref} style={{ display: 'block', width: '100%', height: '100%', minHeight: 280 }} />;
}

/* ------------------------------------------------------------------ */
/* Cosmetic tile                                                       */
/* ------------------------------------------------------------------ */
function CosmeticTile({ variant, hair, top, bottom, accessory, cos, isOwned, isEquipped, gems, onEquip, onBuy, saving }) {
  const ref = useRef(null);
  useEffect(() => {
    const cvs = ref.current; if (!cvs) return;
    const ctx = cvs.getContext('2d');
    const base = { code: 'boy', style: 'broomrider', variant };
    let ct = 0, raf = 0;
    function draw() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = cvs.clientWidth, H = cvs.clientHeight;
      if (cvs.width !== W * dpr || cvs.height !== H * dpr) {
        cvs.width = W * dpr; cvs.height = H * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ct += 0.016;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(10,8,26,0.35)';
      ctx.fillRect(0, 0, W, H);
      const scale = (H * 0.95) / 90;
      ctx.save();
      ctx.translate(W / 2, H * 0.86);
      ctx.scale(scale, scale);
      drawCharacter(ctx, 0, 0, ct, 0, 0.2, [], base, hair, top, bottom, accessory);
      ctx.restore();
      raf = requestAnimationFrame(draw);
    }
    draw();
    return () => cancelAnimationFrame(raf);
  }, [variant, hair, top, bottom, accessory]);

  const price = Number(cos.unlock_price_gems || 0);
  const canAfford = gems >= price;

  return (
    <div
      style={{
        background: isEquipped ? 'rgba(232,200,122,0.14)' : 'rgba(12,14,30,0.55)',
        border: '1.5px solid ' + (isEquipped ? 'rgba(232,200,122,0.85)' : 'rgba(232,200,122,0.18)'),
        borderRadius: 12,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        transition: 'all 0.2s',
      }}
    >
      <div style={{ aspectRatio: '1 / 1', width: '100%' }}>
        <canvas ref={ref} style={{ display: 'block', width: '100%', height: '100%' }} />
      </div>
      <div
        style={{
          padding: '8px 10px 10px',
          fontFamily: '"Inter", system-ui, sans-serif',
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
        }}
      >
        <div
          style={{
            color: '#F0E4C8', fontSize: 11, fontWeight: 600,
            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          }}
        >
          {cos.title_en || cos.title_ar || cos.id}
        </div>
        {isOwned ? (
          <button
            onClick={() => onEquip(cos)}
            disabled={saving}
            style={{
              height: 26, borderRadius: 6,
              border: isEquipped ? 'none' : '1px solid rgba(232,200,122,0.28)',
              background: isEquipped
                ? 'linear-gradient(135deg,#E8A05C,#C4765A)'
                : 'rgba(255,255,255,0.05)',
              color: isEquipped ? '#1a1208' : '#F0E4C8',
              fontSize: 10, fontWeight: 700, letterSpacing: 0.8,
              cursor: saving ? 'wait' : 'pointer',
            }}
          >
            {isEquipped ? '✓' : uiText("EQUIP")}
          </button>
        ) : (
          <button
            onClick={() => onBuy(cos)}
            disabled={saving || !canAfford}
            style={{
              height: 26, borderRadius: 6, border: 'none',
              background: canAfford
                ? 'linear-gradient(135deg,#7FD8C8,#4A9AB5)'
                : 'rgba(127,216,200,0.25)',
              color: '#0a0a1a',
              fontSize: 10, fontWeight: 700,
              cursor: canAfford && !saving ? 'pointer' : 'not-allowed',
              opacity: canAfford ? 1 : 0.5,
            }}
          >
            💎 {price}
          </button>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Section switcher — Outfit | Accessories                             */
/* ------------------------------------------------------------------ */
function SectionTabs({ value, onChange }) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 4,
        padding: 4,
        borderRadius: 12,
        background: 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(232,200,122,0.14)',
      }}
    >
      {[
        { key: 'outfit',      get label() { return uiText("Outfit"); } },
        { key: 'accessories', get label() { return uiText("Accessories"); } },
      ].map((s) => {
        const on = value === s.key;
        return (
          <button
            key={s.key}
            onClick={() => onChange(s.key)}
            style={{
              height: 38,
              borderRadius: 9,
              border: 'none',
              background: on
                ? 'linear-gradient(135deg,#E8A05C,#C4765A)'
                : 'transparent',
              color: on ? '#1a1208' : 'rgba(240,228,200,0.65)',
              fontFamily: '"Inter", system-ui, sans-serif',
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: 0.6,
              cursor: 'pointer',
              transition: 'all 0.2s',
              boxShadow: on ? '0 4px 14px rgba(232,200,122,0.28)' : 'none',
            }}
          >
            {s.label}
          </button>
        );
      })}
    </div>
  );
}

/* ================================================================== */
export default function AvatarCustomize() {
  const { t, lang } = useLocale();
  const [avatar, setAvatar]         = useState(null);
  const [cosmetics, setCosmetics]   = useState([]);
  const [gems, setGems]             = useState(0);
  const [section, setSection]       = useState('outfit');   // 'outfit' | 'accessories'
  const [tab, setTab]               = useState('hair');      // used when section === 'outfit'
  const [saving, setSaving]         = useState(false);
  const [rider, setRider]           = useState(() => readStoredRider());
  const [name, setName]             = useState('');
  const [nameSaving, setNameSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const [avR, csR, prR] = await Promise.allSettled([
        adventureApi.getMyAvatar(),
        adventureApi.listCosmetics(),
        adventureApi.getMyProfile ? adventureApi.getMyProfile() : Promise.resolve(null),
      ]);

      let av = avR.status === 'fulfilled' ? avR.value : null;

      // Auto-create a base for first-time users
      if (!av || !av.base_code) {
        try {
          const bases = await adventureApi.listBases();
          if (bases && bases[0]) {
            await adventureApi.selectAvatar(bases[0].id);
            av = await adventureApi.getMyAvatar();
          }
        } catch { /* silent */ }
      }

      setAvatar(av);
      if (csR.status === 'fulfilled') setCosmetics(csR.value || []);
      if (prR.status === 'fulfilled' && prR.value) {
        const p = prR.value;
        setName(p.display_name || p.name || p.username || '');
      }

      try {
        const gs = await (await fetch('/api/gamification/summary', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token') || ''}` }
        })).json();
        setGems(gs.gems || 0);
      } catch { setGems(0); }
    } catch (e) {
      console.error(e);
      toast.error(t('adventure.couldNotLoad'));
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { storeRider(rider); }, [rider]);

  const saveName = useCallback(async (next) => {
    if (!adventureApi.updateProfile) { setName(next); return; }
    setNameSaving(true);
    try {
      await adventureApi.updateProfile({ display_name: next });
      setName(next);
    } catch { /* silent */ }
    finally { setNameSaving(false); }
  }, []);

  if (!avatar) {
    return (
      <div style={{
        position: 'fixed', inset: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: '#05071A', color: 'rgba(240,228,200,0.55)',
        fontFamily: '"Inter", system-ui, sans-serif',
      }}>{uiText("Loading…")}</div>
    );
  }

  const owned = (() => {
    try {
      return typeof avatar.owned_cosmetic_ids === 'string'
        ? JSON.parse(avatar.owned_cosmetic_ids)
        : (avatar.owned_cosmetic_ids || []);
    } catch { return []; }
  })();

  const equippedMap = {
    hair:          avatar.equipped_hair_id,
    outfit_top:    avatar.equipped_top_id,
    outfit_bottom: avatar.equipped_bottom_id,
    accessory:     avatar.equipped_accessory_id,
  };

  const byId = (id) => cosmetics.find((c) => c.id === id) || null;

  const equippedHair      = hairFrom(byId(equippedMap.hair));
  const equippedTop       = topFrom(byId(equippedMap.outfit_top));
  const equippedBottom    = bottomFrom(byId(equippedMap.outfit_bottom));
  const equippedAccessory = accessoryFrom(byId(equippedMap.accessory));

  const equip = async (layer, cosmeticId) => {
    setSaving(true);
    try {
      const body = {
        hairId:      layer === 'hair'          ? (equippedMap.hair          === cosmeticId ? null : cosmeticId) : equippedMap.hair,
        topId:       layer === 'outfit_top'    ? (equippedMap.outfit_top    === cosmeticId ? null : cosmeticId) : equippedMap.outfit_top,
        bottomId:    layer === 'outfit_bottom' ? (equippedMap.outfit_bottom === cosmeticId ? null : cosmeticId) : equippedMap.outfit_bottom,
        accessoryId: layer === 'accessory'     ? (equippedMap.accessory     === cosmeticId ? null : cosmeticId) : equippedMap.accessory,
      };
      const updated = await adventureApi.equipAvatar(body);
      setAvatar(updated);
    } catch {
      toast.error(t('adventure.failedToEquip'));
    } finally { setSaving(false); }
  };

  const buy = async (cosmetic) => {
    if (!confirm(lang === 'ar' ? `شراء «${cosmetic.title_ar || cosmetic.title_en}» مقابل ${cosmetic.unlock_price_gems} 💎؟` : `Buy "${cosmetic.title_en}" for ${cosmetic.unlock_price_gems} 💎?`)) return;
    setSaving(true);
    try {
      const r = await adventureApi.buyCosmetic(cosmetic.id);
      toast.success(lang === 'ar' ? `تم الشراء! -${r.gems_spent} 💎` : `Purchased! -${r.gems_spent} 💎`);
      await load();
    } catch (e) {
      toast.error(e.response?.data?.error || 'Purchase failed');
    } finally { setSaving(false); }
  };

  /* Candidate style for a specific cosmetic preview */
  const previewOf = (cos) => {
    const s = { hair: equippedHair, top: equippedTop, bottom: equippedBottom, accessory: equippedAccessory };
    if (!cos) return s;
    if (cos.layer_type === 'hair')               s.hair      = hairFrom(cos);
    else if (cos.layer_type === 'outfit_top')    s.top       = topFrom(cos);
    else if (cos.layer_type === 'outfit_bottom') s.bottom    = bottomFrom(cos);
    else if (cos.layer_type === 'accessory')     s.accessory = accessoryFrom(cos);
    return s;
  };

  /* Which grid to show */
  const activeLayer =
    section === 'accessories' ? 'accessory' : tab;
  const currentCosmetics =
    cosmetics.filter((c) => c.layer_type === activeLayer);
  const equippedForLayer = equippedMap[activeLayer];

  return (
    <div style={{
      position: 'fixed', inset: 0, background: '#05071A', color: '#F0E4C8',
      display: 'flex', flexDirection: 'column', overflow: 'hidden',
    }}>
      {/* ---------- TOP BAR ---------- */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        gap: 16, padding: '14px 22px',
        borderBottom: '1px solid rgba(232,200,122,0.14)',
        background: 'rgba(10,8,26,0.72)', backdropFilter: 'blur(12px)',
        flexShrink: 0,
      }}>
        <NameInline value={name} onCommit={saveName} loading={nameSaving} />

        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <Link to="/adventure" style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            padding: '8px 14px', borderRadius: 999,
            background: 'rgba(232,200,122,0.08)',
            border: '1px solid rgba(232,200,122,0.28)',
            color: '#F0E4C8', textDecoration: 'none',
            fontFamily: '"Inter", system-ui, sans-serif',
            fontSize: 12, letterSpacing: 0.6,
          }}>{uiText("← Back")}</Link>

          <div style={{
            padding: '8px 14px', borderRadius: 999,
            background: 'rgba(232,200,122,0.1)',
            border: '1px solid rgba(232,200,122,0.3)',
            color: '#F5DCA0',
            fontFamily: '"Inter", system-ui, sans-serif',
            fontWeight: 700, fontSize: 13, letterSpacing: 0.4,
          }}>💎 {gems}</div>
        </div>
      </div>

      {/* ---------- MAIN ---------- */}
      <div
        className="customize-grid"
        style={{
          flex: 1, display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 440px)',
          overflow: 'hidden',
        }}
      >
        {/* Left — big preview */}
        <div style={{
          position: 'relative',
          background: 'radial-gradient(ellipse at 50% 45%, rgba(60,40,110,0.35), rgba(5,7,26,1))',
          overflow: 'hidden',
        }}>
          <Preview
            variant={rider}
            hair={equippedHair}
            top={equippedTop}
            bottom={equippedBottom}
            accessory={equippedAccessory}
          />
        </div>

        {/* Right — controls */}
        <div style={{
          borderLeft: '1px solid rgba(232,200,122,0.14)',
          background: 'rgba(10,8,26,0.85)',
          backdropFilter: 'blur(14px)',
          overflowY: 'auto',
          padding: '20px 22px 24px',
          display: 'flex', flexDirection: 'column', gap: 18,
        }}>

          {/* Character section */}
          <RiderPicker value={rider} onChange={setRider} label={t('adv.character')} />

          {/* Section segmented control */}
          <div>
            <div style={{
              fontSize: 11, letterSpacing: 2, textTransform: 'uppercase',
              color: 'rgba(240,228,200,0.4)',
              fontFamily: '"Inter", system-ui, sans-serif',
              marginBottom: 8,
            }}>{uiText("Customize")}</div>
            <SectionTabs value={section} onChange={setSection} />
          </div>

          {/* Outfit sub-tabs (hidden when section === 'accessories') */}
          {section === 'outfit' && (
            <div style={{ display: 'flex', gap: 6 }}>
              {OUTFIT_TABS.map((t) => {
                const on = tab === t.key;
                return (
                  <button
                    key={t.key}
                    onClick={() => setTab(t.key)}
                    style={{
                      flex: '1 1 0', height: 32, borderRadius: 8,
                      border: '1px solid ' + (on ? 'rgba(232,200,122,0.85)' : 'rgba(232,200,122,0.2)'),
                      background: on
                        ? 'rgba(232,200,122,0.14)'
                        : 'rgba(255,255,255,0.03)',
                      color: on ? '#F5DCA0' : 'rgba(240,228,200,0.7)',
                      fontFamily: '"Inter", system-ui, sans-serif',
                      fontSize: 11, fontWeight: 700, letterSpacing: 0.6,
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                    }}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          )}

          {/* Cosmetic grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))',
            gap: 10,
          }}>
            {/* None tile */}
            <button
              onClick={() => equippedForLayer && equip(activeLayer, equippedForLayer)}
              style={{
                aspectRatio: '1 / 1', borderRadius: 12,
                border: '1.5px dashed ' + (!equippedForLayer ? 'rgba(232,200,122,0.85)' : 'rgba(232,200,122,0.28)'),
                background: !equippedForLayer ? 'rgba(232,200,122,0.14)' : 'rgba(12,14,30,0.55)',
                cursor: equippedForLayer ? 'pointer' : 'default',
                color: 'rgba(240,228,200,0.65)',
                fontFamily: '"Inter", system-ui, sans-serif',
                fontSize: 10, letterSpacing: 1.2,
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                gap: 6, padding: 10,
              }}
            >
              <svg width="26" height="26" viewBox="0 0 28 28" fill="none">
                <circle cx="14" cy="14" r="11" stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 3" opacity="0.55" />
                <line x1="7" y1="21" x2="21" y2="7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity="0.75" />
              </svg>{uiText("None")}</button>

            {currentCosmetics.map((c) => {
              const isOwned = owned.includes(c.id) || c.is_default == 1 || Number(c.unlock_price_gems) === 0;
              const isEquipped = equippedForLayer === c.id;
              const preview = previewOf(c);
              return (
                <CosmeticTile
                  key={c.id}
                  variant={rider}
                  cos={c}
                  isOwned={isOwned}
                  isEquipped={isEquipped}
                  gems={gems}
                  saving={saving}
                  onEquip={() => equip(activeLayer, c.id)}
                  onBuy={() => buy(c)}
                  {...preview}
                />
              );
            })}
          </div>

          <div>
            <div style={{
              fontSize: 11, letterSpacing: 2, textTransform: 'uppercase',
              color: 'rgba(240,228,200,0.4)',
              fontFamily: '"Inter", system-ui, sans-serif',
              marginBottom: 8,
            }}>{uiText("Sound")}</div>
          </div>

          <div>
            <div style={{
              fontSize: 11, letterSpacing: 2, textTransform: 'uppercase',
              color: 'rgba(240,228,200,0.4)',
              fontFamily: '"Inter", system-ui, sans-serif',
              marginBottom: 8,
            }}>{uiText("Sound")}</div>
            <SoundPicker label={null} />
          </div>

          <Link
            to="/adventure"
            style={{
              display: 'block', height: 46, lineHeight: '46px', textAlign: 'center',
              borderRadius: 12,
              background: 'linear-gradient(135deg,#E8A05C,#C4765A)',
              color: '#1a1208',
              fontFamily: '"Inter", system-ui, sans-serif',
              fontWeight: 800, fontSize: 13, letterSpacing: 0.6,
              textDecoration: 'none',
              boxShadow: '0 8px 32px rgba(232,160,92,0.35)',
              marginTop: 4,
            }}
          >{uiText("Done · back to the map")}</Link>
        </div>
      </div>

      <style>{`
        @media (max-width: 820px) {
          .customize-grid {
            grid-template-columns: 1fr !important;
            grid-template-rows: minmax(0, 42vh) minmax(0, 1fr) !important;
          }
        }
      `}</style>
    </div>
  );
}
