import { EryduEmoji } from '../ui/EryduArt';
import { useState, useMemo } from 'react';
import { Search, X } from 'lucide-react';
import { useLocale } from '../../contexts/LocaleContext';

const CATEGORIES = {
  Smileys: ['😀','😃','😄','😁','😆','😅','🤣','😂','🙂','🙃','😉','😊','😇','🥰','😍','🤩','😘','😗','😚','😙','🥲','😋','😛','😜','🤪','😝','🤑','🤗','🤭','🤫','🤔','🤐','🤨','😐','😑','😶','😏','😒','🙄','😬','🤥','😌','😔','😪','🤤','😴','😷','🤒','🤕','🤢','🤮','🥵','🥶','😵','🤯','🤠','🥳','😎','🤓','🧐','😕','😟','🙁','😮','😯','😲','😳','🥺','😦','😧','😨','😰','😥','😢','😭','😱','😖','😣','😞','😓','😩','😫','🥱','😤','😡','😠','🤬','😈','👿'],
  Gestures: ['👋','🤚','🖐','✋','🖖','👌','🤌','🤏','✌️','🤞','🤟','🤘','🤙','👈','👉','👆','🖕','👇','☝️','👍','👎','✊','👊','🤛','🤜','👏','🙌','👐','🤲','🤝','🙏','💪'],
  Hearts: ['❤️','🧡','💛','💚','💙','💜','🖤','🤍','🤎','💔','❣️','💕','💞','💓','💗','💖','💘','💝','💟'],
  Objects: ['🔥','✨','🎉','🎊','🎈','🎁','🏆','🥇','⭐','🌟','💫','⚡','💥','💯','✅','❌','⚠️','❗','❓','💬','💭','📌','📎','🎯','🚀','💡','🔔','🔒','🔑','📱','💻','⌨️'],
  Food: ['🍎','🍊','🍋','🍌','🍉','🍇','🍓','🫐','🍒','🍑','🥭','🍍','🥥','🥝','🍅','🥑','🥦','🥕','🌽','🍞','🥐','🥖','🍕','🍔','🍟','🌮','🌯','🍜','🍝','🍣','🍱','🍚','🍛','🍦','🍰','🎂','🍫','🍬','🍭','☕','🍵','🍺','🍻','🥂','🍷'],
  Activities: ['⚽','🏀','🏈','⚾','🎾','🏐','🏉','🎱','🏓','🏸','🥊','🥋','⛳','🎣','🎽','🛹','🛼','🎿','⛸','🥌','🎯','🎮','🕹','🎲','♟','🎭','🎨','🎬','🎤','🎧','🎼','🎹','🥁','🎷','🎺','🎸','🪕','🎻'],
};

export default function EmojiPicker({ open, onPick, onClose }) {
  const { t } = useLocale();
  const [tab, setTab] = useState('Smileys');
  const [query, setQuery] = useState('');

  const visible = useMemo(() => {
    if (query.trim()) {
      const q = query.trim();
      const all = Object.values(CATEGORIES).flat();
      return all.filter((e) => e.includes(q));
    }
    return CATEGORIES[tab] || [];
  }, [tab, query]);

  if (!open) return null;

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div className="absolute bottom-full right-0 z-50 mb-2 flex h-80 w-80 flex-col rounded-xl border border-line bg-surface shadow-xl">
        <div className="flex items-center gap-1 border-b border-line px-2 py-1.5">
          {Object.keys(CATEGORIES).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => { setTab(k); setQuery(''); }}
              className={`cursor-pointer rounded-md px-2 py-1 text-[11px] font-medium transition-colors ${
                tab === k && !query ? 'bg-emerald-50 text-emerald-700' : 'text-slate hover:bg-raised'
              }`}
            >
              {k}
            </button>
          ))}
          <button
            type="button"
            onClick={onClose}
            className="ml-auto flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-mute hover:bg-raised hover:text-ink"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="border-b border-line px-2 py-1.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-mute" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('auto.search_emoji')}
              className="h-7 w-full rounded-md border border-line bg-surface pl-7 pr-2 text-xs placeholder:text-mute focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600/20"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          <div className="grid grid-cols-8 gap-0.5">
            {visible.map((e, i) => (
              <button
                key={`${e}-${i}`}
                type="button"
                onClick={() => onPick(e)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-xl transition-colors hover:bg-raised active:scale-90"
              >
                <EryduEmoji emoji={e} size={27} />
              </button>
            ))}
          </div>
          {visible.length === 0 && (
            <div className="py-8 text-center text-xs text-mute">{t('chat.noEmoji')}</div>
          )}
        </div>
      </div>
    </>
  );
}
