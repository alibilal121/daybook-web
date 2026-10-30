import {EnglishWrittenAnswer,EnglishMatchingAnswer} from './EnglishWorkbookAnswers';
import ArabicVisualBlock, { ARABIC_VISUAL_ROLES } from './ArabicVisualBlock';
import IslamicVisualBlock, { ISLAMIC_VISUAL_ROLES } from './IslamicVisualBlock';
import BiologyVisualBlock from '../BiologyVisualBlock';
import QuranRecitation from './QuranRecitation';
import { uiText } from "../../lib/uiText.js";
// BlockRenderer.jsx — renders a lesson's content_json.blocks for students.
// Each block type maps to a React element. Unknown blocks show a placeholder
// instead of crashing the page.
//
// Exports:
//   SingleBlock    — renders one block; used by custom-layout renderers
//   BlockRenderer  — renders an array of blocks in a vertical list

import { getRenderer } from '../school/renderers/registry';
import { renderRichText } from './richtext';
import { TrueFalseBlock, MatchingBlock, FlashcardsBlock, QuizBlock, WritingBlock } from './InteractiveBlocks';
import {
  FillBlanksBlock, DragWordsBlock, MarkWordsBlock, TypeAnswerBlock,
} from './wordGames';
import { ImageChoiceBlock, EstimateBlock, ListenChooseBlock } from './quickChecks';
import { SortOrderBlock, CategorizeBlock, OddOneOutBlock, MemoryBlock } from './logicGames';
import { HotspotBlock, LabelDiagramBlock } from './pictureGames';
import { SpeedQuizBlock, BalloonPopBlock } from './arcadeGames';
import { MysteryBoxesBlock } from './classroomTools';
import { AnswerCatcher } from './games/AnswerCatcher';
import { SnakeKnowledge } from './games/SnakeKnowledge';
import { AnswerCannon } from './games/AnswerCannon';
import { useLocale } from '../../contexts/LocaleContext';
import AudioPlayer from '../reader/AudioPlayer';
import '../reader/reader.css';

// Bridge: game blocks emit (correct, payload); lesson player expects {is_correct, answer_json}
const gameAnswer = (blockId, onExerciseAnswer) => (correct, payload) => {
  onExerciseAnswer?.(blockId, { is_correct: !!correct, answer_json: payload || {} });
};

const API_BASE = 'https://realtime.erydu.com';
const abs = (u) => (!u ? '' : u.startsWith('http') ? u : API_BASE + u);

