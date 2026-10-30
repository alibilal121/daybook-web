import {Inflate} from './physlab-inflate-vendor';
let previousArchive=null,previousSources=null;
export async function loadPhysicsSources(blocks,physicsBook){
 const pages=[...new Set((blocks||[]).filter(b=>b.props?.physicsRole==='sourceItem').map(b=>Number(b.props.sourcePdfPage)))];
 if(!pages.length)return {};
 const archive=physicsBook?.sourceArchive;if(typeof archive!=='string'||archive.length>1400000)throw Error('Missing source archive');
 if(archive===previousArchive)return previousSources;
 const bytes=Uint8Array.from(atob(archive),c=>c.charCodeAt(0));const inflate=new Inflate({to:'string'});let chunks=[],size=0;
 inflate.onData=chunk=>{size+=chunk.length;if(size>12000000)throw Error('Source archive too large');chunks.push(chunk)};inflate.push(bytes,true);if(inflate.err)throw Error('Invalid source archive');
 const decoded=JSON.parse(chunks.join(''));if(!decoded||typeof decoded!=='object'||pages.some(p=>!Array.isArray(decoded[String(p)]?.items)))throw Error('Source page unavailable');
 previousArchive=archive;previousSources=decoded;return decoded;
}
