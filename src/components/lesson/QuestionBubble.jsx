import { FeedbackSticker } from './FeedbackSticker';

export function QuestionBubble({ question, status }) {
  return (
    <div className="mb-8 flex items-center gap-4">
      <FeedbackSticker state={status === "correct" ? "correct" : status === "wrong" ? "wrong" : "idle"} className="w-16 h-16 lg:w-20 lg:h-20 shrink-0" />

      {/* Speech bubble */}
      <div className="relative flex-1 rounded-2xl border-2 border-line bg-surface px-5 py-4 lg:px-6 lg:py-5">
        <p className="text-base lg:text-lg font-bold text-ink leading-snug [unicode-bidi:plaintext]">
          {question}
        </p>

        {/* Bubble tail */}
        <div
          className="absolute -start-2 rtl:rotate-180 top-1/2 -translate-y-1/2 w-0 h-0
                     border-y-[8px] border-y-transparent
                     border-r-[10px] border-r-line"
          aria-hidden
        />
        <div
          className="absolute -start-[6px] rtl:rotate-180 top-1/2 -translate-y-1/2 w-0 h-0
                     border-y-[8px] border-y-transparent
                     border-r-[10px] border-r-white"
          aria-hidden
        />
      </div>
    </div>
  );
}
