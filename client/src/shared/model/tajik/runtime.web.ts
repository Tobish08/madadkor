import {modelUrl,modelSize} from './modelSource';
type OrtRuntime = typeof import('onnxruntime-web');

const dist='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/';
let runtime:Promise<OrtRuntime>|undefined;

function loadRuntime(){
  runtime??=new Promise<OrtRuntime>((resolve,reject)=>{
    const script=document.createElement('script');
    const failure=()=>{clearTimeout(timer);script.remove();reject(new Error('Could not load the speech engine.'));};
    const timer=setTimeout(failure,60000);
    script.src=dist+'ort.wasm.min.js';
    script.onload=()=>{
      const ort=(window as Window & {ort?:OrtRuntime}).ort;
      if(!ort){failure();return;}
      clearTimeout(timer);
      resolve(ort);
    };
    script.onerror=failure;
    document.head.appendChild(script);
  }).catch(error=>{runtime=undefined;throw error;});
  return runtime;
}

async function loadModel() {
  const cache = await globalThis.caches?.open('madadkor-tajik-voice-v1').catch(() => undefined);
  const cached = await cache?.match(modelUrl).catch(() => undefined);
  if (cached) {
    const bytes = await cached.arrayBuffer();
    if (bytes.byteLength === modelSize) return bytes;
    await cache?.delete(modelUrl).catch(() => {});
  }

  const controller = new AbortController();
  const onStall = () => controller.abort();
  let timeout = setTimeout(onStall, 60000);
  try {
    const response = await fetch(modelUrl, {signal:controller.signal});
    if (!response.ok || !response.body) throw new Error('Could not download the Tajik voice.');
    const reader = response.body.getReader();
    const model = new Uint8Array(modelSize);
    let offset = 0;
    try {
      while (true) {
        const {done, value} = await reader.read();
        if (done) break;
        clearTimeout(timeout);
        timeout = setTimeout(onStall, 60000);
        if (offset + value.byteLength > modelSize) throw new Error('Invalid Tajik voice download.');
        model.set(value, offset);
        offset += value.byteLength;
      }
    } finally {
      await reader.cancel().catch(() => {});
      reader.releaseLock();
    }
    if (offset !== modelSize) throw new Error('Incomplete Tajik voice download.');
    void cache?.put(modelUrl, new Response(model)).catch(() => {});
    return model.buffer;
  } finally {
    clearTimeout(timeout);
  }
}

export async function loadSession() {
  const [{Tensor,InferenceSession,env}, model] = await Promise.all([loadRuntime(), loadModel()]);
  env.wasm.numThreads=1;
  env.wasm.wasmPaths=dist;
  return {Tensor,model:await InferenceSession.create(model,{executionProviders:['wasm']})};
}
