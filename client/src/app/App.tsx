import {MotionView} from '../shared/ui/NativeMotion';
import AppBoundary from '../shared/ui/AppBoundary';
import LaunchScreen from '../shared/ui/LaunchScreen';
import WebMotion from '../shared/ui/WebMotion';
import { PreferencesProvider, usePreferences } from '../shared/model/preferences';
import { useEffect, useState } from 'react';
import { Keyboard, Linking, Platform, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { useFonts, PlusJakartaSans_400Regular, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans';
import type { Session } from '@supabase/supabase-js';
import AuthScreen from '../pages/auth';
import AccountPanel from '../features/account';
import MainScreen from '../pages/workspace';
import type { Lang } from '../shared/lib/data';
import { saveProfile, signOut, handleAuthCallback } from '../entities/session';
import { initialWebAuthUrl, supabase } from '../shared/lib/supabase';
import { useColors } from '../shared/lib/theme';
import { getDeviceValue, removeDeviceValue, setDeviceValue } from '../shared/lib/deviceStorage';

export default function App(){return <PreferencesProvider><AppBoundary><AppContent/></AppBoundary></PreferencesProvider>;}
const guestSessionKey = 'madadkor-guest-session';
function AppContent() {
 const {preferences}=usePreferences();
 const C = useColors();

 const [fontsLoaded,fontError] = useFonts({PlusJakartaSans_400Regular,PlusJakartaSans_600SemiBold,PlusJakartaSans_700Bold,PlusJakartaSans_800ExtraBold});
 const [session,setSession]=useState<Session|null>(null);
 const [guest,setGuest]=useState(false);
 const [demo,setDemo]=useState(false);
 const [guestReady,setGuestReady]=useState(false);
 const [initializing,setInitializing]=useState(Boolean(supabase));
 const [recovery,setRecovery]=useState(false);
 const [error,setError]=useState('');
 const [language,setLanguage]=useState<Lang>('ru');
 useEffect(()=>{
  let active=true;
  void getDeviceValue(guestSessionKey).then(value=>{if(active)setGuest(value==='1')}).catch(()=>{if(active)setError('Could not restore the guest session from this device.')}).finally(()=>{if(active)setGuestReady(true)});
  return ()=>{active=false};
 },[]);
 useEffect(()=>{
  const client=supabase;
  if(!client)return;
  const webUrl = initialWebAuthUrl ? new URL(initialWebAuthUrl) : null;
  const recoveryReturn = webUrl?.searchParams.get('auth') === 'recovery';
  const callbackParams = new URLSearchParams(webUrl?.hash.slice(1));
  webUrl?.searchParams.forEach((value,key)=>callbackParams.set(key,value));
  const hasCallback = ['code','access_token','error','error_code','error_description'].some(key=>callbackParams.has(key));
  let active=true,authChanged=false;
  let transition:ReturnType<typeof setTimeout>|undefined;
  const applySession=(next:Session|null)=>{Keyboard.dismiss();if(transition)clearTimeout(transition);transition=setTimeout(()=>{if(active){setSession(next);setInitializing(false)}},Platform.OS==='android'?250:0)};
  const {data:{subscription}}=client.auth.onAuthStateChange((event,next)=>{
   authChanged=true;applySession(next);
   if(event==='PASSWORD_RECOVERY')setRecovery(true);
   if(event==='SIGNED_OUT')setRecovery(false);
  });
  void (async()=>{
   const {error:callbackError}=await client.auth.initialize();
   const {data,error:sessionError}=await client.auth.getSession();
   if(!active)return;
   const failure=callbackError||sessionError;
   let restoredSession=data.session;
   const exchangedCode=callbackParams.has('code')&&Platform.OS==='web'&&!new URL(window.location.href).searchParams.has('code');
   if(failure||((recoveryReturn||callbackParams.get('type')==='recovery')&&!exchangedCode&&!callbackParams.has('access_token'))){
    setError(recoveryReturn||callbackParams.get('type')==='recovery'
     ? 'This password reset link is invalid, expired, or was opened in a different browser. Request a new link from Madadkor and open it in the same browser.'
     : failure?.message||'Could not open the sign-in link.');
   }
   const recoveryCallback = (recoveryReturn&&exchangedCode) || callbackParams.get('type')==='recovery';
   if(recoveryCallback&&!failure&&data.session&&(exchangedCode||callbackParams.has('access_token')))setRecovery(true);
   if(!failure&&!restoredSession&&await getDeviceValue(guestSessionKey)==='1'&&!hasCallback&&!recoveryReturn){
    const {data:guestData,error:guestError}=await client.auth.signInAnonymously();
    if(guestError)setError(`Online guest features are unavailable. Enable anonymous sign-ins in Supabase. ${guestError.message}`);
    else restoredSession=guestData.session;
   }
   if(webUrl&&(hasCallback||recoveryReturn)){
    for(const key of ['auth','code','sb_flow_id','error','error_code','error_description'])webUrl.searchParams.delete(key);
    if(callbackParams.has('access_token')||callbackParams.has('error')||callbackParams.has('error_code'))webUrl.hash='';
    window.history.replaceState(window.history.state,'',webUrl);
   }
   if(!authChanged)applySession(restoredSession);
  })().catch(()=>{
   if(!active)return;
   setError('Could not restore your account. Please sign in again.');
   setInitializing(false);
  });
  // Supabase handles the web PKCE callback once through detectSessionInUrl.
  const acceptNativeUrl=async(url:string|null|undefined)=>{
   if(!url||Platform.OS==='web')return;
   try{
    const result=await handleAuthCallback(url);
    if(result.recovery)setRecovery(true);
   }catch(error){setError((error as Error).message)}
  };
  if(Platform.OS!=='web')void Linking.getInitialURL().then(acceptNativeUrl).catch(()=>setError('Could not open the login link. Please try signing in again.'));
  const links=Linking.addEventListener('url',event=>void acceptNativeUrl(event.url));
  return ()=>{active=false;if(transition)clearTimeout(transition);subscription.unsubscribe();links.remove()};
 },[]);
 const displayName=session?.user.user_metadata?.display_name||session?.user.user_metadata?.full_name||'Member';
 useEffect(()=>{
  if(!session?.user)return;
  if(session.user.is_anonymous)return;
  void removeDeviceValue(guestSessionKey).catch(()=>setError('Could not clear the saved guest session.'));
 },[session?.user]);
 useEffect(()=>{
  if(session?.user&&!session.user.is_anonymous)void saveProfile(session.user,displayName,language).then(({error})=>{if(error)setError(error)}).catch(()=>setError('Could not sync your profile. Please retry.'));
 },[session?.user,displayName,language]);
 const isGuest=session?.user?Boolean(session.user.is_anonymous):guest;
 async function enterGuest(){
  try{
   setDemo(false);
   await setDeviceValue(guestSessionKey,'1');
   setGuest(true);
   setError('');
   if(supabase){
    const {error}=await supabase.auth.signInAnonymously();
    if(error)setError(`Online guest features are unavailable. Enable anonymous sign-ins in Supabase. ${error.message}`);
   }else setError('Online guest features are unavailable because Supabase is not configured.');
  }
  catch(error){setError(error instanceof Error?error.message:'Could not save the guest session. Please try again.')}
 }
 function enterDemo(){setError('');setDemo(true)}
 async function leave(){try{await signOut();await removeDeviceValue(guestSessionKey);setGuest(false);setRecovery(false)}catch(error){setError((error as Error).message)}}
 const ready=(fontsLoaded||Boolean(fontError))&&!initializing&&guestReady;
 return <SafeAreaProvider><SafeAreaView style={{flex:1,backgroundColor:C.paper}}>
  <WebMotion/><StatusBar style={preferences.theme==='dark'?'light':'dark'}/>
  {ready&&!!error&&<Text accessibilityRole="alert" onPress={()=>setError('')} style={{color:C.danger,padding:12}}>{error} ×</Text>}
  {ready&&<MotionView key={recovery?'recovery':session?'workspace':demo?'demo':isGuest?'guest':'welcome'} style={{flex:1,minHeight:0}}>
  {recovery&&session?<View style={{flex:1,justifyContent:'center',padding:20}}><AccountPanel language={language} recovery onDone={()=>setRecovery(false)} onSignOut={leave}/></View>
   :session||guest||demo?<MainScreen key={session?.user.id||'guest'} language={language} onLanguage={setLanguage} onSignOut={demo?()=>setDemo(false):leave} onAccountDeleted={()=>{setGuest(false);setDemo(false);setRecovery(false);setSession(null);setError('')}} guest={isGuest} demo={demo} userId={demo?undefined:session?.user.id} displayName={demo?'DEMO':displayName}/>
   :<AuthScreen language={language} onLanguage={setLanguage} onGuest={enterGuest} onDemo={enterDemo} onMessage={setError}/>}
  </MotionView>}
 </SafeAreaView>
 <LaunchScreen ready={ready}/>
 </SafeAreaProvider>;
}
