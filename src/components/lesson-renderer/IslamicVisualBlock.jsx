import '../../lib/lesson-css/islamic.css';
export const ISLAMIC_VISUAL_ROLES = ['table','comparison','formula','callout','diagram'];
// Text remains plain author input; React escapes every cell and relationship label.
export default function IslamicVisualBlock({ block }) {
 const p=block.props || {}, role=p.islamicRole;
 if (!ISLAMIC_VISUAL_ROLES.includes(role)) return null;
 const columns=Array.isArray(p.tableColumns)?p.tableColumns:[];
 const rawWidths=Array.isArray(p.tableWidths)?p.tableWidths:[];
 const validWidths=rawWidths.length===columns.length && rawWidths.every(v=>typeof v==='number' && Number.isFinite(v) && v>0);
 const totalWidth=validWidths?rawWidths.reduce((a,b)=>a+b,0):0;
 const widths=totalWidth>0?rawWidths.map(v=>100*v/totalWidth):[];
 const text=(block.content || []).map(c=>c.text || '').join('\n');
 const title=p.islamicTitle || '';
 const body=p.visualText ?? text;
 const cell=value=>String(value || '').split(/(\([^()]*[0-9٠-٩][^()]*\/[^()]*\))/g).map((part,i)=>/^\(/.test(part)?<span className="iv-exam-ref" key={i}>{part}</span>:part);
 const rule=row=>/إظهار/.test(row[0])?'izhar':/إقلاب/.test(row[0])?'iqlab':/إدغام/.test(row[0])?'idgham':/إخفاء/.test(row[0])?'ikhfa':'';
 const lines=value=>String(value || '').split('\n').filter(Boolean).map((v,i)=><p key={i}>{v}</p>);
 const collapsible=role==='callout' && p.visualExpandable;const Container=collapsible?'details':'section';
 return <Container open={collapsible?p.islamicOpen:undefined} className={`${collapsible?'iv-disclosure ':''}islamic-visual iv-${role} iv-${p.visualTone || 'gold'}`} dir="rtl">
  {title && (collapsible?<summary className="iv-title">{title}<span className="iv-note-chevron" aria-hidden="true">⌄</span></summary>:<h3 className="iv-title">{title}</h3>)}
  {role==='table' && <div className="iv-scroll" tabIndex={0} role="region" aria-label={title || 'جدول'}><table className={(p.tableColumns || []).length>3 ? 'iv-wide' : ''}>
   {widths.length>0 && <colgroup>{widths.map((width,i)=><col key={i} style={{width:`${width}%`}}/>)}</colgroup>}
   {!p.tableHideHeader && <thead><tr>{columns.map((v,i)=><th scope="col" key={i} style={widths.length?{width:`${widths[i]}%`}:undefined}>{v}</th>)}</tr></thead>}
   <tbody>{(p.tableRows || []).map((row,i)=><tr key={i} data-rule={rule(row)}>{(p.tableColumns || []).map((_,j)=>j===0 ? <th scope="row" key={j} style={widths.length?{width:`${widths[j]}%`}:undefined}>{cell(row[j])}</th> : <td key={j} style={widths.length?{width:`${widths[j]}%`}:undefined}>{cell(row[j])}</td>)}</tr>)}</tbody>
  </table></div>}
  {role==='comparison' && <div className="iv-cards">{(p.visualCards || []).map((v,i)=><article key={i}><h4>{v.title}</h4>{lines(v.text)}</article>)}</div>}
  {role==='formula' && <div className="iv-formula">{(p.formulaParts || []).map((v,i)=><span key={i}>{v}</span>)}</div>}
  {role==='callout' && <div className="iv-body">{lines(body)}</div>}
  {role==='diagram' && <div className="iv-relations">{(p.diagramRelations || []).map((r,i)=><div className="iv-relation" key={i}><strong>{r.from}</strong><span className="iv-edge">←<small>{r.label}</small></span><strong>{r.to}</strong>{r.note && <p>{r.note}</p>}</div>)}</div>}
  {p.visualCaption && <p className="iv-caption">{p.visualCaption}</p>}
 </Container>;
}
