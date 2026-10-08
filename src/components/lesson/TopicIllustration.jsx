function Person({ x, y = 58, color = '#0f9e85', skin = '#c98763', small = false }) {
  return <g transform={`translate(${x} ${y}) scale(${small ? .72 : 1})`}>
    <path d="M-17 61v24M17 61v24" stroke="#234f60" strokeWidth="12" strokeLinecap="round" />
    <path d="M-25 28l-13 23M25 28l13 23" stroke={skin} strokeWidth="10" strokeLinecap="round" />
    <rect x="-26" y="19" width="52" height="49" rx="17" fill={color} />
    <circle cy="0" r="20" fill={skin} />
    <path d="M-19-3q-4-24 18-25 21 0 22 24-12-2-19-10-5 10-21 11" fill="#3e3c42" />
    <path d="M-6 5q6 5 12 0" stroke="#643f36" strokeWidth="2" fill="none" strokeLinecap="round" />
  </g>;
}
function Bubble({ x, y, color = '#fff' }) {
  return <g fill={color}><rect x={x} y={y} width="52" height="28" rx="11" /><path d={`M${x + 10} ${y + 24}v13l14-13`} /><g fill="#77afad"><circle cx={x + 15} cy={y + 14} r="2" /><circle cx={x + 26} cy={y + 14} r="2" /><circle cx={x + 37} cy={y + 14} r="2" /></g></g>;
}
function House({ x = 85, y = 40 }) {
  return <g transform={`translate(${x} ${y})`}><rect x="0" y="37" width="130" height="79" rx="5" fill="#fff2d3" /><path d="M-14 40L65-10l80 50" fill="#e88f74" /><rect x="53" y="67" width="28" height="49" rx="3" fill="#54a6a0" /><rect x="15" y="57" width="24" height="23" rx="3" fill="#89ced0" /><rect x="94" y="57" width="24" height="23" rx="3" fill="#89ced0" /><path d="M27 57v23M15 68h24M106 57v23M94 68h24" stroke="#fff" strokeWidth="3" /></g>;
}
function Book({ x, y, color = '#e79075' }) {
  return <g transform={`translate(${x} ${y})`}><rect width="42" height="52" rx="5" fill={color} /><path d="M7 3v43" stroke="#fff" strokeWidth="2" opacity=".7" /><rect x="13" y="11" width="21" height="4" rx="2" fill="#fff2d3" /><path d="M28 0h7v15l-3-3-4 3z" fill="#f9d375" /></g>;
}

