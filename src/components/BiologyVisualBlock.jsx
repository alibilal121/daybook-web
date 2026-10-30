import {BIOLOGY_ROLES} from '../lib/biology-theme';
import {normalizedWidths,layoutTable} from '../lib/biology-table';
import '../lib/biology.css';

const full=u=>!u?'':/^https?:\/\//.test(u)?u:u.startsWith('/')?'https://realtime.erydu.com'+u:'';
const lines=s=>String(s||'').split('\n').map((v,i)=><p key={i} className="bio-paragraph" dir="auto">{v||'\u00a0'}</p>);
export function BiologyTable({columns=[],rows=[],spans=[],widths=[],hideHeader=false,title='',caption=''}) {
 const {hidden,roots,errors}=layoutTable(rows,columns,spans);
 const normalized=normalizedWidths(columns,widths);
 return <figure className="bio-table-wrap" dir="rtl">
  <div className="bio-table-scroll" role="region" tabIndex={0} aria-label={title||'جدول الأحياء'}>
   <table className="bio-table">
    {normalized.length>0&&<colgroup>{normalized.map((w,i)=><col key={i} style={{width:w+'%'}}/>)}</colgroup>}
    {!hideHeader&&<thead><tr>{columns.map((c,i)=><th scope="col" key={i}>{c}</th>)}</tr></thead>}
    <tbody>{rows.map((row,r)=><tr key={r}>{columns.map((_,c)=>{
      if(hidden[r]?.[c])return null;
      const span=roots.get(r+':'+c)||{},Tag=c===0?'th':'td';
      return <Tag key={c} scope={c===0?'row':undefined} rowSpan={span.rowSpan||1} colSpan={span.colSpan||1} dir="auto">{String(row?.[c]??'')}</Tag>;
    })}</tr>)}</tbody>
   </table>
  </div>
  {caption&&<figcaption className="bio-caption">{caption}</figcaption>}
  {!!errors.length&&<p role="alert" className="bio-error">{errors.join('؛ ')}</p>}
 </figure>;
}
function Answers({answers=[]}) {
 return <div className="bio-answers">{answers.map((a,i)=><div className="bio-answer-part" key={a.id||i}>
  {a.type==='text'&&lines(a.text)}
  {a.type==='image'&&a.url&&<figure><img className="bio-diagram-img" src={full(a.url)} alt={a.alt||a.caption||'شكل الجواب'}/>{a.caption&&<figcaption className="bio-caption">{a.caption}</figcaption>}</figure>}
  {a.type==='table'&&<BiologyTable columns={a.tableColumns||[]} rows={a.tableRows||[]} widths={a.tableWidths||[]} spans={a.tableSpans||[]} hideHeader={!!a.tableHideHeader} title={a.title||'جدول الجواب'} caption={a.caption||''}/>}
 </div>)}</div>;
}
export default function BiologyVisualBlock({block}) {
 const p=block?.props||{},role=p.biologyRole;
 if(!BIOLOGY_ROLES.includes(role))return null;
 const title=p.biologyTitle||'',text=p.biologyText??(block.content||[]).map(x=>x.text||'').join('\n');
 const tone=['teal','warning','red','neutral'].includes(p.biologyTone)?p.biologyTone:'teal';
 const Heading=role==='chapter'?'h2':role==='lesson'?'h3':'h4';
 const exp=p.experiment||{},parts=[['الهدف',exp.aim],['الأدوات',exp.materials],['الخطوات',exp.steps],['الملاحظات',exp.observations],['الاستنتاج',exp.conclusion],['الاحتياطات',exp.precautions]];
 return <section className={'biology-visual bio-'+role+' bio-tone-'+tone} data-biology-role={role} dir="rtl">
  {title&&<Heading className="bio-title">{title}</Heading>}
  {['chapter','lesson','topic','text','definition','note','summary'].includes(role)&&<div>{lines(text)}</div>}
  {role==='question'&&(p.biologyCollapsible
    ? <details className="bio-question-disclosure"><summary>{text||title}</summary><Answers answers={p.answerBlocks||[]}/></details>
    : <div className="bio-question-group"><p className="bio-question-text">{text||title}</p><Answers answers={p.answerBlocks||[]}/></div>)}
  {['table','comparison'].includes(role)&&<BiologyTable columns={p.tableColumns||[]} rows={p.tableRows||[]} spans={p.tableSpans||[]} widths={p.tableWidths||[]} hideHeader={!!p.tableHideHeader} title={title} caption={p.biologyCaption||''}/>}
  {role==='diagram'&&<figure>{p.diagramUrl&&<div className="bio-diagram-frame"><img className="bio-diagram-img" src={full(p.diagramUrl)} alt={p.diagramAlt||p.biologyCaption||'رسم علمي'} />{(p.diagramLabels||[]).map((l,i)=><span key={i} className="bio-diagram-label" style={{insetInlineStart:Math.min(100,Math.max(0,Number(l.x)||0))+'%',top:Math.min(100,Math.max(0,Number(l.y)||0))+'%'}}>{l.text}</span>)}</div>}{Array.isArray(p.diagramLegend)&&p.diagramLegend.length>0&&<ul className="bio-diagram-key">{p.diagramLegend.map((label,i)=><li key={i}>{label}</li>)}</ul>}{p.biologyCaption&&<figcaption className="bio-caption">{p.biologyCaption}</figcaption>}</figure>}
  {role==='experiment'&&<dl className="bio-experiment-parts">{parts.filter(([,v])=>Array.isArray(v)?v.length:!!v).map(([name,value],i)=><div key={i}><dt>{name}</dt><dd>{Array.isArray(value)?<ol>{value.map((item,j)=><li key={j}>{item}</li>)}</ol>:lines(value)}</dd></div>)}</dl>}
  {Array.isArray(p.sourcePages)&&p.sourcePages.length>0&&<small className="bio-source">المصدر: صفحات PDF {p.sourcePages.join('، ')}</small>}
 </section>;
}