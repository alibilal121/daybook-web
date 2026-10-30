import { useLocale } from '../contexts/LocaleContext';
export function daybookDateLine() {
  return new Intl.DateTimeFormat('en-GB', {weekday:'long',day:'numeric',month:'long'}).format(new Date()).toUpperCase();
}
export default function DaybookMasthead({ size = 46 }) {
  const { lang } = useLocale();
  const ar = lang === 'ar';
  return (
    <div>
      <div style={{fontSize:11,fontWeight:600,letterSpacing:ar?0:1.7,color:'rgb(var(--c-slate))'}}>
        {ar ? new Intl.DateTimeFormat('ar-IQ',{weekday:'long',day:'numeric',month:'long'}).format(new Date()) : daybookDateLine()}
      </div>
      <div role="img" aria-label={ar?'اريدو':'Erydu'} style={{
        fontSize:ar?size*1.4:size,lineHeight:ar?1.55:1.15,fontWeight:ar?700:500,
        fontFamily:ar?"'Aref Ruqaa', 'Amiri', serif":"var(--calm-serif)",
        letterSpacing:ar?0:-1.5,color:'rgb(var(--c-ink))',marginTop:ar?2:14,
      }}>
        <span aria-hidden="true" dir={ar?'rtl':'ltr'} style={{display:'inline-block',whiteSpace:'nowrap'}}>
          {ar ? <>اريد<span style={{position:'relative',display:'inline-block',color:'rgb(var(--c-pine))'}}>
            و
            <svg aria-hidden="true" viewBox="0 0 60 22" style={{position:'absolute',width:'.72em',height:'.27em',bottom:'.04em',left:'-.05em',overflow:'visible'}} fill="none">
              <path d="M3 13C18 21 40 19 56 4" stroke="#BC9855" strokeWidth="2.8" strokeLinecap="round"/>
              <circle cx="56" cy="4" r="2.4" fill="#BC9855"/>
            </svg>
          </span></> : 'Erydu'}
        </span>
      </div>
      <p style={{margin:ar?'2px 0 0':'12px 0 0',fontFamily:'var(--calm-sans)',fontSize:13,fontWeight:500,lineHeight:1.8,color:'rgb(var(--c-slate))',letterSpacing:0}}>
        {ar?'افهم أكثر، وتقدّم بثقة.':'Understand more. Move forward with confidence.'}
      </p>
    </div>
  );
}
