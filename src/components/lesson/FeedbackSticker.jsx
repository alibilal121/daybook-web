/** Exported from Flutter's EryduFeedbackOwl painter; feedback text provides its meaning. */
export function FeedbackSticker({ state = 'idle', className = '' }) {
  const reaction = state === 'correct' || state === 'completed' ? 'correct' : state === 'wrong' ? 'wrong' : 'idle';
  return <span aria-hidden="true" className={`relative inline-block ${className}`}>
    <span key={reaction} className={`feedback-owl ${reaction === 'idle' ? '' : 'feedback-owl-react'}`}
      style={{backgroundImage:`url(/lesson-feedback/owl-${reaction}${reaction === 'idle' ? '' : '-frames'}.png)`,backgroundSize:reaction === 'idle' ? '100% 100%' : '1900% 100%'}} />
  </span>;
}
