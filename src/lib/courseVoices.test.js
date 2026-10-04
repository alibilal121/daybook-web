import test from 'node:test';
import assert from 'node:assert/strict';
import {validateVoiceCatalog,voicesForRecording,resolveCourseRecording,selectCourseVoice,hydrateCourseVoices} from './courseVoices.js';
const key='a'.repeat(64), other='b'.repeat(64);
const pack=(id,keys=[key])=>({id,name:id,complete:true,base_url:`https://realtime.erydu.com/media/audio/voices/es-ES/${id}/`,recording_keys:keys});
const data={schema_version:1,languages:[{locale:'es-ES',default_variant:'first',variants:[pack('first'),pack('second')]}]};
const source=data.languages[0].variants[0].base_url+key+'.mp3';
test('complete packs resolve the same text key and preserve unknown recordings',()=>{
 validateVoiceCatalog(data);assert.equal(voicesForRecording(source,data).voices.length,2);
 assert.equal(resolveCourseRecording(source,null),source);
 assert.equal(resolveCourseRecording('https://example.com/file.mp3',data),'https://example.com/file.mp3');
 const store={getItem:()=> 'second'};
 assert.equal(resolveCourseRecording(source,data,store),pack('second').base_url+key+'.mp3');
 assert.equal(resolveCourseRecording(pack('first').base_url+other+'.mp3',data,store),pack('first').base_url+other+'.mp3');
});
test('partial, foreign and synthesis pack locations are rejected',()=>{
 for(const patch of [{complete:false},{base_url:'https://evil.example/audio/'},{base_url:'https://realtime.erydu.com/tts/'},{recording_keys:['invalid']}]){
 const broken=structuredClone(data);Object.assign(broken.languages[0].variants[1],patch);assert.throws(()=>validateVoiceCatalog(broken));
 }
});
test('choices survive blocked storage; late account response cannot undo a fresh click',()=>{
 const blocked={getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}};
 assert.equal(selectCourseVoice('es-ES','unknown',data,blocked),false);
 assert.equal(selectCourseVoice('fr-FR','second',data,blocked),false);
 assert.equal(selectCourseVoice('es-ES','second',data,blocked),true);
 hydrateCourseVoices({'course_voice_es-ES':'first'},data,blocked);
 assert.equal(resolveCourseRecording(source,data,blocked),pack('second').base_url+key+'.mp3');
});
