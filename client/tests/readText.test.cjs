const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
const fs = require('node:fs');
const vm = require('node:vm');
function setup(voices = [{language:'en-US',identifier:'english'}]) {
 const calls=[]; let release;
 const speech={stop:()=>new Promise(resolve=>{release=resolve}),getAvailableVoicesAsync:async()=>voices,speak:(text,options)=>calls.push({text,options})};
 const module={exports:{}};
 const code=ts.transpileModule(fs.readFileSync('src/shared/model/readText.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
 vm.runInNewContext(code,{exports:module.exports,require:name=>name==='react-native'?{Platform:{OS:'android'}}:speech});
 return {api:module.exports,calls,release:()=>release()};
}
test('waits for native stop, chunks long replies, reports completion',async()=>{
 const t=setup(), states=[], errors=[];
 const work=t.api.readText('Hello world. '.repeat(500),'en-US',1,e=>errors.push(e),s=>states.push(s));
 assert.equal(t.calls.length,0);t.release();await work;
 for(let i=0;i<t.calls.length;i++){assert.ok(t.calls[i].text.length<200);t.calls[i].options.onDone();}
 assert.ok(t.calls.length>1);assert.deepEqual(errors,[]);assert.deepEqual(states,[true,false]);
});
test('stop prevents queued speech from restarting',async()=>{
 const t=setup();const work=t.api.readText('hello '.repeat(100),'en-US',1,()=>{});t.release();await work;
 const ended=t.calls[0].options.onDone;const stopped=t.api.stopReading();ended();assert.equal(t.calls.length,1);t.release();await stopped;
});
test('missing language voice gives actionable error instead of silent failure',async()=>{
 const t=setup(),errors=[];const work=t.api.readText('Hola','es-ES',1,e=>errors.push(e));t.release();await work;
 assert.equal(t.calls.length,0);assert.match(errors[0],/No es-ES reading voice/);
});
