import { EryduArt } from '../../components/ui/EryduArt';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  ShoppingBag, Gem, Snowflake, Heart, Zap, Shirt,
} from 'lucide-react';
import api from '../../api/client';
import { useLocale } from '../../contexts/LocaleContext';
import { useSetPageTitle } from '../../contexts/PageTitleContext';

const DEFAULT_ITEMS = [
  { id: 'freeze',  name: 'shop.streakFreeze',  desc: 'shop.streakFreezeDesc', icon: Snowflake, color: 'text-emerald-600', bg: 'bg-emerald-50', price: 200 },
  { id: 'hearts',  name: 'shop.refillHearts',  desc: 'shop.refillHeartsDesc', icon: Heart,     color: 'text-emerald-600', bg: 'bg-emerald-50', price: 350 },
  { id: 'double',  name: 'shop.doubleXp',      desc: 'shop.doubleXpDesc',     icon: Zap,       color: 'text-emerald-600', bg: 'bg-emerald-50', price: 400 },
  { id: 'outfit',  name: 'shop.outfitUnlock',  desc: 'shop.outfitUnlockDesc', icon: Shirt,     color: 'text-emerald-600', bg: 'bg-emerald-50', price: 500 },
];

export default function Shop() {
  const { t } = useLocale();
  const nav = useNavigate();
  useSetPageTitle({ title: t('auto.shop') || 'Shop', icon: '🛍️' });

  const [items, setItems] = useState(DEFAULT_ITEMS);
  const [gems, setGems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState(null);

  useEffect(() => {
    Promise.all([
      api.get('/learning/gem-store/items').catch(() => ({ data: null })),
      api.get('/learning/gamification/summary').catch(() => ({ data: null })),
    ]).then(([itemsRes, summaryRes]) => {
      if (Array.isArray(itemsRes.data) && itemsRes.data.length > 0) {
        setItems(itemsRes.data.map(normalizeItem));
      }
      setGems(summaryRes.data?.gems || 0);
    }).finally(() => setLoading(false));
  }, []);

  const buy = async (item) => {
    if (gems < item.price) {
      toast.error(t('shop.notEnough') || 'Not enough gems');
      return;
    }
    const confirmMsg = (t('shop.confirmBuy') || 'Buy "{name}" for {price} gems?')
      .replace('{name}', t(item.name))
      .replace('{price}', item.price);
    if (!confirm(confirmMsg)) return;

    setBuying(item.id);
    try {
      await api.post('/learning/gem-store/purchase', { itemId: item.id });
      const purchased = (t('shop.purchased') || 'Purchased {name}').replace('{name}', t(item.name));
      toast.success(purchased);
      setGems(g => g - item.price);
    } catch (err) {
      toast.error(err.response?.data?.error || t('shop.purchaseFailed'));
    } finally {
      setBuying(null);
    }
  };

  return (
    <div className="h-full flex flex-col bg-paper">
      <main className="flex-1 overflow-y-auto">
        <div className="w-full px-4 sm:px-6 lg:px-10 py-6 pb-24 max-w-[1600px] mx-auto">

          {/* ─── Hero ─── */}
          <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-6 text-white mb-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center">
                <EryduArt name="gift" size={36} />
              </div>
              <div className="text-[11px] font-semibold tracking-[0.15em] uppercase opacity-80">
                {t('auto.gem_store') || 'Gem store'}
              </div>
            </div>
            <h2 className="text-xl font-semibold tracking-tight mt-2">
              {t('auto.powerups_cosmetics') || 'Powerups & cosmetics'}
            </h2>
            <p className="text-sm opacity-90 mt-1 max-w-md">
              {t('shop.heroBody') || 'Earn gems from quests and lessons. Spend them on things that help you learn faster.'}
            </p>

            {/* Gem balance pill */}
            <div className="mt-4 inline-flex items-center gap-2 rounded-xl bg-white/15 px-3 py-1.5">
              <EryduArt name="gem" size={22} />
              <span className="text-sm font-semibold tabular-nums">{gems}</span>
              <span className="text-[10px] uppercase tracking-wider opacity-80">
                {t('auto.gems') || 'Gems'}
              </span>
            </div>
          </div>

          {/* ─── Items grid ─── */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-3">
              {[1,2,3,4].map(i => (
                <div key={i} className="h-44 bg-surface rounded-2xl border border-line animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-3">
              {items.map(item => (
                <ShopCard
                  key={item.id}
                  item={item}
                  gems={gems}
                  buying={buying === item.id}
                  onBuy={() => buy(item)}
                  t={t}
                />
              ))}
            </div>
          )}

        </div>
      </main>
    </div>
  );
}

function normalizeItem(raw) {
  const iconMap = { freeze: Snowflake, hearts: Heart, double: Zap, outfit: Shirt };
  return {
    id: raw.id || raw.key,
    name: raw.name_key || raw.name || 'shop.item',
    desc: raw.desc_key || raw.desc || '',
    icon: iconMap[raw.id] || ShoppingBag,
    color: 'text-emerald-600',
    bg: 'bg-emerald-50',
    price: raw.price || raw.cost || 100,
  };
}

function ShopCard({ item, gems, buying, onBuy, t }) {
  const Icon = item.icon;
  const affordable = gems >= item.price;

  return (
    <div className="bg-surface rounded-2xl border border-line p-5 flex flex-col transition-all hover:border-line hover:shadow-sm">
      {/* Icon */}
      <div className={`w-14 h-14 rounded-xl ${item.bg} ${item.color} flex items-center justify-center mb-4`}>
        <EryduArt name={({ freeze:"freeze", hearts:"heart", double:"sparkle", outfit:"gift" })[item.id] || "gift"} size={44} />
      </div>

      {/* Name + description */}
      <div className="flex-1 min-w-0">
        <div className="text-[15px] font-bold tracking-tight text-ink mb-1">
          {t(item.name)}
        </div>
        {item.desc && (
          <div className="text-xs text-slate leading-relaxed line-clamp-2 mb-4">
            {t(item.desc)}
          </div>
        )}
      </div>

      {/* Price + buy */}
      <div className="flex items-center justify-between pt-3 border-t border-line mt-3">
        <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink tabular-nums">
          <Gem size={14} className="text-emerald-600" />
          {item.price}
        </div>
        <button
          onClick={onBuy}
          disabled={buying || !affordable}
          className={`px-4 h-9 rounded-lg text-xs font-semibold transition-all ${
            affordable
              ? 'bg-emerald-600 text-white hover:bg-emerald-700 active:scale-[0.98]'
              : 'bg-raised text-mute cursor-not-allowed'
          } disabled:opacity-60`}
        >
          {buying
            ? (t('shop.buying') || 'Buying…')
            : affordable
              ? (t('shop.buy') || 'Buy')
              : (t('shop.notEnoughShort') || 'Not enough')}
        </button>
      </div>
    </div>
  );
}
