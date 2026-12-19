let context: AudioContext | undefined;
let voiceWorker: Worker | undefined;
let nextRequest = 0;

function getVoiceWorker() {
  if (voiceWorker) return voiceWorker;
  const worker = new Worker('/voice-worker.js', {type:'module'});
  voiceWorker = worker;
  worker.addEventListener('error', () => releaseWorker(worker), {once:true});
  return worker;
}

function releaseWorker(worker: Worker) {
  worker.terminate();
  if (voiceWorker === worker) voiceWorker = undefined;
}

export function warmFallback() {
  try { getVoiceWorker().postMessage({}); } catch { /* Manual playback can retry. */ }
}

export function prepareReading() {
  context ??= new AudioContext();
  if (context.state === 'suspended') void context.resume().catch(() => {});
}

export async function playWave(audio: ArrayBuffer, rate: number, signal: AbortSignal) {
  if (signal.aborted) return;
  prepareReading();
  const player = context!;
  if (player.state !== 'running') throw new Error('Audio is blocked until you interact with the page.');
  const buffer = await player.decodeAudioData(audio);
  if (signal.aborted) return;
  await new Promise<void>(resolve => {
    const source = player.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    source.connect(player.destination);
    const stop = () => source.stop();
    source.onended = () => {
      signal.removeEventListener('abort', stop);
      source.disconnect();
      resolve();
    };
    signal.addEventListener('abort', stop, {once:true});
    source.start();
  });
}

export async function readFallback(chunks: string[], language: string, rate: number, signal: AbortSignal) {
  if (signal.aborted) return;
  const worker = getVoiceWorker();
  for (const text of chunks) {
    const id = ++nextRequest;
    const audio = await new Promise<ArrayBuffer | null>(resolve => {
      const abort = () => finish(null);
      const error = () => finish(null);
      const message = (event: MessageEvent<{id:number;audio:ArrayBuffer|null}>) => {
        if (event.data.id === id) finish(event.data.audio);
      };
      const timeout = setTimeout(() => {
        releaseWorker(worker);
        finish(null);
      }, 300000);
      function finish(value: ArrayBuffer | null) {
        clearTimeout(timeout);
        signal.removeEventListener('abort', abort);
        worker.removeEventListener('message', message);
        worker.removeEventListener('error', error);
        resolve(value);
      }
      worker.addEventListener('message', message);
      worker.addEventListener('error', error);
      signal.addEventListener('abort', abort, {once:true});
      try { worker.postMessage({id,text,language}); } catch { finish(null); }
    });
    if (signal.aborted) return;
    if (!audio) throw new Error('Speech synthesis failed.');
    await playWave(audio, rate, signal);
    if (signal.aborted) return;
  }
}
