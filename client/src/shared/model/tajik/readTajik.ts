// Metro loads readTajik.web.ts in browsers. Native uses the device speech engine.
export async function readTajik(_text:string,_rate:number,_signal:AbortSignal):Promise<void>{
  throw new Error('The browser speech model is unavailable on this device.');
}
