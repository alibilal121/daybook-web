import { EryduEmoji } from '../ui/EryduArt';
import { useState } from 'react';
import {
  Trash2, Check, CheckCheck, Play, Pause, FileText, Download, X,
  Reply, Smile, Forward, Star,
  Copy, Pin, Plus, ChevronDown, Ban,
} from 'lucide-react';
import ResultCard from './ResultCard';
import EmojiPicker from './EmojiPicker';
import ChatAvatar from './ChatAvatar';
import { useLocale } from '../../contexts/LocaleContext';
import { mediaUrl } from '../../lib/mediaUrl';

const QUICK_REACTIONS = ['❤️', '👍', '😂', '😮', '😢', '🙏'];

// Visual language (see "4. Chat" in index.css):
//   sent      → .chat-bubble-sent     emerald gradient, tail top-right on the first of a run
//   received  → .chat-bubble-received surface/raised, tail top-left on the first of a run
// Rows are forced LTR so sent is always on the right, like every messenger;
// text inside each bubble uses dir="auto" so Arabic still reads RTL.

function VoicePlayer({ src, isMe }) {
  const { t } = useLocale();
  const [playing, setPlaying] = useState(false);
  const [audio, setAudio] = useState(null);

  const toggle = () => {
    if (playing) { audio?.pause(); setPlaying(false); return; }
    const a = new Audio(src);
    a.onended = () => setPlaying(false);
    a.play().catch(() => {});
    setAudio(a);
    setPlaying(true);
  };

  return (
    <button
      onClick={toggle}
      className={`flex min-w-[200px] items-center gap-3 rounded-xl px-2 py-1.5 transition-colors duration-150 ${
        isMe ? 'hover:bg-emerald-900/5 dark:hover:bg-white/5' : 'hover:bg-raised dark:hover:bg-white/5'
      }`}
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#00a884] text-white shadow-sm">
        {playing ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" className="translate-x-px" />}
      </span>
      <span className={`flex flex-1 items-center gap-[3px] ${playing ? 'text-[#00a884]' : isMe ? 'text-emerald-900/40 dark:text-emerald-100/40' : 'text-mute'}`}>
        {[8, 14, 10, 18, 12, 16, 9, 15, 11, 13, 8, 16, 10, 12].map((h, i) => (
          <span key={i} className="w-[3px] rounded-full bg-current" style={{ height: h }} />
        ))}
      </span>
      <span className={`text-[11px] font-semibold tabular-nums ${isMe ? 'text-emerald-900/60 dark:text-emerald-100/60' : 'text-slate'}`}>
        {playing ? (t('chat.playing') || 'Playing') : (t('chat.voice') || 'Voice')}
      </span>
    </button>
  );
}

function ImageAttachment({ src }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="block max-w-full overflow-hidden rounded-xl"
      >
        <img
          src={src}
          alt=""
          className="max-h-[320px] max-w-[280px] object-cover transition-transform duration-200 hover:scale-[1.02]"
        />
      </button>
      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <button
            className="absolute end-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors duration-150 hover:bg-white/20"
            onClick={(e) => { e.stopPropagation(); setOpen(false); }}
          >
            <X size={20} />
          </button>
          <img
            src={src}
            alt=""
            className="max-h-full max-w-full rounded-xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}

function FileAttachment({ src, isMe }) {
  const { t } = useLocale();
  const name = src.split('/').pop() || t('chat.file') || 'File';
  return (
    <a
      href={src}
      target="_blank"
      rel="noreferrer"
      download
      className={`flex min-w-[220px] items-center gap-3 rounded-xl px-2.5 py-2 transition-colors duration-150 ${
        isMe ? 'bg-emerald-900/5 hover:bg-emerald-900/10 dark:bg-black/15 dark:hover:bg-black/25' : 'bg-raised hover:bg-line/60'
      }`}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00a884] text-white">
        <FileText size={18} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-semibold">{name}</span>
        <span className={`block text-[11px] ${isMe ? 'text-emerald-900/60 dark:text-emerald-100/60' : 'text-slate'}`}>{t('chat.tapToDownload')}</span>
      </span>
      <Download size={16} className="shrink-0 opacity-60" />
    </a>
  );
}

const LONG_THRESHOLD = 400;

export function MessageBubble({ msg, isGroup, otherParticipantCount = 1, sameSender, showAvatar = false, senderAvatar = null, senderName = '', onDelete, onReply, onReact, onForward, onPin, isPinned = false, onStar, isStarred = false, myId, searchHighlight = false, selectMode = false, selected = false, onToggleSelect }) {
  const { t } = useLocale();
  const [menuOpen, setMenuOpen] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [expanded, setExpanded] = useState(false);

  // System messages
  if (msg.senderId === 0) {
    return (
      <div className="my-3 flex justify-center">
        <span className="max-w-[85%] rounded-full bg-surface/80 px-3.5 py-1 text-center text-xs text-slate shadow-sm ring-1 ring-line backdrop-blur-sm">
          {msg.body}
        </span>
      </div>
    );
  }

  // toLocaleTimeString with no hour12 falls back to the browser's locale
  // default, which is inconsistent across users/devices -- read the
  // explicit setting from Settings > Appearance instead.
  const time = new Date(msg.createdAt).toLocaleTimeString([], {
    hour: '2-digit', minute: '2-digit',
    hour12: (localStorage.getItem('chat_time_format') || '24h') === '12h',
  });
  // The sender's own id is auto-inserted into message_reads at send time
  // (so a user never sees their own message as "unread" elsewhere) — that
  // self-entry must not count as the recipient having seen it, or the
  // blue double-check shows the instant the message is sent.
  // For a group, "seen" means every other member has read it, not just
  // one -- matches Flutter's MessageBubble.
  const readCount = (msg.readByUserIds || []).filter((id) => id !== msg.senderId).length;
  const isSeenByEveryone = readCount >= Math.max(otherParticipantCount, 1);
  const hasAttachment = !!msg.attachmentUrl && !!msg.attachmentType;
  const isImageOnly = hasAttachment && !msg.body && msg.attachmentType === 'image';
  const isVoiceOnly = msg.attachmentType === 'audio' && !msg.body;

  const reactions = msg.reactions || {};
  const reactionGroups = Object.entries(reactions)
    .filter(([, users]) => users.length > 0)
    .map(([emoji, users]) => ({ emoji, count: users.length, mine: users.includes(myId) }));

  const hasReactions = reactionGroups.length > 0;
  const myReaction = reactionGroups.find((g) => g.mine)?.emoji || null;

  const handleReact = (emoji) => {
    setMenuOpen(false);
    onReact?.(msg.id, emoji);
  };

  // First bubble of a run gets the tail corner; the rest stay fully rounded
  const shape = sameSender
    ? 'rounded-2xl'
    : msg.isMe ? 'rounded-2xl rounded-tr-md' : 'rounded-2xl rounded-tl-md';
  const skin = msg.isMe ? 'chat-bubble-sent text-ink dark:text-[#e9fdf4]' : 'chat-bubble-received text-ink';
  const metaTone = msg.isMe ? 'text-emerald-900/55 dark:text-emerald-100/55' : 'text-mute';

  const checkbox = (
    <span className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-150 ${
      selected ? 'border-[#00a884] bg-[#00a884]' : 'border-line bg-surface'
    }`}>
      {selected && <Check size={13} strokeWidth={3} className="text-white" />}
    </span>
  );

  return (
    <div
      id={`msg-${msg.id}`}
      dir="ltr"
      onClick={selectMode && !msg.deleted ? (e) => { e.stopPropagation(); onToggleSelect?.(msg.id); } : undefined}
      className={`group flex items-center gap-2.5 ${msg.isMe ? 'justify-end' : 'justify-start'} ${sameSender ? 'mt-1' : 'mt-4'} ${
        searchHighlight ? '-mx-2 rounded-2xl bg-amber-100/70 px-2 py-1 dark:bg-amber-400/10' : ''
      } ${selectMode && !msg.deleted ? '-mx-2 cursor-pointer rounded-2xl px-2 py-0.5 transition-colors duration-150' : ''} ${
        selectMode && selected ? 'bg-[#00a884]/10' : ''
      }`}
    >
      {/* Selection checkbox — left of received bubbles, right of sent ones */}
      {selectMode && !msg.deleted && !msg.isMe && checkbox}

      {/* Group sender avatar — Telegram-style: shown once at the bottom of
          each consecutive run from that sender, with an invisible spacer of
          the same width on the other lines in the run so the bubble column
          stays aligned either way. */}
      {isGroup && !msg.isMe && (
        showAvatar
          ? <ChatAvatar name={senderName} src={senderAvatar} size="sm" />
          : <div className="w-8 shrink-0" />
      )}

      <div className="relative w-fit max-w-[min(78%,560px)]">

        {/* ── Hover chevron: sits outside the bubble on its open side ── */}
        {!msg.deleted && !selectMode && (
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); setMenuOpen(v => !v); }}
            aria-label={t('chat.messageMenu') || 'Message options'}
            className={`absolute top-1 ${msg.isMe ? 'right-full mr-1.5' : 'left-full ml-1.5'} z-20 flex h-7 w-7 items-center justify-center rounded-full border border-line bg-surface text-slate shadow-sm transition duration-150 hover:text-ink focus-visible:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 ${menuOpen ? '!opacity-100' : ''}`}
          >
            <ChevronDown size={14} strokeWidth={2.4} />
          </button>
        )}

        {/* ── Context menu ── */}
        {menuOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />
            <div className={`chat-pop absolute top-full z-50 mt-2 w-[280px] ${msg.isMe ? 'right-0 origin-top-right' : 'left-0 origin-top-left'}`}>

              {/* Quick reactions */}
              <div className="flex items-center justify-between gap-0.5 rounded-full border border-line bg-surface px-1.5 py-1 shadow-lg shadow-black/10 dark:shadow-black/40">
                {QUICK_REACTIONS.map(e => (
                  <button
                    key={e}
                    type="button"
                    onClick={() => handleReact(e)}
                    aria-pressed={myReaction === e}
                    className={`flex h-9 w-9 items-center justify-center rounded-full text-[20px] leading-none transition-transform duration-150 hover:scale-125 active:scale-95 ${
                      myReaction === e ? 'bg-pine/15 ring-1 ring-pine/40' : 'hover:bg-raised'
                    }`}
                  >
                    <EryduEmoji emoji={e} size={27} />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => { setMenuOpen(false); setShowEmojiPicker(true); }}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-raised text-slate transition-colors duration-150 hover:text-ink"
                >
                  <Plus size={18} strokeWidth={2.4} />
                </button>
              </div>

              {/* Actions */}
              <div className="mt-2 overflow-hidden rounded-2xl border border-line bg-surface py-1.5 shadow-xl shadow-black/10 dark:shadow-black/50">
                <MenuItem
                  icon={<Reply size={18} strokeWidth={2} />}
                  label={t('chat.reply') || 'Reply'}
                  onClick={() => { setMenuOpen(false); onReply?.(msg); }}
                />
                <MenuItem
                  icon={<Copy size={18} strokeWidth={2} />}
                  label={t('chat.copy') || 'Copy'}
                  onClick={() => {
                    try { navigator.clipboard.writeText(msg.body || ''); } catch {}
                    setMenuOpen(false);
                  }}
                />
                <MenuItem
                  icon={<Smile size={18} strokeWidth={2} />}
                  label={t('chat.react') || 'React'}
                  onClick={() => { setMenuOpen(false); setShowEmojiPicker(true); }}
                />
                {onForward && (
                  <MenuItem
                    icon={<Forward size={18} strokeWidth={2} />}
                    label={t('chat.forward') || 'Forward'}
                    onClick={() => { setMenuOpen(false); onForward(msg); }}
                  />
                )}
                {onPin && (
                  <MenuItem
                    icon={<Pin size={18} strokeWidth={2} />}
                    label={isPinned ? (t('chat.unpin') || 'Unpin') : (t('chat.pin') || 'Pin')}
                    onClick={() => { setMenuOpen(false); onPin(msg); }}
                  />
                )}
                {onStar && (
                  <MenuItem
                    icon={<Star size={18} strokeWidth={2} fill={isStarred ? 'currentColor' : 'none'} />}
                    label={isStarred ? (t('chat.unstarLabel') || 'Unstar') : (t('chat.star') || 'Star')}
                    onClick={() => { setMenuOpen(false); onStar(msg); }}
                  />
                )}
                {msg.isMe && (
                  <>
                    <div className="mx-4 my-1.5 border-t border-line" />
                    <MenuItem
                      icon={<Trash2 size={18} strokeWidth={2} />}
                      label={t('chat.delete') || 'Delete'}
                      danger
                      onClick={() => { setMenuOpen(false); onDelete?.(msg); }}
                    />
                  </>
                )}
              </div>
            </div>
          </>
        )}

        {/* ── Full emoji picker ── */}
        {showEmojiPicker && (
          <div className={`absolute ${msg.isMe ? 'right-0' : 'left-0'} z-50`} style={{ top: '100%' }}>
            <div className="relative">
              <EmojiPicker
                open={true}
                onPick={(emoji) => { setShowEmojiPicker(false); handleReact(emoji); }}
                onClose={() => setShowEmojiPicker(false)}
              />
            </div>
          </div>
        )}

        {/* ── Bubble ── */}
        <div
          dir="auto"
          className={`flex flex-col overflow-hidden break-words text-[14.5px] leading-[1.45] [overflow-wrap:anywhere] ${skin} ${shape} ${
            isImageOnly && !msg.deleted
              ? (hasReactions ? 'p-1 pb-3' : 'p-1')
              : (hasReactions ? 'px-3 pb-3.5 pt-2' : 'px-3 pb-1.5 pt-2')
          } ${msg.deleted ? 'opacity-70' : ''}`}
        >
          {/* Sender name (group, received, first in run) */}
          {isGroup && !msg.isMe && !sameSender && (
            <div className={`mb-0.5 text-[12.5px] font-semibold text-pine ${isImageOnly ? 'px-2 pt-1' : ''}`}>
              {msg.senderUsername}
            </div>
          )}

          {msg.deleted ? (
            <span className="flex items-center gap-1.5 pe-12 italic text-slate">
              <Ban size={13} className="shrink-0 not-italic opacity-70" />
              {t('chat.messageDeleted')}
            </span>
          ) : (
            <>
              {/* Quoted reply */}
              {msg.replyTo && (
                <div className={`mb-1.5 rounded-xl border-s-[3px] border-pine px-2.5 py-1.5 text-[12.5px] ${
                  msg.isMe ? 'bg-emerald-900/[0.06] dark:bg-black/15' : 'bg-raised dark:bg-black/15'
                }`}>
                  <div className="font-semibold text-pine">{msg.replyTo.senderUsername}</div>
                  <div className="line-clamp-2 opacity-75">{msg.replyTo.body}</div>
                </div>
              )}

              {msg.attachmentType === 'image' && msg.attachmentUrl && (
                <div className={msg.body ? '-mx-1.5 -mt-0.5 mb-1.5' : ''}>
                  <ImageAttachment src={mediaUrl(msg.attachmentUrl)} />
                </div>
              )}
              {msg.attachmentType === 'audio' && msg.attachmentUrl && <VoicePlayer src={mediaUrl(msg.attachmentUrl)} isMe={msg.isMe}/>}
              {msg.attachmentType === 'file' && msg.attachmentUrl && <FileAttachment src={mediaUrl(msg.attachmentUrl)} isMe={msg.isMe} />}
              {msg.attachmentType === 'result' && msg.metadata && <ResultCard metadata={msg.metadata} />}
              {msg.body && (() => {
                const isLong = msg.body.length > LONG_THRESHOLD;
                const display = isLong && !expanded
                  ? msg.body.slice(0, LONG_THRESHOLD).trimEnd() + '…'
                  : msg.body;
                return (
                  <>
                    <span className={`whitespace-pre-wrap break-words [overflow-wrap:anywhere] ${isVoiceOnly || msg.attachmentType === 'image' ? 'text-[13px]' : ''}`}>
                      {display}
                    </span>
                    {isLong && (
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setExpanded((v) => !v); }}
                        className="mt-1 self-start text-xs font-semibold text-pine underline-offset-2 hover:underline"
                      >
                        {expanded ? (t('chat.showLess') || 'Show less') : (t('chat.readMore') || 'Read more')}
                      </button>
                    )}
                  </>
                );
              })()}

              {/* Timestamp + ticks, tucked into the bubble's bottom corner */}
              <div className={`-mb-0.5 mt-0.5 flex items-center gap-1 self-end text-[11px] leading-none ${metaTone} ${isImageOnly ? 'px-1.5 pb-1 pt-1' : ''}`}>
                {isStarred && <Star size={10} fill="currentColor" className="text-amber-500" />}
                <span className="tabular-nums">{time}</span>
                {msg.isMe && !msg.deleted && (
                  isSeenByEveryone
                    ? <CheckCheck size={15} strokeWidth={2.4} className="text-[#53bdeb]" />
                    : <Check size={15} strokeWidth={2.4} />
                )}
              </div>
            </>
          )}
        </div>

        {/* ── Reaction pills: tucked under the bubble. With reactions the bubble grows its bottom
             padding (pb-3.5), and the pills overlap only that padding (-mt-2.5), so they can never
             cover the timestamp — whichever corner it sits in (RTL text puts it on the left). ── */}
        {hasReactions && (
          <div className={`relative z-10 -mt-2.5 flex flex-wrap gap-1 px-2 ${msg.isMe ? 'justify-end' : 'justify-start'}`}>
            {reactionGroups.map(({ emoji, count, mine }) => (
              <button
                key={emoji}
                onClick={() => onReact?.(msg.id, emoji)}
                className={`inline-flex h-6 items-center gap-1 rounded-full border px-1.5 text-xs font-semibold tabular-nums shadow-sm transition-transform duration-150 hover:scale-105 ${
                  mine
                    ? 'border-[#00a884]/40 bg-emerald-50 text-emerald-800 dark:border-[#00a884]/40 dark:bg-[#00a884]/15 dark:text-emerald-100'
                    : 'border-line bg-surface text-slate'
                }`}
              >
                <EryduEmoji emoji={emoji} size={17} />
                {count > 1 && <span>{count}</span>}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Sent-side checkbox (select mode) */}
      {selectMode && !msg.deleted && msg.isMe && checkbox}
    </div>
  );
}

function MenuItem({ icon, label, onClick, danger = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-center gap-3 px-4 py-2.5 text-start text-sm font-medium transition-colors duration-150 ${
        danger
          ? 'text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10'
          : 'text-ink hover:bg-raised'
      }`}
    >
      <span className={danger ? 'text-red-600 dark:text-red-400' : 'text-slate'}>{icon}</span>
      <span>{label}</span>
    </button>
  );
}

export default MessageBubble;
