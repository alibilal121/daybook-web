import {test} from 'node:test';
import assert from 'node:assert/strict';
import {localizeMatchSupport,isUnavailableListening} from './exerciseSupport.js';
test('Arabic matching preserves target text and pair order while localizing meanings',()=>{
 const ex={id:'e1',type:'match',correct_answer:'all-pairs',options:['merhaba','hello','günaydın','good morning'],
 metadata:JSON.stringify({ar:{options:['merhaba','مرحبًا','günaydın','صباح الخير']}})};
 const ar=localizeMatchSupport(ex,'ar');
 assert.deepEqual(ar.options,['merhaba','مرحبًا','günaydın','صباح الخير']);
 assert.equal(ar.correct_answer,ex.correct_answer);
 assert.equal(localizeMatchSupport(ex,'en'),ex);
 assert.deepEqual(ex.options,['merhaba','hello','günaydın','good morning']);
});
test('invalid translations cannot change target text, pair identity or other exercise answers',()=>{
 const ex={type:'match',options:['merhaba','hello'],metadata:{ar:{options:['wrong target','مرحبًا']}}};
 assert.equal(localizeMatchSupport(ex,'ar'),ex);
 assert.equal(localizeMatchSupport({...ex,type:'multiple-choice'},'ar').options,ex.options);
 assert.equal(localizeMatchSupport({...ex,metadata:'invalid'},'ar').options,ex.options);
});
test('only listening without a usable audio URL is unavailable',()=>{
 for(const audio_url of [null,undefined,'','   ','https://api.streamelements.com/kappa/v2/speech?text=hello','javascript:alert(1)'])assert.equal(isUnavailableListening({type:'listening',audio_url}),true);
 assert.equal(isUnavailableListening({type:'listening',audio_url:'https://example.com/a.mp3'}),false);
 assert.equal(isUnavailableListening({type:'speaking',audio_url:null}),false);
});
