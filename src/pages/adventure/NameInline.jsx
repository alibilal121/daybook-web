import { useEffect, useRef, useState } from 'react';
import { useLocale } from '../../contexts/LocaleContext';

/**
 * Compact, self-contained inline name editor.
 * Renders as text + pencil icon; clicking swaps to an input.
 * Enter saves, Esc cancels, blur saves.
 */
export default function NameInline({
  value,
  onCommit,
  loading = false,
  placeholder = 'Add your name',
}) {
  const { t } = useLocale();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value || '');
  const inputRef = useRef(null);

  useEffect(() => { setDraft(value || ''); }, [value]);
  useEffect(() => { if (editing && inputRef.current) inputRef.current.focus(); }, [editing]);

  const commit = () => {
    const trimmed = (draft || '').trim();
    setEditing(false);
    if (!trimmed || trimmed === value) {
      setDraft(value || '');
      return;
    }
    onCommit(trimmed);
  };

  const cancel = () => {
    setDraft(value || '');
    setEditing(false);
  };

  if (editing) {
    return (
      <input
        ref={inputRef}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
          if (e.key === 'Escape') cancel();
        }}
        maxLength={32}
        disabled={loading}
        style={{
          background: 'transparent',
          border: 'none',
          borderBottom: '1px solid rgba(232,200,122,0.9)',
          color: '#F5DCA0',
          fontFamily: '"Cormorant Garamond", Georgia, serif',
          fontSize: 22,
          fontWeight: 600,
          letterSpacing: 0.5,
          outline: 'none',
          padding: '2px 2px 6px',
          minWidth: 140,
          maxWidth: 260,
        }}
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => setEditing(true)}
      disabled={loading}
      title={t('adventure.editName')}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 10,
        background: 'transparent',
        border: 'none',
        color: value ? '#F5DCA0' : 'rgba(240,228,200,0.4)',
        fontFamily: '"Cormorant Garamond", Georgia, serif',
        fontSize: 22,
        fontWeight: 600,
        letterSpacing: 0.5,
        cursor: loading ? 'wait' : 'pointer',
        padding: 4,
        maxWidth: '60vw',
      }}
    >
      <span
        style={{
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          maxWidth: 260,
        }}
      >
        {value || placeholder}
      </span>
      <svg
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
        style={{ opacity: 0.65, flexShrink: 0 }}
      >
        <path
          d="M11.5 2.5l2 2L5 13H3v-2l8.5-8.5z"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}