/** Renders one block. Used by BlockRenderer and by custom-layout renderers. */
export function SingleBlock({ block: b, itemsById, answered, onExerciseAnswer, locale = 'en' }) {
  const { t } = useLocale();
  if (!b) return null;
  if (b.props?.biologyRole) return <BiologyVisualBlock block={b} />;
  if (ARABIC_VISUAL_ROLES.includes(b.props?.arabicRole)) return <ArabicVisualBlock block={b} />;
  if (ISLAMIC_VISUAL_ROLES.includes(b.props?.islamicRole)) return <IslamicVisualBlock block={b} />;
  if (b.type === 'paragraph' && b.props?.islamicRole === 'verse') return <QuranRecitation block={b} />;
  if (b.type === 'paragraph' && ['question', 'notes'].includes(b.props?.islamicRole)) {
    return <ul className="islamic-lines">{(b.content?.[0]?.text || '').split('\n').filter(line => line.trim()).map((line,i) => <li key={i}>{renderRichText(line)}</li>)}</ul>;
  }

  switch (b.type) {
    case 'heading': {
      const lvl = b.props?.level || 1;
      const Tag = `h${lvl}`;
      const cls =
        lvl === 1 ? 'mt-6 mb-3 text-3xl font-bold tracking-tight text-ink'
        : lvl === 2 ? 'mt-5 mb-2 text-2xl font-semibold tracking-tight text-ink'
                    : 'mt-4 mb-2 text-xl font-semibold text-ink';
      return <Tag className={cls}>{renderRichText(b.content?.[0]?.text || '')}</Tag>;
    }

    case 'paragraph':
      return (
        <p className="my-3 whitespace-pre-wrap text-base leading-relaxed text-ink">
          {renderRichText(b.content?.[0]?.text || '')}
        </p>
      );
    case 'custom.answerCatcher':
      return <AnswerCatcher props={b.props} onAnswer={gameAnswer(b.id, onExerciseAnswer)} />;
    case 'custom.snakeKnowledge':
      return <SnakeKnowledge props={b.props} onAnswer={gameAnswer(b.id, onExerciseAnswer)} />;
    case 'custom.answerCannon':
      return <AnswerCannon props={b.props} onAnswer={gameAnswer(b.id, onExerciseAnswer)} />;

    case 'custom.image':
      if (!b.props?.url) return null;
      return (
        <figure className="my-5">
          <img src={abs(b.props.url)} alt={b.props.caption || ''}
               className="mx-auto max-w-full rounded-xl" loading="lazy" />
          {b.props.caption && (
            <figcaption className="mt-2 text-center text-sm text-slate">
              {b.props.caption}
            </figcaption>
          )}
        </figure>
      );

    case 'custom.video':
      if (!b.props?.url) return null;
      return (
        <figure className="my-5">
          <video src={abs(b.props.url)} controls className="w-full rounded-xl" preload="metadata" />
          {b.props.caption && (
            <figcaption className="mt-2 text-center text-sm text-slate">
              {b.props.caption}
            </figcaption>
          )}
        </figure>
      );

    case 'custom.audio':
      if (!b.props?.url) return null;
      return (
        <figure className="my-5">
          <audio src={abs(b.props.url)} controls className="w-full" />
          {b.props.caption && (
            <figcaption className="mt-2 text-center text-sm text-slate">
              {b.props.caption}
            </figcaption>
          )}
        </figure>
      );

    case 'custom.callout': {
      const kind = b.props?.kind || 'info';
      const cls = {
        tip:     'border-emerald-200 bg-emerald-50 text-emerald-900',
        info:    'border-sky-200 bg-sky-50 text-sky-900',
        warning: 'border-amber-200 bg-amber-50 text-amber-900',
      }[kind] || 'border-sky-200 bg-sky-50 text-sky-900';
      return (
        <div className={'my-4 rounded-xl border p-4 text-sm leading-relaxed ' + cls}>
          {renderRichText(b.props?.text || '')}
        </div>
      );
    }

    case 'custom.exercise': {
      const itemId = b.props?.exercise_id;
      const item = itemId && itemsById ? itemsById.get(itemId) : null;
      if (!item) {
        return (
          <div className="my-4 rounded-xl border border-dashed border-line p-4 text-sm text-slate">{uiText("Exercise ")}<span className="font-mono text-ink">{itemId || '—'}</span>{uiText(" not available.")}</div>
        );
      }
      const Renderer = getRenderer(item.template_code);
      const locked = !!answered?.[item.id];
      if (!Renderer) {
        return (
          <div className="my-4 rounded-xl border border-line bg-surface p-6 text-center text-slate">
            <div className="text-3xl mb-2">🎯</div>
            <div className="text-sm">{t('lesson.exerciseTemplate')} <code>{item.template_code}</code> {t('lesson.notBuiltYet')}</div>
          </div>
        );
      }
      return (
        <div className="my-5 rounded-xl border border-line bg-surface p-5">
          <div className="mb-3 text-[10px] font-bold uppercase tracking-widest text-mute">{t('lesson.exercise')}</div>
          <Renderer
            key={item.id}
            payload={item.payload}
            lang={locale}
            onAnswer={(a) => onExerciseAnswer?.(item.id, a)}
            locked={locked}
          />
          {locked && (
            <div className={
              'mt-4 rounded-lg border p-3 text-sm font-semibold ' +
              (answered[item.id].is_correct
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-rose-200 bg-rose-50 text-rose-800')
            }>
              {answered[item.id].is_correct ? uiText("✅ Correct") : uiText("❌ Not quite")}
            </div>
          )}
        </div>
      );
    }

    case 'custom.trueFalse':
      return (
        <TrueFalseBlock
          props={b.props}
          locked={!!answered?.[b.id]?.is_correct}
          initialAnswer={answered?.[b.id]}
          onAnswer={(a) => onExerciseAnswer?.(b.id, a)}
        />
      );

    case 'custom.matching':
      if(b.props?.englishWorkbook)return <EnglishMatchingAnswer blockId={b.id} props={b.props} initialAnswer={answered?.[b.id]}/>;
      return (
        <MatchingBlock
          props={{...b.props,__schoolBlockId:b.id}}
          locked={!!answered?.[b.id]?.is_correct}
          initialAnswer={answered?.[b.id]}
          onAnswer={(a) => onExerciseAnswer?.(b.id, a)}
        />
      );

    case 'custom.flashcards':
      return <FlashcardsBlock props={b.props} />;

    case 'custom.quiz':
      return (
        <QuizBlock
          props={b.props}
          locked={!!answered?.[b.id]?.is_correct}
          initialAnswer={answered?.[b.id]}
          onAnswer={(a) => onExerciseAnswer?.(b.id, a)}
        />
      );

    case 'custom.writing':
      if(b.props?.englishWorkbook)return <EnglishWrittenAnswer blockId={b.id} props={b.props} initialAnswer={answered?.[b.id]}/>;
      return (
        <WritingBlock
          props={b.props}
          isAr={locale === 'ar' || locale === 'ku'}
          locked={!!answered?.[b.id]}
          initialAnswer={answered?.[b.id]}
          onAnswer={(a) => onExerciseAnswer?.(b.id, a)}
        />
      );

    // Word games
    case 'custom.fillBlanks':
      return <FillBlanksBlock props={b.props} locked={!!answered?.[b.id]} onAnswer={gameAnswer(b.id, onExerciseAnswer)} />;
    case 'custom.dragWords':
      return <DragWordsBlock props={b.props} locked={!!answered?.[b.id]} onAnswer={gameAnswer(b.id, onExerciseAnswer)} />;
    case 'custom.markWords':
      return <MarkWordsBlock props={b.props} locked={!!answered?.[b.id]} onAnswer={gameAnswer(b.id, onExerciseAnswer)} />;
    case 'custom.typeAnswer':
      return <TypeAnswerBlock props={b.props} locked={!!answered?.[b.id]} onAnswer={gameAnswer(b.id, onExerciseAnswer)} />;
    // Quick checks
    case 'custom.imageChoice':
      return <ImageChoiceBlock props={b.props} locked={!!answered?.[b.id]} onAnswer={gameAnswer(b.id, onExerciseAnswer)} />;
    case 'custom.estimate':
      return <EstimateBlock props={b.props} locked={!!answered?.[b.id]} onAnswer={gameAnswer(b.id, onExerciseAnswer)} />;
    case 'custom.listenChoose':
      return <ListenChooseBlock props={b.props} locked={!!answered?.[b.id]} onAnswer={gameAnswer(b.id, onExerciseAnswer)} />;
    // Sort & match
    case 'custom.sortOrder':
      return <SortOrderBlock props={b.props} locked={!!answered?.[b.id]} onAnswer={gameAnswer(b.id, onExerciseAnswer)} />;
    case 'custom.categorize':
      return <CategorizeBlock props={b.props} locked={!!answered?.[b.id]} onAnswer={gameAnswer(b.id, onExerciseAnswer)} />;
    case 'custom.oddOneOut':
      return <OddOneOutBlock props={b.props} locked={!!answered?.[b.id]} onAnswer={gameAnswer(b.id, onExerciseAnswer)} />;
    case 'custom.memory':
      return <MemoryBlock props={b.props} locked={!!answered?.[b.id]} onAnswer={gameAnswer(b.id, onExerciseAnswer)} />;
    // Picture games
    case 'custom.hotspot':
      return <HotspotBlock props={b.props} locked={!!answered?.[b.id]} onAnswer={gameAnswer(b.id, onExerciseAnswer)} />;
    case 'custom.labelDiagram':
      return <LabelDiagramBlock props={b.props} locked={!!answered?.[b.id]} onAnswer={gameAnswer(b.id, onExerciseAnswer)} />;
    // Arcade
    case 'custom.speedQuiz':
      return <SpeedQuizBlock props={b.props} locked={!!answered?.[b.id]} onAnswer={gameAnswer(b.id, onExerciseAnswer)} />;
    case 'custom.balloonPop':
      return <BalloonPopBlock props={b.props} locked={!!answered?.[b.id]} onAnswer={gameAnswer(b.id, onExerciseAnswer)} />;
    // Classroom tools (ungraded)
    case 'custom.mysteryBoxes':
      return <MysteryBoxesBlock props={b.props} locked={!!answered?.[b.id]} onAnswer={gameAnswer(b.id, onExerciseAnswer)} />;

    case 'audio':
      // audiobook chapter opened through the lesson player (the library reader also saves the position)
      return Array.isArray(b.props?.tracks) && b.props.tracks.length ? <div style={{ '--accent': '#059669', '--line': '#e5e7eb', '--muted': '#6b7280', '--text': '#1f2937' }}><AudioPlayer block={b} saved={null} onPosition={() => {}} /></div> : null;

    case 'divider':
      return <hr className="my-6 border-line" />;

    default:
      return (
        <div className="my-2 rounded border border-dashed border-line bg-paper p-2 text-xs text-slate">{uiText("Unknown block type: ")}<code>{b.type}</code>
        </div>
      );
  }
}

export default function BlockRenderer({
  blocks,
  itemsById,
  answered,
  onExerciseAnswer,
  locale = 'en',
}) {
  if (!Array.isArray(blocks) || blocks.length === 0) return null;

  return (
    <div className="space-y-1">
      {blocks.map((b, i) => (
        <div key={b.id || `block-${i}`} data-block-render={b.id}><SingleBlock
          block={b}
          itemsById={itemsById}
          answered={answered}
          onExerciseAnswer={onExerciseAnswer}
          locale={locale}
        /></div>
      ))}
    </div>
  );
}
