import {videoFrame} from '../lib/videoFrame';
import {IconButton,Skeleton,Thinking} from '../../../shared/ui/Feedback';
import { randomUUID } from 'expo-crypto';
import TextInput from '../../../shared/ui/Input';
import { MotionPress as TouchableOpacity, MotionView, useReducedMotion } from '../../../shared/ui/NativeMotion';
import { usePreferences } from '../../../shared/model/preferences';
import { hasLocalReader, prepareReading, readText, stopReading } from '../../../shared/model/readText';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Animated, BackHandler, Easing, Image, Linking, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useColors } from '../../../shared/lib/theme';
import { type Lang, value } from '../../../shared/lib/data';
import { supabase } from '../../../shared/lib/supabase';
import { getFunctionErrorMessage } from '../../../shared/lib/functionError';
import { useScreenStyles } from '../../../shared/lib/screenStyles';
import { getDeviceValue, setDeviceValue } from '../../../shared/lib/deviceStorage';

type Message={role:'assistant'|'user';text:string};
type GuestChat={id:string;title:string;messages:Message[]};
const DEMO_ASSISTANT_MESSAGES:Record<Lang,Message[]> = {
 en:[{role:'user',text:'A recruiter asks for a fee before giving me a contract. What should I do?'},{role:'assistant',text:'Treat an upfront recruitment fee as a warning sign. Do not send money or original documents. Verify the employer and recruiter through official channels, request a written contract, and check visa requirements with the destination country’s government.'}],
 ru:[{role:'user',text:'Посредник просит оплату до договора. Что делать?'},{role:'assistant',text:'Требование предоплаты за трудоустройство — повод насторожиться. Не отправляйте деньги и оригиналы документов. Проверьте работодателя по официальным источникам, запросите письменный договор и уточните правила визы на государственном сайте.'}],
 tj:[{role:'user',text:'Миёнарав пеш аз шартнома пул талаб мекунад. Чӣ кор кунам?'},{role:'assistant',text:'Пешпардохт барои пайдо кардани кор метавонад нишонаи хатар бошад. Пул ё асли ҳуҷҷатҳоро нафиристед. Корфарморо аз манбаъҳои расмӣ санҷед, шартномаи хаттӣ талаб кунед ва қоидаҳои раводидро дар сомонаи давлатӣ бинед.'}],
};
const DEMO_REVIEW_MESSAGES:Record<Lang,Message[]> = {
 en:[{role:'user',text:'Sample offer: pay a recruitment fee before receiving a written contract.'},{role:'assistant',text:'Demo assessment: this is a warning sign, not proof of fraud. Do not pay upfront. Verify the employer independently, ask for a written contract with clear pay and deductions, and confirm visa rules with official authorities.'}],
 ru:[{role:'user',text:'Пример предложения: оплатить посреднику до получения договора.'},{role:'assistant',text:'Демо-оценка: это тревожный признак, но не доказательство мошенничества. Не платите заранее. Самостоятельно проверьте работодателя, запросите договор с условиями оплаты и уточните правила визы у официальных органов.'}],
 tj:[{role:'user',text:'Намунаи пешниҳод: пеш аз гирифтани шартнома ба миёнарав пул додан.'},{role:'assistant',text:'Арзёбии демо: ин нишонаи нигаронӣ аст, аммо далели қаллобӣ нест. Пешакӣ пул надиҳед. Корфарморо мустақилона санҷед, шартномаи хаттиро талаб кунед ва қоидаҳои раводидро аз мақоми расмӣ муайян намоед.'}],
};
function isGuestMessage(value:unknown):value is Message{
 return typeof value==='object'&&value!==null&&'role' in value&&'text' in value&&
  (value.role==='assistant'||value.role==='user')&&typeof value.text==='string';
}
function isGuestChat(value:unknown):value is GuestChat{
 return typeof value==='object'&&value!==null&&'id' in value&&'title' in value&&'messages' in value&&
  typeof value.id==='string'&&typeof value.title==='string'&&Array.isArray(value.messages)&&value.messages.every(isGuestMessage);
}

