import { useState } from 'react';
import { useLocale } from '../../contexts/LocaleContext';
import '../../lib/lesson-css/arabic.css';
import { ARABIC_VISUAL_ROLES } from '../../lib/arabic-theme';
import { blockText, recallParts, mixedTiles, isModelOrder, choiceTexts } from '../../lib/arabic-study';
import { arabicStudyText } from '../../lib/arabic-study-i18n';
export { ARABIC_VISUAL_ROLES };

function Feedback({kind,children}) {return children?<p role="status" className={`ar-feedback ar-feedback-${kind||'neutral'}`}>{children}</p>:null;}
function RuleRecall({block,t}) {
 const text=blockText(block),parts=recallParts(text,block.props?.arabicRecallTerms),blanks=parts.filter(p=>p.blank),bank=choiceTexts(blanks.map(p=>p.text));
 const [practicing,setPracticing]=useState(false),[answers,setAnswers]=useState({}),[feedback,setFeedback]=useState(null);
 const complete=blanks.length>0&&blanks.every(p=>answers[p.id]===p.text);
 const toggle=()=>{setPracticing(!practicing);setAnswers({});setFeedback(null);};
 return <>
  {blanks.length>0&&<div className="ar-study-actions"><button type="button" className="ar-study-button" onClick={toggle} aria-pressed={practicing}>{t(practicing?'study.read':'study.rulePractice')}</button></div>}
  {practicing&&<p className="ar-study-help">{t('study.ruleHelp')}</p>}
  <div className="ar-rule-text">{!practicing?text:parts.map((part,i)=>part.blank?<select key={i} aria-label={t('study.blank',{n:blanks.indexOf(part)+1})} aria-invalid={feedback==='wrong'&&answers[part.id]!==part.text} value={answers[part.id]||''} onChange={e=>{setAnswers({...answers,[part.id]:e.target.value});setFeedback(null);}}><option value="">{t('study.choose')}</option>{bank.map(word=><option value={word} key={word}>{word}</option>)}</select>:<span key={i}>{part.text}</span>)}</div>
  {practicing&&<><div className="ar-study-actions"><button type="button" className="ar-study-button ar-primary" onClick={()=>setFeedback(complete?'correct':'wrong')}>{t('study.check')}</button><button type="button" className="ar-study-button" onClick={()=>{setAnswers(Object.fromEntries(blanks.map(p=>[p.id,p.text])));setFeedback('revealed');}}>{t('study.show')}</button><button type="button" className="ar-study-button" onClick={()=>{setAnswers({});setFeedback(null);}}>{t('study.reset')}</button></div><Feedback kind={feedback}>{feedback?t(feedback==='correct'?'study.correct':feedback==='wrong'?'study.again':'study.model'):null}</Feedback></>}
 </>;
}
function GrammarTable({p,t}){
 const rows=Array.isArray(p.tableRows)?p.tableRows:[],columns=p.tableColumns||[],choices=choiceTexts(rows.map(r=>r[1]));
 const [practice,setPractice]=useState(false),[index,setIndex]=useState(0),[answer,setAnswer]=useState(null),[revealed,setRevealed]=useState(false);
 const row=rows[index],change=next=>{setIndex(next);setAnswer(null);setRevealed(false);};
 return <>
  {rows.length>1&&choices.length>1&&<div className="ar-study-actions"><button type="button" className="ar-study-button" aria-pressed={practice} onClick={()=>{setPractice(!practice);change(0);}}>{t(practice?'study.tableRead':'study.tablePractice')}</button></div>}
  {!practice?<div className="ar-scroll" tabIndex={0} role="region" aria-label={p.arabicTitle||t('study.grammarTable')}><table className={columns.length>3?'ar-wide':''}><thead><tr>{columns.map((v,j)=><th scope="col" key={j}>{v}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={i}>{columns.map((_,j)=>j===0?<th scope="row" key={j}>{r[j]??''}</th>:<td key={j}>{r[j]??''}</td>)}</tr>)}</tbody></table></div>:row&&<div className="ar-drill">
   <p className="ar-study-kicker">{t('study.item',{n:index+1,total:rows.length})}</p><p className="ar-sentence">{row[0]}</p><p className="ar-study-help">{t('study.chooseAnalysis')}</p>
   <div className="ar-choice-list">{choices.map(value=><button type="button" className={'ar-choice'+(answer===value?(value===row[1]?' is-correct':' is-wrong'):'')} key={value} disabled={answer===row[1]||revealed} onClick={()=>setAnswer(value)}>{value}</button>)}</div>
   <Feedback kind={answer===row[1]?'correct':answer?'wrong':'neutral'}>{answer===row[1]?row[1]:answer?t('study.tryChoice'):null}</Feedback>
   {revealed&&<Feedback>{row[1]}</Feedback>}
   <div className="ar-study-actions"><button type="button" className="ar-study-button" disabled={index===0} onClick={()=>change(index-1)}>{t('study.previous')}</button><button type="button" className="ar-study-button" onClick={()=>setRevealed(true)}>{t('study.reveal')}</button><button type="button" className="ar-study-button" disabled={index===rows.length-1} onClick={()=>change(index+1)}>{t('study.next')}</button></div>
  </div>}
 </>;
}
function SentenceExperiment({p,t}){
 const variants=Array.isArray(p.arabicVariants)?p.arabicVariants:[],choices=choiceTexts(variants.map(v=>v.observation));
 const [index,setIndex]=useState(0),[practice,setPractice]=useState(false),[answer,setAnswer]=useState(null),[revealed,setRevealed]=useState(false);
 const variant=variants[index];
 return <>{choices.length>1&&<div className="ar-study-actions"><button type="button" className="ar-study-button" aria-pressed={practice} onClick={()=>{setPractice(!practice);setAnswer(null);setRevealed(false);}}>{t(practice?'study.compare':'study.predict')}</button></div>}
  <div className="ar-variants" role="group" aria-label={t('study.changeSentence')}>{variants.map((v,i)=><button type="button" key={i} aria-pressed={index===i} onClick={()=>{setIndex(i);setAnswer(null);setRevealed(false);}}>{v.label||t('study.variant',{n:i+1})}</button>)}</div>
  {variant&&<div className="ar-experiment-body"><p className="ar-sentence">{variant.sentence}</p>{!practice?<div className="ar-observation">{variant.observation}</div>:<><p className="ar-study-help">{t('study.predictHelp')}</p><div className="ar-choice-list">{choices.map(value=><button type="button" className={'ar-choice'+(answer===value?(value===variant.observation?' is-correct':' is-wrong'):'')} key={value} disabled={answer===variant.observation||revealed} onClick={()=>setAnswer(value)}>{value}</button>)}</div><Feedback kind={answer===variant.observation?'correct':answer?'wrong':'neutral'}>{answer===variant.observation?variant.observation:answer?t('study.tryPrediction'):null}</Feedback>{revealed&&<Feedback>{variant.observation}</Feedback>}<button type="button" className="ar-study-button" onClick={()=>setRevealed(true)}>{t('study.reveal')}</button></>}</div>}
 </>;
}
function SentenceBuilder({p,t}){
 const sentence=p.arabicSentence||'',tiles=mixedTiles(sentence);
 const [practice,setPractice]=useState(false),[picked,setPicked]=useState([]),[feedback,setFeedback]=useState(null),[revealed,setRevealed]=useState(false);
 const pick=id=>{setPicked([...picked,id]);setFeedback(null);setRevealed(false);};
 const remove=id=>{setPicked(picked.filter(x=>x!==id));setFeedback(null);};
 return <div className="ar-builder"><p className="ar-study-help">{t('study.buildHelp')}</p>{(!practice||revealed)&&<p className="ar-sentence ar-model">{sentence}</p>}
  {!practice?<button type="button" className="ar-study-button" onClick={()=>setPractice(true)}>{t('study.buildStart')}</button>:<>
   <div className="ar-built-sentence" role="group" aria-label={t('study.answer')}>{picked.length?picked.map(id=>{const token=tiles.find(v=>v.id===id);return <button type="button" key={id} className="ar-word-tile is-picked" aria-label={t('study.removeWord',{word:token.text})} onClick={()=>remove(id)}>{token.text}</button>;}):<span className="ar-study-help">{t('study.buildEmpty')}</span>}</div>
   <div className="ar-word-bank" role="group" aria-label={t('study.wordBank')}>{tiles.map(token=><button type="button" className="ar-word-tile" key={token.id} disabled={picked.includes(token.id)} onClick={()=>pick(token.id)}>{token.text}</button>)}</div>
   <div className="ar-study-actions"><button type="button" className="ar-study-button ar-primary" onClick={()=>setFeedback(picked.length===tiles.length&&isModelOrder(picked,tiles)?'correct':'wrong')}>{t('study.check')}</button><button type="button" className="ar-study-button" onClick={()=>setRevealed(!revealed)} aria-pressed={revealed}>{t('study.show')}</button><button type="button" className="ar-study-button" onClick={()=>{setPicked([]);setFeedback(null);setRevealed(false);}}>{t('study.reset')}</button></div>
   <Feedback kind={feedback}>{feedback?t(feedback==='correct'?'study.correct':'study.buildAgain'):null}</Feedback>
  </>}
 </div>;
}
function WordAnalysis({p,t}){
 const tokens=Array.isArray(p.arabicTokens)?p.arabicTokens:[],choices=choiceTexts(tokens.map(v=>v.role));
 const [index,setIndex]=useState(null),[practice,setPractice]=useState(false),[answer,setAnswer]=useState(null),[revealed,setRevealed]=useState(false);
 const token=tokens[index],visible=token&&(!practice||answer===token.role||revealed);
 return <>{choices.length>1&&<div className="ar-study-actions"><button type="button" className="ar-study-button" aria-pressed={practice} onClick={()=>{setPractice(!practice);setAnswer(null);setRevealed(false);}}>{t(practice?'study.tokenRead':'study.tokenPractice')}</button></div>}
  <div className="ar-token-list">{tokens.map((v,i)=><button type="button" className="ar-token" key={i} aria-pressed={index===i} onClick={()=>{setIndex(i);setAnswer(null);setRevealed(false);}}>{v.word}</button>)}</div>
  <div className="ar-token-result">{!token?<p>{t('study.tapWord')}</p>:<>{practice&&!visible&&<><p className="ar-study-help">{t('study.chooseRole')}</p><div className="ar-choice-list">{choices.map(v=><button type="button" className={'ar-choice'+(answer===v?' is-wrong':'')} key={v} onClick={()=>setAnswer(v)}>{v}</button>)}</div><Feedback kind="wrong">{answer?t('study.tryRole'):null}</Feedback><button type="button" className="ar-study-button" onClick={()=>setRevealed(true)}>{t('study.reveal')}</button></>}{visible&&<div aria-live="polite"><strong>{token.word}</strong><dl><dt>{t('study.role')}</dt><dd>{token.role||'—'}</dd><dt>{t('study.case')}</dt><dd>{token.case||'—'}</dd><dt>{t('study.reason')}</dt><dd>{token.reason||'—'}</dd></dl></div>}</>}</div>
 </>;
}

