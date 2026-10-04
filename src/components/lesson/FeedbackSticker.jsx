/** Original Daybook character. Feedback text supplies the accessible meaning. */
export function FeedbackSticker({ state = 'idle', className = '' }) {
  const happy = state === 'correct' || state === 'completed';
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true" focusable="false">
      <ellipse cx="60" cy="109" rx="31" ry="5" fill="#d1e8e2" />
      {happy && <g fill="#e9b949"><path d="M16 18l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" /><path d="M102 9l3 6 6 3-6 3-3 6-3-6-6-3 6-3z" /></g>}
      <g stroke="#145c50" strokeWidth="5" strokeLinecap="round" fill="none">
        <path d={happy ? 'M29 62L17 46 12 36M91 62l12-16 5-10' : 'M29 65L18 79M91 65l11 14'} />
        <path d="M43 94l-4 12M77 94l4 12" />
      </g>
      <rect x="28" y="24" width="65" height="73" rx="12" fill="#145c50" />
      <rect x="32" y="20" width="60" height="73" rx="10" fill="#099b78" />
      <path d="M37 27v58" stroke="#64ccb4" strokeWidth="3" strokeLinecap="round" />
      <path d="M72 20h10v12l-5-4-5 4z" fill="#fff2cb" />
      <g fill="#163e36"><ellipse cx="50" cy="53" rx="3" ry="4" /><ellipse cx="76" cy="53" rx="3" ry="4" /></g>
      <g fill="#ffb7a2"><ellipse cx="44" cy="63" rx="5" ry="3" /><ellipse cx="83" cy="63" rx="5" ry="3" /></g>
      <path d={happy ? 'M53 65q10 15 20 0' : 'M55 68q8 6 16 0'} fill={happy ? '#fff2cb' : 'none'} stroke="#163e36" strokeWidth="3" strokeLinecap="round" />
      {state === 'wrong' && <path d="M72 43l8 2" stroke="#163e36" strokeWidth="2" strokeLinecap="round" />}
      {state === 'completed' && <path d="M62 78l3 5 6 1-4 4 1 6-6-3-6 3 1-6-4-4 6-1z" fill="#ffd567" />}
    </svg>
  );
}