export default function Assistant({language,userId,guest,review=false,demo=false,onLogin}:{language:Lang;userId?:string;guest:boolean;review?:boolean;demo?:boolean;onLogin:()=>void}){
 const [preparing,setPreparing]=useState(false);
 const C = useColors();
 const extra = make_extra(C);
 const styles = useScreenStyles();
 const reducedMotion=useReducedMotion();
 const [drawerProgress]=useState(()=>new Animated.Value(0));
 const drawerTranslate=drawerProgress.interpolate({inputRange:[0,1],outputRange:[-24,0]});

 const [messages,setMessages]=useState<Message[]>(()=>demo?(review?DEMO_REVIEW_MESSAGES[language]:DEMO_ASSISTANT_MESSAGES[language]):[]);
 const [outgoing,setOutgoing]=useState<string|null>(null);
 const [thinking,setThinking]=useState(false);
 const [question,setQuestionState]=useState('');const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [image,setImage]=useState<{base64:string;mime:string;uri:string;kind?:'video'}|null>(null);const [recording,setRecording]=useState(false);const recorder=useAudioRecorder(RecordingPresets.HIGH_QUALITY);const chatRef=useRef<ComponentRef<typeof ScrollView>>(null);
 useEffect(()=>{requestAnimationFrame(()=>chatRef.current?.scrollToEnd({animated:!(Platform.OS==='web'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)}))},[messages,outgoing,thinking]);
 const chatHint={en:'Ask about jobs, visas, or moving abroad.',ru:'Спросите о работе, визе или переезде.',tj:'Дар бораи кор, раводид ё кӯчидан пурсед.'}[language];
 const offerHint={en:'Paste the offer or attach a screenshot. Include the country, pay and any fees.',ru:'Вставьте описание или приложите скриншот. Укажите страну, зарплату и сборы.',tj:'Матни пешниҳод ё акси эълонро фиристед. Кишвар, музд ва пардохтҳоро нависед.'}[language];
 const words = {
   en: {history:'Saved conversations',newChat:review?'New review':'New chat',saved:'Saved on this device',login:guest?'Enable online guest access':'Sign in to continue',loading:'Loading history…',stop:'Stop speaking',recording:'Recording… tap stop when finished',photo:'Photo attached',send:'Send message',attach:'Attach photo',record:'Record voice',removePhoto:'Remove attached photo',empty:'Your saved conversations will appear here.'},
   ru: {history:'Сохранённые беседы',newChat:review?'Новая проверка':'Новый чат',saved:'Сохранено на этом устройстве',login:guest?'Настроить онлайн-доступ гостя':'Войти для продолжения',loading:'Загрузка истории…',stop:'Остановить озвучивание',recording:'Идёт запись… нажмите стоп',photo:'Фото прикреплено',send:'Отправить',attach:'Добавить фото',record:'Записать голос',removePhoto:'Убрать фото',empty:'Здесь появятся сохранённые беседы.'},
   tj: {history:'Суҳбатҳои сабтшуда',newChat:review?'Санҷиши нав':'Суҳбати нав',saved:'Дар ин дастгоҳ сабт шуд',login:guest?'Фаъол кардани дастрасии меҳмон':'Ворид шудан',loading:'Таърих бор мешавад…',stop:'Қатъи овоз',recording:'Сабти овоз… барои анҷом истро пахш кунед',photo:'Акс илова шуд',send:'Фиристодан',attach:'Иловаи акс',record:'Сабти овоз',removePhoto:'Аксро хориҷ кунед',empty:'Суҳбатҳои сабтшуда дар ин ҷо пайдо мешаванд.'}
 }[language];
 const guestHistoryKey=`madadkor-guest-ai-history:${userId??'local'}:${review?'review':'assistant'}`;
 const [chats,setChats] = useState<{id:string;title:string}[]>([]);
 const [guestChats,setGuestChats]=useState<GuestChat[]>([]);
 const [chatId,setChatId] = useState<string|null>(null);
 const [historyRevision,reloadHistory]=useState(0);
 const [reveal,setReveal]=useState(-1);
 const [showHistory,setShowHistory] = useState(false);
 const [historyMounted,setHistoryMounted] = useState(false);
 const fullscreenHistoryWasOpen = useRef(false);
 const drawerOpen = showHistory;
 const openHistory=()=>{if(drawerOpen)return;drawerProgress.setValue(0);setHistoryMounted(true);setShowHistory(true)};
 useEffect(()=>{
  if(!historyMounted)return;
  const animation=Animated.timing(drawerProgress,{
   toValue:drawerOpen?1:0,
   duration:reducedMotion?0:260,
   easing:drawerOpen?Easing.out(Easing.cubic):Easing.in(Easing.cubic),
   useNativeDriver:Platform.OS!=='web'
  });
  animation.start(({finished})=>{if(finished&&!drawerOpen)setHistoryMounted(false)});
  return ()=>animation.stop();
 },[drawerOpen,drawerProgress,historyMounted,reducedMotion]);
 const [deleteCandidate,setDeleteCandidate]=useState<{id:string;title:string}|null>(null);
 const [deleting,setDeleting]=useState(false);
 const [historyError,setHistoryError]=useState('');
 const deleteCopy={
   en:['Delete conversation','Permanently delete this conversation?','Delete','Cancel','Could not delete this conversation. Try again.'],
   ru:['Удалить беседу','Удалить эту беседу навсегда?','Удалить','Отмена','Не удалось удалить беседу. Попробуйте снова.'],
   tj:['Нест кардани суҳбат','Ин суҳбатро пурра нест мекунед?','Нест кардан','Бекор кардан','Суҳбат нест нашуд. Аз нав кӯшиш кунед.']
 }[language];
 useEffect(()=>{
   if(!drawerOpen||Platform.OS!=='android')return;
   const subscription=BackHandler.addEventListener('hardwareBackPress',()=>{
     if(!deleting){
       if(deleteCandidate)setDeleteCandidate(null);
       else setShowHistory(false);
     }
     return true;
   });
   return ()=>subscription.remove();
 },[drawerOpen,deleteCandidate,deleting]);
 useEffect(()=>{
   if (Platform.OS !== 'web') return;
   if(drawerOpen){
     fullscreenHistoryWasOpen.current=true;
     const frame=requestAnimationFrame(()=>document.getElementById('ai-history-close')?.focus());
     return ()=>cancelAnimationFrame(frame);
   }
   if(historyMounted||!fullscreenHistoryWasOpen.current)return;
   fullscreenHistoryWasOpen.current=false;
   const frame=requestAnimationFrame(()=>document.getElementById('ai-history-open')?.focus());
   return ()=>cancelAnimationFrame(frame);
 },[drawerOpen,historyMounted]);
 const [loadingHistory,setLoadingHistory] = useState(Boolean(userId));
 const {preferences}=usePreferences();
 const [isReading,setIsReading]=useState(false);
 const voiceLanguage={ru:'ru-RU',tj:'tg-TJ',en:'en-US'}[language];
 const localOnly=language!=='en';
 const [availableVoice,setAvailableVoice]=useState<string|null>(null);
 const canRead=!localOnly||availableVoice===voiceLanguage;
 useEffect(()=>{
   if(!localOnly)return;
   let active=true;
   const check=()=>{void hasLocalReader(voiceLanguage).then(available=>{
     if(active)setAvailableVoice(available?voiceLanguage:null);
   }).catch(()=>{if(active)setAvailableVoice(null);});};
   check();
   const synth=Platform.OS==='web'?window.speechSynthesis:undefined;
   synth?.addEventListener('voiceschanged',check);
   return ()=>{active=false;synth?.removeEventListener('voiceschanged',check);};
 },[localOnly,voiceLanguage]);
 const speak=(text:string)=>{
   if(!canRead)return;
   prepareReading();
   setError('');
   void readText(text,voiceLanguage,preferences.rate,setError,setIsReading,localOnly);
 };
 const readLabel={en:'Read message aloud',ru:'Прочитать сообщение',tj:'Хондани паём'}[language];
 const starterQuestions={en:['What should I check before accepting a job?','How can I plan a move on a small budget?','Which documents should I prepare?'],ru:['Что проверить перед согласием на работу?','Как спланировать переезд с небольшим бюджетом?','Какие документы подготовить?'],tj:['Пеш аз қабули кор чиро бояд санҷам?','Бо буҷети кам сафарро чӣ гуна нақша гирам?','Кадом ҳуҷҷатҳоро омода кунам?']}[language];
 const [recordBusy,setRecordBusy] = useState(false);
 const [transcribing,setTranscribing] = useState(false);
 const voiceOperation = useRef<AbortController | null>(null);
 useEffect(()=>()=>voiceOperation.current?.abort(),[]);
 const voice = {
   en: {
     stop:'Stop recording', transcribing:'Transcribing…', ready:'Transcript added to your draft.',
     permission:'Allow microphone access to record.', recordingError:'Could not record audio. Try again.',
     empty:'No clear speech was detected. Try recording again.', tooLong:'Record a shorter clip or shorten your draft first.',
     failed:'Could not transcribe the recording. Try again.'
   },
   ru: {
     stop:'Остановить запись', transcribing:'Распознаём речь…', ready:'Расшифровка добавлена в черновик.',
     permission:'Разрешите доступ к микрофону для записи.', recordingError:'Не удалось записать звук. Попробуйте снова.',
     empty:'Не удалось разобрать слова. Попробуйте записать ещё раз.', tooLong:'Запишите более короткий фрагмент или сократите черновик.',
     failed:'Не удалось распознать запись. Попробуйте снова.'
   },
   tj: {
     stop:'Қатъи сабт', transcribing:'Шинохтани овоз…', ready:'Матни шинохташуда ба паём илова шуд.',
     permission:'Барои сабт ба микрофон иҷозат диҳед.', recordingError:'Овоз сабт нашуд. Аз нав кӯшиш кунед.',
     empty:'Калимаҳо равшан нашуданд. Аз нав сабт кунед.', tooLong:'Сабти кӯтоҳтар гиред ё матни паёмро кӯтоҳ кунед.',
     failed:'Овоз шинохта нашуд. Аз нав кӯшиш кунед.'
   },
 }[language];
 const [voiceNotice,setVoiceNotice] = useState<'ready'|null>(null);
 const draft = useRef('');
 function setQuestion(text:string) {
   draft.current = text;
   setQuestionState(text);
 }
 const pendingRequest = useRef<{signature:string;id:string}|null>(null);
 const sending = useRef(false);
 const newChat = useRef<string|null>(null);
 useEffect(()=>{
   if(guest){
     let active=true;
     void getDeviceValue(guestHistoryKey).then(raw=>{
       if(!active)return;
       let saved:unknown=[];
       if(raw){
         try{saved=JSON.parse(raw)}catch{throw new Error('The saved conversation history is damaged.')}
         if(!Array.isArray(saved)||!saved.every(isGuestChat))throw new Error('The saved conversation history has an invalid format.');
       }
       const ordered=saved as GuestChat[];
       const current=ordered[0];
       setGuestChats(ordered);
       setChats(ordered.map(({id,title})=>({id,title})));
       setChatId(current?.id??null);
       setMessages(current?.messages??[]);
       setLoadingHistory(false);
     }).catch(error=>{if(active){setError(error instanceof Error?error.message:'Could not load local conversation history.');setLoadingHistory(false)}});
     return ()=>{active=false;stopReading()};
   }
   if(!userId||!supabase)return;
   let active=true;
   supabase.from('madadkor_chats').select('id,title').eq('kind',review?'review':'assistant').order('created_at',{ascending:false}).limit(100).then(({data,error})=>{
     if(!active)return;
     if(error)setError(error.message);
     else {setChats(data??[]);setChatId(data?.[0]?.id??null);}
     if(error||!data?.length)setLoadingHistory(false);
   });
   return ()=>{active=false;stopReading()};
 },[userId,review,historyRevision,guest,guestHistoryKey]);
 useEffect(()=>{
   if(guest||!chatId||!supabase)return;
   let active=true;
   if(newChat.current===chatId)return;
   supabase.from('madadkor_turns').select('question,answer').eq('chat_id',chatId).order('created_at',{ascending:false}).limit(100).then(({data,error})=>{
     if(!active)return;
     if(error)setError(error.message);
     else setMessages((data??[]).reverse().flatMap(row=>[{role:'user',text:row.question},{role:'assistant',text:row.answer}] as Message[]));
     setLoadingHistory(false);
   });
   return ()=>{active=false};
 },[chatId,guest]);
 function chooseChat(id:string|null){
   if(busy||recording||voiceOperation.current||recordBusy)return;
   if(id&&id===chatId){setShowHistory(false);return;}
   newChat.current=null;
   const selected=guest&&id?guestChats.find(chat=>chat.id===id):undefined;
   setLoadingHistory(!guest&&Boolean(id));setChatId(id);setMessages(selected?.messages??[]);setQuestion('');setImage(null);setVoiceNotice(null);setError('');setShowHistory(false);pendingRequest.current=null;
   setReveal(-1);stopReading();
 }
 async function deleteChat(){
   if(!deleteCandidate||busy||recording||voiceOperation.current||recordBusy||deleting)return;
   const id=deleteCandidate.id;
   setDeleting(true);
   setHistoryError('');
   try {
     if(guest){
       const next=guestChats.filter(chat=>chat.id!==id);
       await setDeviceValue(guestHistoryKey,JSON.stringify(next));
       setGuestChats(next);
       setChats(next.map(({id,title})=>({id,title})));
       if(chatId===id){setChatId(null);setMessages([]);setQuestion('');}
       setDeleteCandidate(null);
       return;
     }
     if(!supabase||!userId)return;
     const {error}=await supabase.from('madadkor_chats').delete().eq('id',id).eq('owner',userId).eq('kind',review?'review':'assistant');
     if(error)throw error;
     setChats(current=>current.filter(chat=>chat.id!==id));
     if(chatId===id){
       chooseChat(null);
       openHistory();
     }
     setDeleteCandidate(null);
   } catch {
     setHistoryError(deleteCopy[4]);
   } finally {
     setDeleting(false);
   }
 }
 const pickImage=async()=>{if(preparing)return;setPreparing(true);try{setError('');const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:review?['images']:['images','videos'],quality:.8});if(result.canceled)return;const asset=result.assets[0];if(!asset){setError(language==='ru'?'Не удалось открыть выбранное фото. Попробуйте ещё раз.':'Could not read that photo. Please choose it again.');return}if(asset.type==='video'){
   const frame=await videoFrame(asset.uri);
   if(!frame.base64)throw new Error('Video frame unavailable.');
   setImage({base64:frame.base64,mime:'image/jpeg',uri:frame.uri,kind:'video'});
   return;
 }let width=asset.width,height=asset.height;if(!width||!height){const size=await new Promise<{width:number;height:number}>((resolve,reject)=>Image.getSize(asset.uri,(width,height)=>resolve({width,height}),reject));width=size.width;height=size.height}const scale=Math.min(1,1280/Math.max(width,height));let compressed=await ImageManipulator.manipulateAsync(asset.uri,[{resize:{width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))}}],{base64:true,compress:.62,format:ImageManipulator.SaveFormat.JPEG});for(const bound of [1024,768]){if((compressed.base64?.length??0)<=1_800_000)break;const factor=bound/Math.max(compressed.width,compressed.height);compressed=await ImageManipulator.manipulateAsync(compressed.uri,[{resize:{width:Math.max(1,Math.round(compressed.width*factor)),height:Math.max(1,Math.round(compressed.height*factor))}}],{base64:true,compress:.5,format:ImageManipulator.SaveFormat.JPEG})}if(!compressed.base64){setError(language==='ru'?'Не получилось подготовить фото. Попробуйте другое изображение.':'Could not prepare this photo. Try another image.');return}if(compressed.base64.length>1_800_000){setError(language==='ru'?'Фото слишком большое для отправки. Выберите изображение поменьше.':'This photo is too large to send. Choose a smaller image.');return}setImage({base64:compressed.base64,mime:'image/jpeg',uri:compressed.uri})}catch{setError(language==='ru'?'Не удалось обработать фото. Попробуйте сохранить его как JPG и выбрать снова.':'Could not prepare this attachment. Try a different photo or a short MP4.')}finally{setPreparing(false)}};
 const recordVoice = async () => {
   if (voiceOperation.current || sending.current || loadingHistory || !supabase || !userId) return;
   const operation = new AbortController();
   voiceOperation.current = operation;
   setRecordBusy(true);
   setVoiceNotice(null);
   setError('');
   let failure = voice.recordingError;
   try {
     if (!recording) {
       await stopReading();
       const permission = await requestRecordingPermissionsAsync();
       if (operation.signal.aborted) return;
       if (!permission.granted) {
         setError(voice.permission);
         return;
       }
       await setAudioModeAsync({ allowsRecording:true, playsInSilentMode:true });
       if (operation.signal.aborted) return;
       await recorder.prepareToRecordAsync();
       if (operation.signal.aborted) return;
       recorder.record();
       setRecording(true);
       return;
     }

     await recorder.stop();
     setRecording(false);
     const uri = recorder.uri;
     let mime = 'audio/mp4';
     let base64 = '';
     try {
       if (operation.signal.aborted) return;
       if (uri) {
         if (Platform.OS === 'web') {
           const response = await fetch(uri, {signal:operation.signal});
           if (!response.ok) throw new Error();
           const blob = await response.blob();
           mime = blob.type || 'audio/webm';
           base64 = await new Promise<string>((resolve,reject)=>{
             const reader = new FileReader();
             reader.onload = ()=>resolve(String(reader.result).split(',')[1] || '');
             reader.onerror = ()=>reject(reader.error);
             reader.readAsDataURL(blob);
           });
         } else {
           base64 = await new File(uri).base64();
         }
       }
     } finally {
       if (uri && Platform.OS === 'web') URL.revokeObjectURL(uri);
       if (!operation.signal.aborted) await setAudioModeAsync({allowsRecording:false,playsInSilentMode:true});
     }
     if (operation.signal.aborted) return;
     if (!base64 || base64.length > 8_000_000) {
       setError(base64 ? voice.tooLong : voice.empty);
       return;
     }

     failure = voice.failed;
     setTranscribing(true);
     const {data,error} = await supabase.functions.invoke<{transcript?:string}>('migration-assistant',{
       body:{action:'transcribe',language,audio_base64:base64,audio_mime:mime},
       signal:operation.signal,
       timeout:45_000,
     });
     if (operation.signal.aborted) return;
     if (error) {
       const status = (error as {context?:Response}).context?.status;
       setError(status===422 ? voice.empty : status===413 ? voice.tooLong : voice.failed);
       return;
     }
     const transcript = typeof data?.transcript === 'string' ? data.transcript.trim().replace(/\s+/g,' ') : '';
     if (!transcript) {
       setError(voice.empty);
       return;
     }
     const combined = [draft.current.trimEnd(),transcript].filter(Boolean).join(review ? '\n' : ' ');
     if (combined.length > 3000) {
       setError(voice.tooLong);
       return;
     }
     setQuestion(combined);
     setVoiceNotice('ready');
   } catch {
     if (!operation.signal.aborted) {
       setRecording(recorder.isRecording);
       setError(failure);
     }
   } finally {
     if (!operation.signal.aborted) {
       setRecordBusy(false);
       setTranscribing(false);
     }
     voiceOperation.current = null;
   }
 };
 const send=async()=>{
   const prompt=question.trim();
   if((!prompt&&!image)||sending.current||loadingHistory||recording||voiceOperation.current||recordBusy||preparing)return;
   if(!userId||!supabase){onLogin();return;}
   const outgoingText=[prompt,image?(image.kind==='video'?'[Video frame attached]':'[Photo attached]'):''].filter(Boolean).join(' ');
   sending.current=true;
   setBusy(true);
   setError('');
   setOutgoing(outgoingText);
   // Let the outgoing bubble paint before showing the thinking indicator.
   await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
   setThinking(true);
   try{
     let currentId=chatId;
     if(!currentId){
       const title=(prompt||(review?'Job offer review':'Photo conversation')).slice(0,120);
       if(guest){
         const guestChatId=randomUUID();
         currentId=guestChatId;
         newChat.current=guestChatId;
         setChatId(guestChatId);
       }else{
         const {data,error}=await supabase.from('madadkor_chats').insert({title,kind:review?'review':'assistant'}).select('id,title').single();
         if(error)throw error;
         currentId=data.id;newChat.current=currentId;
         setChatId(currentId);setChats(prev=>[data,...prev]);
       }
     }
     if(!currentId)throw new Error('Could not create a conversation.');
     const signature=[currentId,prompt,image?.base64??''].join('|');
     if(pendingRequest.current?.signature!==signature)pendingRequest.current={signature,id:randomUUID()};
     const {data,error}=await supabase.functions.invoke('migration-assistant',{body:{
       action:review?'review':'assistant',chat_id:guest?undefined:currentId,request_id:guest?undefined:pendingRequest.current.id,
       question:image?.kind==='video'?[prompt,'A still frame from the attached video is provided. Use only details visible in this frame.'].filter(Boolean).join('\n'):prompt,language,image_base64:image?.base64,image_mime:image?.mime
     }});
     if(error)throw new Error(await getFunctionErrorMessage(error));
     if(!data?.answer)throw new Error('No answer returned. Please try again.');
     setReveal(messages.length+1);
     const nextMessages=[...messages,{role:'user' as const,text:outgoingText},{role:'assistant' as const,text:String(data.answer)}];
     setMessages(nextMessages);
     setQuestion('');setImage(null);setVoiceNotice(null);pendingRequest.current=null;
     if(guest){
       const title=guestChats.find(chat=>chat.id===currentId)?.title||(prompt||(review?'Job offer review':'Photo conversation')).slice(0,120);
       const next=[{id:currentId,title,messages:nextMessages},...guestChats.filter(chat=>chat.id!==currentId)];
       await setDeviceValue(guestHistoryKey,JSON.stringify(next));
       setGuestChats(next);
       setChats(next.map(({id,title})=>({id,title})));
     }else if(data.save_error)setError(data.save_error);
   }catch(error){setError(error instanceof Error?error.message:String((error as {message?:string})?.message||'Please try again.'));}
   finally{sending.current=false;setThinking(false);setOutgoing(null);setBusy(false)}
 };
 const title = review ? 'KorSanj AI' : 'Madadkor AI';
 const promptLabel = review ? ({en:'Job offer details',ru:'Условия вакансии',tj:'Шартҳои пешниҳод'})[language] : value('assistantPlaceholder',language);
 const transcript=(
  <ScrollView nativeID="ai-transcript" ref={chatRef} style={{flex:1,minHeight:0}} contentContainerStyle={[styles.chatContent,{width:'100%',maxWidth:860,alignSelf:'center',paddingHorizontal:14}]} keyboardShouldPersistTaps="handled">
    {loadingHistory&&<Skeleton rows={2}/>}
    {messages.length===0&&!outgoing&&!loadingHistory&&<Text style={styles.profileHint}>{review?offerHint:chatHint}</Text>}
    {!review&&!loadingHistory&&!busy&&!messages.some(message=>message.role==='user')&&starterQuestions.map(prompt=>(
      <TouchableOpacity key={prompt} accessibilityRole="button" onPress={()=>setQuestion(prompt)} style={extra.pill}>
        <MaterialCommunityIcons name="message-text-outline" size={18} color={C.violet}/>
        <Text style={[extra.link,{flex:1}]}>{prompt}</Text>
      </TouchableOpacity>
    ))}{messages.map((m,i)=><MotionView nativeID={`message-${i}`} key={i} style={[styles.message,m.role==='user'?styles.messageUser:styles.messageAssistant]}>{m.role==='assistant'?<RevealReply text={m.text} animate={i===reveal}/>:<Text style={[styles.messageText,styles.messageTextUser]}>{m.text}</Text>}{m.role==='assistant'&&canRead&&<TouchableOpacity accessibilityRole="button" accessibilityLabel={readLabel} disabled={recording||recordBusy} onPress={()=>speak(m.text)} style={{width:44,height:44,alignItems:'center',justifyContent:'center',alignSelf:'flex-start'}}><MaterialCommunityIcons name="volume-high" size={17} color={C.violet}/></TouchableOpacity>}</MotionView>)}{outgoing&&<View nativeID="ai-outgoing" style={[styles.message,styles.messageUser]}><Text style={[styles.messageText,styles.messageTextUser]}>{outgoing}</Text></View>}{thinking&&<Thinking label={language==='ru'?'Думаю':language==='en'?'Thinking':'Фикр мекунам'}/>}</ScrollView>);
 const composer=(<View nativeID="ai-composer" style={{paddingHorizontal:12,paddingTop:8,paddingBottom:8,borderTopWidth:1,borderColor:C.line,backgroundColor:C.white}}><View style={{width:'100%',maxWidth:860,minWidth:0,alignSelf:'center'}}>
  {image&&<View style={styles.attachment}><Image source={{uri:image.uri}} style={styles.attachmentImage}/><Text style={styles.attachmentText}>{image.kind==='video'?({en:'Video frame',ru:'Кадр видео',tj:'Кадри видео'}[language]):words.photo}</Text><IconButton bare icon="close" label={words.removePhoto} onPress={()=>setImage(null)}/></View>}
  {(recording||transcribing||voiceNotice)&&<Text accessibilityLiveRegion="polite" role="status" style={styles.profileHint}>{recording?words.recording:transcribing?voice.transcribing:voice.ready}</Text>}
  {error!==''&&<Text style={styles.aiError}>{error}</Text>}
  <View style={[styles.questionBox,{width:'100%',minWidth:0}]}><IconButton bare icon="plus" label={review?words.attach:({en:'Add photo or video',ru:'Добавить фото или видео',tj:'Иловаи акс ё видео'}[language])} disabled={busy||preparing||recording} onPress={pickImage}/><TextInput variant="composer" accessibilityLabel={promptLabel} editable={!busy} value={question} onChangeText={text=>{setQuestion(text);setVoiceNotice(null)}} multiline={review} maxLength={3000} placeholder={review?offerHint:value('assistantPlaceholder',language)} placeholderTextColor="#929992" style={[styles.questionInput,review&&{maxHeight:104}]} onSubmitEditing={review?undefined:send} returnKeyType="send"/><TouchableOpacity accessibilityRole="button" accessibilityLabel={recording?voice.stop:words.record} disabled={busy||recordBusy||loadingHistory} onPress={recordVoice} style={[styles.mediaButton,recording&&{backgroundColor:C.apricotLight}]}><MaterialCommunityIcons name={recording?'stop':'microphone-outline'} size={18} color={recording?C.danger:C.violet}/></TouchableOpacity><TouchableOpacity accessibilityRole="button" accessibilityLabel={words.send} onPress={send} disabled={(!question.trim()&&!image)||busy||loadingHistory||recording||recordBusy||preparing} style={[styles.sendButton,(!question.trim()&&!image||busy)&&{opacity:.5}]}><MaterialCommunityIcons name="arrow-up" size={20} color={C.onAccent}/></TouchableOpacity></View>
  {preparing&&<ActivityIndicator accessibilityLabel="Preparing attachment" color={C.violet}/>}
 </View></View>);
 return (
   <View style={{flex:1,minHeight:0,minWidth:0,backgroundColor:C.white}}>
       <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined}
         style={{flex:1,minHeight:0}}
         accessibilityElementsHidden={historyMounted}
         importantForAccessibility={historyMounted?'no-hide-descendants':'auto'}
         {...(Platform.OS==='web' ? {inert:historyMounted} : {})}
       >
         <View style={{flexDirection:'row',alignItems:'center',gap:8,padding:12,borderBottomWidth:1,borderColor:C.line}}>
           <IconButton nativeID="ai-history-open" icon="menu" label={words.history} expanded={drawerOpen} disabled={!userId} onPress={openHistory}/>
           <Text numberOfLines={1} style={{flex:1,color:C.ink,fontSize:18,fontWeight:'700'}}>{title}</Text>
           {isReading&&<IconButton icon="stop-circle-outline" label={words.stop} onPress={()=>{void stopReading()}}/>}
           <IconButton icon="plus" label={words.newChat} disabled={!userId||busy||recording||recordBusy} onPress={()=>chooseChat(null)}/>
         </View>
         {demo ? <>{transcript}<View style={{padding:14,borderTopWidth:1,borderColor:C.line}}><Text style={styles.profileHint}>{({en:'Sample conversation only. No live AI request or data saving occurs in demo mode.',ru:'Пример беседы. В демо-режиме запросы к ИИ не отправляются, данные не сохраняются.',tj:'Намунаи суҳбат. Дар демо дархост ба ИИ фиристода намешавад ва маълумот сабт намегардад.'})[language]}</Text></View></> :
          userId ? <>{transcript}{composer}</> :
           <View style={{flex:1,justifyContent:'center',padding:20,maxWidth:600,width:'100%',alignSelf:'center'}}>
             <Text style={styles.profileHint}>{review?offerHint:value('assistantSub',language)}</Text>
             <TouchableOpacity accessibilityRole="button" onPress={onLogin} style={styles.recommendButton}>
               <Text style={styles.recommendText}>{words.login}</Text>
             </TouchableOpacity>
           </View>
          }
       </KeyboardAvoidingView>
       {historyMounted && (
         <View style={StyleSheet.absoluteFill}>
           <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill,{backgroundColor:'#00000066',opacity:drawerProgress}]}/>
           <Animated.View pointerEvents={drawerOpen?'auto':'none'} accessibilityElementsHidden={!drawerOpen} importantForAccessibility={drawerOpen?'auto':'no-hide-descendants'} accessibilityViewIsModal style={[{flex:1,width:'90%',maxWidth:320,paddingHorizontal:16,backgroundColor:C.paper,borderRightWidth:1,borderColor:C.line,elevation:12,opacity:drawerProgress,transform:[{translateX:drawerTranslate}]}]}>
             <View style={{flexDirection:'row',alignItems:'center',gap:8,paddingVertical:12}}>
               <Text accessibilityRole="header" style={{flex:1,color:C.ink,fontWeight:'700'}}>{words.history}</Text>
               <IconButton icon="reload" label="Refresh history" disabled={busy||deleting||!!deleteCandidate} onPress={()=>reloadHistory(v=>v+1)}/>
               <IconButton nativeID="ai-history-close" icon="close" label="Close history" disabled={deleting} onPress={()=>{setDeleteCandidate(null);setShowHistory(false)}}/>
             </View>
             <ScrollView style={{flex:1}}>
               {!chats.length && <Text style={styles.profileHint}>{words.empty}</Text>}
               {deleteCandidate&&<View style={{gap:8,padding:12}}>
                 <Text style={{color:C.ink}}>{deleteCopy[1]}</Text>
                 <Text numberOfLines={2} style={{color:C.muted}}>{deleteCandidate.title}</Text>
                 <View style={extra.toolbar}>
                   <IconButton icon="close" label={deleteCopy[3]} disabled={deleting} onPress={()=>setDeleteCandidate(null)}/>
                   <TouchableOpacity accessibilityRole="button" disabled={deleting} onPress={deleteChat} style={extra.pill}>
                     <Text style={{color:C.danger}}>{deleteCopy[2]}</Text>
                   </TouchableOpacity>
                 </View>
               </View>}
               {!!historyError&&<Text accessibilityRole="alert" style={styles.aiError}>{historyError}</Text>}
               {chats.map(chat=>(
                 <View key={chat.id} style={{flexDirection:'row',alignItems:'center',gap:4}}>
                   <TouchableOpacity accessibilityRole="button" accessibilityState={{selected:chat.id===chatId}} disabled={busy||recording||recordBusy||deleting||!!deleteCandidate} onPress={()=>chooseChat(chat.id)} style={[extra.historyItem,{flex:1,minWidth:0},chat.id===chatId&&{backgroundColor:C.violetLight}]}>
                     <Text numberOfLines={2} style={extra.link}>{chat.title}</Text>
                   </TouchableOpacity>
                   <IconButton bare icon="trash-can-outline" label={deleteCopy[0]+' · '+chat.title} disabled={busy||recording||recordBusy||deleting||!!deleteCandidate} onPress={()=>{setHistoryError('');setDeleteCandidate(chat)}}/>
                 </View>
               ))}
             </ScrollView>
           </Animated.View>
         </View>
       )}
   </View>
 );
}