export default function ArabicVisualBlock({block}){
 const {lang}=useLocale(),t=(key,vars)=>arabicStudyText(lang,key,vars),p=block.props||{},role=p.arabicRole;
 if(!ARABIC_VISUAL_ROLES.includes(role))return null;
 const lines=value=>String(value??'').split('\n').map((line,i)=><p key={i}>{line}</p>);
 const signature=JSON.stringify(p)+blockText(block);
 return <section className={`ar-visual ar-${role}`} dir="rtl" aria-label={p.arabicTitle||undefined}>
  {p.arabicTitle&&<h3 className="ar-vtitle">{p.arabicTitle}</h3>}
  {role==='rule'&&<RuleRecall key={signature} block={block} t={t}/>}
  {role==='table'&&<GrammarTable key={signature} p={p} t={t}/>}
  {role==='experiment'&&<SentenceExperiment key={signature} p={p} t={t}/>}
  {role==='construction'&&<SentenceBuilder key={signature} p={p} t={t}/>}
  {role==='parsing'&&<WordAnalysis key={signature} p={p} t={t}/>}
  {role==='comparison'&&<div className="ar-cards">{(p.visualCards||[]).map((v,i)=><article key={i}><h4>{v.title}</h4>{lines(v.text)}</article>)}</div>}
  {role==='formula'&&<div className="ar-formula">{(p.formulaParts||[]).map((v,i)=><span key={i}>{v}</span>)}</div>}
  {role==='diagram'&&<div className="ar-relations">{(p.diagramRelations||[]).map((v,i)=><div className="ar-relation" key={i}><strong>{v.from}</strong><span className="ar-edge"><b aria-hidden="true">←</b>{v.label}</span><strong>{v.to}</strong>{v.note&&<p>{v.note}</p>}</div>)}</div>}
  {p.visualCaption&&<p className="ar-caption">{p.visualCaption}</p>}
 </section>;
}
