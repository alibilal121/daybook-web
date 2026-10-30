export function normalizedWidths(cols=[],widths=[]){if(!Array.isArray(widths)||cols.length!==widths.length||!widths.every(n=>typeof n==='number'&&n>0&&Number.isFinite(n)))return [];const sum=widths.reduce((a,b)=>a+b,0);return widths.map(n=>100*n/sum)}
export function layoutTable(rows=[],cols=[],spans=[]){
const hidden=Array.from({length:rows.length},()=>Array(cols.length).fill(false));const roots=new Map();const errors=[];
for(const [i,s] of (spans||[]).entries()){
 const {row,col,rowSpan=1,colSpan=1}=s||{};
 if(![row,col,rowSpan,colSpan].every(Number.isInteger)||row<0||col<0||rowSpan<1||colSpan<1||row+rowSpan>rows.length||col+colSpan>cols.length){errors.push('invalid span #'+i);continue}
 if(rowSpan===1&&colSpan===1)continue;
 let overlaps=false;
 for(let y=row;y<row+rowSpan;y++)for(let x=col;x<col+colSpan;x++)if(hidden[y][x]||roots.has(y+':'+x))overlaps=true;
 if(overlaps){errors.push('overlapping span #'+i);continue}
 roots.set(row+':'+col,{rowSpan,colSpan});
 for(let y=row;y<row+rowSpan;y++)for(let x=col;x<col+colSpan;x++)hidden[y][x]=true;
 hidden[row][col]=false;
}
return {hidden,roots,errors};
}
export function validateBiologyTable(p={}){const cols=p.tableColumns||[],rows=p.tableRows||[],errors=[];if(!Array.isArray(cols)||cols.length<1)errors.push('missing columns');if(!Array.isArray(rows))errors.push('missing rows');else rows.forEach((row,i)=>{if(!Array.isArray(row)||row.length!==cols.length)errors.push('invalid row '+i)});if(Array.isArray(rows)&&Array.isArray(cols))errors.push(...layoutTable(rows,cols,p.tableSpans||[]).errors);return errors}