function AssistantFormattedText({text}:{text:string}){
 const C = useColors();
 const extra = make_extra(C);
 const styles = useScreenStyles();

 const renderInline=(line:string)=>(line.replace(/\*\*(.*?)\*\*/g,'\u0000$1\u0000').split('\u0000').map((part,index)=>index%2===1?<Text key={index} style={styles.messageBold}>{part}</Text>:part.split(/(\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g).map((segment,key)=>{
 const link=segment.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
 return link?<Text key={key} accessibilityRole="link" style={extra.link} onPress={()=>Linking.openURL(link[2])}>{link[1]} ↗</Text>:segment;
 })));
 return <View style={styles.formattedMessage}>{text.split(/\r?\n/).map((raw,index)=>{const line=raw.trim();if(!line)return <View key={index} style={styles.markdownGap}/>;const heading=line.match(/^#{1,4}\s*(.+)$/);const bullet=line.match(/^(?:[-*•])\s+(.+)$/);const numbered=line.match(/^\d+[.)]\s+(.+)$/);const content=(heading?.[1]??bullet?.[1]??numbered?.[1]??line).replace(/^\s*\*\s*/, '');return <Text key={index} style={[styles.messageText,heading&&styles.markdownHeading,(bullet||numbered)&&styles.markdownListItem]}>{(bullet||numbered)?<Text style={styles.markdownBullet}>{numbered?`${line.match(/^\d+/)?.[0]}.`:'•'} </Text>:null}{renderInline(content)}</Text>})}</View>;
}


const make_extra = (C: ReturnType<typeof useColors>) => StyleSheet.create({
 history:{marginBottom:14,borderBottomWidth:1,borderColor:C.line,paddingBottom:10},
 toolbar:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',justifyContent:'space-between',gap:10,marginVertical:8},
 pill:{flexDirection:'row',alignItems:'center',gap:6,paddingVertical:9,paddingHorizontal:12,borderRadius:12,backgroundColor:C.paper},
 link:{fontFamily:'PlusJakartaSans_600SemiBold',fontSize:13,color:C.violet},
 historyItem:{padding:12,borderRadius:10,marginTop:4}
});

function RevealReply({text,animate}:{text:string;animate:boolean}){const reduced=useReducedMotion();const [count,setCount]=useState(0);useEffect(()=>{if(!animate||reduced)return;const start=Date.now();const timer=setInterval(()=>{const progress=Math.min(1,(Date.now()-start)/1000);setCount(Math.ceil(text.length*progress));if(progress===1)clearInterval(timer)},25);return()=>clearInterval(timer)},[text,animate,reduced]);return <AssistantFormattedText text={!animate||reduced?text:text.slice(0,count)}/>;}
