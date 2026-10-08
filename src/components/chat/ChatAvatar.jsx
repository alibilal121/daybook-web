import { Users } from 'lucide-react';
import { mediaUrl } from '../../lib/mediaUrl';

const PALETTE = [
  // Soft pastel tiles by day; low-glow tints at night so avatars don't outshine the text
  'bg-blue-100 text-blue-700 dark:bg-blue-400/15 dark:text-blue-200',
  'bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:!text-emerald-200',
  'bg-purple-100 text-purple-700 dark:bg-purple-400/15 dark:text-purple-200',
  'bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-200',
  'bg-rose-100 text-rose-700 dark:bg-rose-400/15 dark:text-rose-200',
  'bg-cyan-100 text-cyan-700 dark:bg-cyan-400/15 dark:text-cyan-200',
];

const SIZES = {
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-14 w-14 text-lg',
};

export function ChatAvatar({ name = '?', type = 'direct', online = false, size = 'md', src: avatarSrc = null }) {
  const initials = name
    .split(/\s+/)
    .map((s) => s[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase() || '?';

  const idx =
    [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % PALETTE.length;
  const palette = PALETTE[idx];
  const sizeCls = SIZES[size] || SIZES.md;

  return (
    <div className="relative shrink-0">
      <div
        className={`${sizeCls} ${palette} flex items-center justify-center overflow-hidden rounded-full font-semibold`}
      >
        {avatarSrc ? (
          <img src={mediaUrl(avatarSrc)} alt="" className="h-full w-full object-cover" />
        ) : type === 'group' ? (
          <Users size={size === 'sm' ? 14 : size === 'lg' ? 20 : 16} strokeWidth={2} />
        ) : (
          initials
        )}
      </div>
      {online && type !== 'group' && (
        <span className="absolute -bottom-0.5 -end-0.5 h-3.5 w-3.5 rounded-full border-[2.5px] border-surface bg-[#00a884]" />
      )}
    </div>
  );
}

export default ChatAvatar;
