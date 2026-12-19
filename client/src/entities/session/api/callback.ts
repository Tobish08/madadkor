import { supabase } from '../../../shared/lib/supabase';
export const NATIVE_AUTH_REDIRECT='madadkor://auth/callback';
type CallbackResult={handled:boolean;recovery?:boolean};
const pending=new Map<string,Promise<CallbackResult>>();
/** Linking and the browser can deliver the same one-time callback concurrently. */
export function handleAuthCallback(url:string):Promise<CallbackResult>{
 const parsed=new URL(url);
 if(parsed.protocol!=='madadkor:'||parsed.hostname!=='auth'||parsed.pathname!=='/callback')return Promise.resolve({handled:false});
 if(pending.has(url))return pending.get(url)!;
 const work=(async()=>{
  if(!supabase)throw Error('Authentication is not configured.');
  const params=new URLSearchParams(parsed.hash.slice(1));parsed.searchParams.forEach((v,k)=>params.set(k,v));
  if(params.has('error'))throw Error(params.get('error_description')||params.get('error')||'Sign-in failed.');
  const code=params.get('code');
  if(code){const {error}=await supabase.auth.exchangeCodeForSession(code);if(error)throw error;return {handled:true,recovery:params.get('type')==='recovery'};}
  const access_token=params.get('access_token'),refresh_token=params.get('refresh_token');
  if(access_token&&refresh_token){const {error}=await supabase.auth.setSession({access_token,refresh_token});if(error)throw error;return {handled:true,recovery:params.get('type')==='recovery'};}
  throw Error('This sign-in link is incomplete or expired. Please request a new link.');
 })();
 pending.set(url,work);if(pending.size>8)pending.delete(pending.keys().next().value!);
 void work.catch(()=>pending.delete(url));return work;
}
