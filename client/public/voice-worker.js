import createVoice from 'https://cdn.jsdelivr.net/npm/espeak-ng@1.0.2/dist/espeak-ng.js';

const wasmUrl = 'https://cdn.jsdelivr.net/npm/espeak-ng@1.0.2/dist/espeak-ng.wasm';
let compiled;

async function loadEngine() {
  const cache = await self.caches?.open('madadkor-speech-espeak-1.0.2').catch(() => undefined);
  const cached = await cache?.match(wasmUrl).catch(() => undefined);
  const response = cached ?? await fetch(wasmUrl);
  if (!response.ok) throw new Error('Speech engine unavailable.');
  const download = !cached && cache ? response.clone() : undefined;
  try {
    const module = await WebAssembly.compileStreaming(response);
    if (download) {
      void download.arrayBuffer().then(bytes => cache.put(wasmUrl, new Response(bytes, {
        headers: {'Content-Type':'application/wasm'},
      }))).catch(() => {});
    }
    return module;
  } catch (error) {
    if (cached) await cache.delete(wasmUrl).catch(() => {});
    if (download) void download.body?.cancel().catch(() => {});
    throw error;
  }
}

self.onmessage = async ({data:{id, text, language}}) => {
  try {
    compiled ??= loadEngine().catch(error => {
      compiled = undefined;
      throw error;
    });
    const module = await compiled;
    if (!text) return;
    const engine = await createVoice({
      arguments: ['-v', language, '-w', 'speech.wav', '--', text],
      instantiateWasm(imports, ready) {
        const instance = new WebAssembly.Instance(module, imports);
        ready(instance, module);
        return instance.exports;
      },
    });
    const audio = engine.FS.readFile('speech.wav').buffer;
    self.postMessage({id,audio}, [audio]);
  } catch {
    self.postMessage({id,audio:null});
  }
};
