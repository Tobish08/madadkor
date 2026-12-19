import {playWave} from '../webVoice';
import {loadSession} from './runtime';

// MMS Tajik alphabet in model vocabulary order. Underscore is the blank token.
const alphabet='оҷбкят уҳӯчеюцзмвпь—фшг_ӣжэёйғаъ‐рсдилхқн';
let session: ReturnType<typeof loadSession>|undefined;

function wave(samples:Float32Array) {
  const sampleRate=16000;
  const output=new Uint8Array(44+samples.length*2);
  const view=new DataView(output.buffer);
  const tag=(offset:number,text:string)=>{for(let i=0;i<text.length;i++)output[offset+i]=text.charCodeAt(i);};
  tag(0,'RIFF');view.setUint32(4,output.length-8,true);tag(8,'WAVE');tag(12,'fmt ');
  view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);
  view.setUint32(24,sampleRate,true);view.setUint32(28,sampleRate*2,true);
  view.setUint16(32,2,true);view.setUint16(34,16,true);tag(36,'data');view.setUint32(40,samples.length*2,true);
  for(let i=0;i<samples.length;i++)view.setInt16(44+i*2,Math.max(-1,Math.min(1,samples[i]))*32767,true);
  return output;
}

export async function readTajik(text:string,rate:number,signal:AbortSignal) {
  const normalized=text.normalize('NFC').toLowerCase()
    .replace(/[0-9]/g,digit=>[' сифр ',' як ',' ду ',' се ',' чор ',' панҷ ',' шаш ',' ҳафт ',' ҳашт ',' нӯҳ '][Number(digit)])
    .replace(/[^а-яёҷҳӯӣғқ—‐\s]/g,' ').replace(/\s+/g,' ').trim();
  const chunks=normalized.match(/.{1,160}(?:\s|$)|\S{1,160}/g);
  if(!chunks?.length)throw new Error('Матни тоҷикӣ барои хондан ёфт нашуд.');
  session??=loadSession().catch(error=>{session=undefined;throw error;});
  const {model,Tensor}=await session;
  for(const chunk of chunks){
    if(signal.aborted)return;
    const blank=BigInt(alphabet.indexOf('_'));
    const ids=[blank];
    for(const character of chunk.trim()){
      const id=alphabet.indexOf(character);
      if(id>=0)ids.push(BigInt(id),blank);
    }
    const value=(number:number)=>new Tensor('float32',Float32Array.of(number),[1]);
    const result=await model.run({
      x:new Tensor('int64',BigInt64Array.from(ids),[1,ids.length]),
      x_length:new Tensor('int64',BigInt64Array.of(BigInt(ids.length)),[1]),
      noise_scale:value(.667),noise_scale_w:value(.8),length_scale:value(1/rate),
    });
    if(signal.aborted)return;
    await playWave(wave(result.y.data as Float32Array).buffer,1,signal);
  }
}
