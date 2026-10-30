export const BIOLOGY_PARTS=[['chapter','عنوان فصل'],['lesson','عنوان درس'],['topic','عنوان موضوع'],['text','نص'],['definition','تعريف أو مصطلح'],['note','ملاحظة'],['question','سؤال وجوابه'],['table','جدول شرح'],['comparison','جدول مقارنة'],['diagram','رسم علمي'],['experiment','تجربة'],['summary','ملخص']].map(([role,labelAr])=>({role,labelAr}));
export const BIOLOGY_ROLES=BIOLOGY_PARTS.map(p=>p.role);
export function makeBiologyBlock(role,makeBlock) {
 if(!BIOLOGY_ROLES.includes(role))throw new Error('Unsupported biology role');
 const b=makeBlock('paragraph');
 const props={...(b.props||{}),biologyRole:role,biologyTitle:'',biologyTone:'teal',sourcePages:[]};
 if(['table','comparison'].includes(role))Object.assign(props,{tableColumns:['العمود الأول','العمود الثاني'],tableRows:[['','']],tableWidths:[],tableHideHeader:false,tableSpans:[]});
 if(role==='question')props.answerBlocks=[{type:'text',text:''}];
 if(role==='diagram')Object.assign(props,{diagramUrl:'',diagramAlt:'',diagramLabels:[],biologyCaption:''});
 if(role==='experiment')props.experiment={aim:'',materials:'',steps:[],observations:'',conclusion:'',precautions:''};
 return {...b,content:[{text:''}],props};
}