/** Original vector unit covers, with no embedded language or answer cues. */
export function TopicIllustration({ scene, className = '', preserveAspectRatio = 'xMidYMid meet', wide = false }) {
  if (!scene) return null;
  let content;
  switch (scene) {
    case 'greetings': case 'communication':
      content = <><Person x={95} y={65} /><Person x={207} y={65} color="#e9a170" skin="#f0c2a1" /><Bubble x={34} y={16} /><Bubble x={221} y={19} color="#fff0cf" /></>; break;
    case 'identity':
      content = <><rect x="55" y="33" width="210" height="113" rx="17" fill="#fff8e9" /><rect x="73" y="52" width="68" height="77" rx="8" fill="#b7e1d9" /><Person x={107} y={81} small /><g stroke="#89b5b0" strokeWidth="7" strokeLinecap="round"><path d="M160 63h69M160 82h49M160 105h65M160 123h33" /></g></>; break;
    case 'family':
      content = <><House x={88} y={9} /><Person x={84} y={77} color="#eaa06f" /><Person x={218} y={77} color="#488caf" skin="#f0c2a1" /><Person x={151} y={106} small skin="#dea27c" /></>; break;
    case 'routine':
      content = <><rect x="63" y="30" width="102" height="118" rx="12" fill="#fff8e9" /><rect x="63" y="30" width="102" height="25" rx="9" fill="#eaa07f" /><g fill="#add5cd">{[0,1,2].flatMap((r) => [0,1,2].map((c) => <rect key={`${r}-${c}`} x={79+c*25} y={67+r*23} width="15" height="13" rx="3" />))}</g><circle cx="222" cy="92" r="44" fill="#fff8e9" stroke="#75bcb3" strokeWidth="7" /><path d="M222 67v25l18 11" fill="none" stroke="#345c65" strokeWidth="5" strokeLinecap="round" /></>; break;
    case 'home': content = <><House /><path d="M39 154v-43" stroke="#9bb575" strokeWidth="7" /><ellipse cx="33" cy="112" rx="16" ry="27" fill="#75b998" /><ellipse cx="51" cy="125" rx="15" ry="21" fill="#8dccac" /><rect x="26" y="145" width="32" height="17" rx="5" fill="#e9a170" /></>; break;
    case 'food':
      content = <><rect x="45" y="137" width="230" height="14" rx="7" fill="#c69672" /><path d="M62 87h105v23q0 25-53 25T62 110z" fill="#fff6df" /><path d="M74 94h81" stroke="#e79b76" strokeWidth="8" strokeLinecap="round" /><path d="M198 76h41v40q0 17-21 17t-20-17z" fill="#62b6aa" /><path d="M239 87h8q19 14 0 27h-8" fill="none" stroke="#62b6aa" strokeWidth="7" /><path d="M102 47q-10 10 0 20M122 39q-10 10 0 20M219 43q-10 10 0 20" fill="none" stroke="#92beb8" strokeWidth="4" strokeLinecap="round" /></>; break;
    case 'city':
      content = <><rect x="44" y="65" width="68" height="87" rx="5" fill="#e7a687" /><rect x="127" y="30" width="71" height="122" rx="5" fill="#8abbbb" /><rect x="213" y="81" width="59" height="71" rx="5" fill="#f0cc7e" /><g fill="#fff6df">{[0,1,2].flatMap((r) => [0,1].map((c) => <rect key={`${r}-${c}`} x={142+c*25} y={47+r*28} width="13" height="16" rx="2" />))}<rect x="60" y="83" width="17" height="18" rx="3" /><rect x="88" y="83" width="12" height="18" rx="3" /></g><path d="M84 174q48-27 129 0" fill="none" stroke="#fff" strokeWidth="5" strokeDasharray="12 8" /></>; break;
    case 'shopping':
      content = <><path d="M57 84h85l8 68H50z" fill="#e9a170" /><path d="M77 87V67q24-26 47 0v20" fill="none" stroke="#fff2d3" strokeWidth="7" /><path d="M193 44l-35 26 16 23 16-10v69h59V83l16 10 16-23-35-26-26 13z" fill="#67b6ae" /><path d="M208 49q10 23 23 0" fill="none" stroke="#fff2d3" strokeWidth="5" /></>; break;
    case 'leisure':
      content = <><circle cx="98" cy="111" r="41" fill="#fff6df" stroke="#78b5b0" strokeWidth="5" /><path d="M85 76l-17 18 7 29 23 14 24-15 5-27-17-19z" fill="none" stroke="#78b5b0" strokeWidth="5" /><Book x={172} y={88} /><path d="M227 112V44l27-7v56" stroke="#e19c76" strokeWidth="6" fill="none" /><ellipse cx="216" cy="113" rx="13" ry="9" fill="#e19c76" /><ellipse cx="243" cy="95" rx="13" ry="9" fill="#e19c76" /></>; break;
    case 'health':
      content = <><rect x="59" y="72" width="150" height="75" rx="16" fill="#fff8e9" /><path d="M98 72V56h72v16" fill="none" stroke="#83bdb7" strokeWidth="8" /><path d="M133 91v36M115 109h36" stroke="#e8957f" strokeWidth="12" strokeLinecap="round" /><path d="M237 90q-24-35-24-8 0 17 24 34 24-17 24-34 0-27-24 8" fill="#e8957f" /></>; break;
    case 'travel':
      content = <><rect x="75" y="68" width="86" height="80" rx="15" fill="#e9a170" /><path d="M101 68V51h34v17M93 84v47M143 84v47" stroke="#fff2d3" strokeWidth="5" fill="none" /><circle cx="93" cy="153" r="6" fill="#345c65" /><circle cx="142" cy="153" r="6" fill="#345c65" /><path d="M191 84l66-45 10 7-37 41 28 10-7 9-34-5-21 24-9-4 12-28z" fill="#fff8e9" /><path d="M196 143q39 6 67-9" stroke="#8abfba" strokeWidth="4" strokeDasharray="7 7" fill="none" /></>; break;
    case 'study':
      content = <><rect x="48" y="128" width="225" height="12" rx="5" fill="#c69672" /><Book x={61} y={77} /><Book x={110} y={66} color="#6cafa9" /><path d="M179 83h72v46h-72z" fill="#8abfba" stroke="#fff8e9" strokeWidth="7" /><path d="M171 134h89" stroke="#345c65" strokeWidth="7" strokeLinecap="round" /><path d="M228 30l-8 35 9 3 8-35z" fill="#e9a170" /></>; break;
    case 'numbers':
      content = <><path d="M68 48h178v98H68zM68 72h178M68 100h178M68 126h178" stroke="#a88c73" strokeWidth="6" fill="none" /><g>{[0,1,2].flatMap((r) => [0,1,2,3].map((c) => <ellipse key={`${r}-${c}`} cx={88+c*31+(r===1?21:0)} cy={72+r*27} rx="10" ry="13" fill={r===0?'#e9a170':r===1?'#69b7ab':'#f0cc7e'} />))}</g></>; break;
    case 'weather':
      content = <><circle cx="116" cy="65" r="31" fill="#f0cc7e" /><g stroke="#f0cc7e" strokeWidth="5" strokeLinecap="round"><path d="M116 18v-8M116 111v9M69 65h-9M163 65h9M82 31l-7-7M149 99l7 7M150 31l7-7M82 98l-7 7" /></g><path d="M150 112q-18-31 14-36 9-28 39-14 19-15 35 13 30-1 27 27-2 16-24 16h-71q-17 0-20-6" fill="#fff8e9" /><path d="M184 137l-7 13M210 137l-7 13M236 137l-7 13" stroke="#70acbe" strokeWidth="6" strokeLinecap="round" /></>; break;
    case 'review':
      content = <><Book x={85} y={88} color="#65b4a7" /><Book x={133} y={79} /><Book x={181} y={88} color="#8baec9" /><path d="M155 19l9 20 22 3-16 15 4 23-19-11-20 11 4-23-16-15 23-3z" fill="#f0cc7e" /><path d="M67 48l-9-9M249 48l10-9M45 80h-9M273 80h9" stroke="#e9a170" strokeWidth="5" strokeLinecap="round" /></>; break;
    default: return null;
  }
  return <svg preserveAspectRatio={preserveAspectRatio} viewBox={`0 0 ${wide ? 540 : 320} 180`} className={className} aria-hidden="true" focusable="false">
    <rect width={wide ? 540 : 320} height="180" rx={wide ? 0 : 18} fill="#dff1ed" />
    <circle cx={wide ? 498 : 278} cy="24" r="54" fill="#cde7df" /><circle cx="26" cy="165" r="58" fill="#d0e9e3" />
    <ellipse cx={wide ? 270 : 160} cy="155" rx="118" ry="12" fill="#bddcd3" />
    <g transform={wide ? "translate(110 0)" : undefined}>{content}</g>
  </svg>;
}
