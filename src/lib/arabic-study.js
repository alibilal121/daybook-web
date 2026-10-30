// Source-based practice helpers. These do not grade or save school progress.
export const blockText = block => (block.content || []).map(part => part.text || '').join('\n');

export function recallParts(text, terms = []) {
  const intervals = [];
  for (const term of [...new Set(terms)].filter(Boolean)) {
    const start = text.indexOf(term);
    if (start < 0 || intervals.some(x => start < x.end && start + term.length > x.start)) continue;
    intervals.push({start, end: start + term.length, term});
  }
  intervals.sort((a,b) => a.start-b.start);
  const parts=[]; let cursor=0;
  for (const item of intervals) {
    if (item.start>cursor) parts.push({text:text.slice(cursor,item.start)});
    parts.push({text:item.term,blank:true,id:parts.length}); cursor=item.end;
  }
  if(cursor<text.length)parts.push({text:text.slice(cursor)});
  return parts;
}

export function mixedTiles(sentence) {
  const tiles=String(sentence || '').trim().split(/\s+/u).filter(Boolean).map((text,id)=>({text,id}));
  if(tiles.length<2)return tiles;
  // A stable non-model order avoids an accidental solved puzzle on first paint.
  return [...tiles.slice(1).reverse(),tiles[0]];
}
export const isModelOrder = (ids,tiles) => tiles
 ? ids.map(id=>tiles.find(t=>t.id===id)?.text).join(' ') === [...tiles].sort((a,b)=>a.id-b.id).map(t=>t.text).join(' ')
 : ids.every((id,index)=>id===index);
export const choiceTexts = values => [...new Set(values.filter(value=>typeof value==='string'&&value.trim()))].reverse();
