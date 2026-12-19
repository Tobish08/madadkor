import { SafeAreaView } from 'react-native-safe-area-context';
import {IconButton,Skeleton,Thinking} from '../../../shared/ui/Feedback';
import MediaPreview from '../../../shared/ui/MediaPreview';
import {chooseMedia,uploadMedia,removeMedia,type Attachment} from '../../../shared/api/media';
import {prepareBrowserVoice} from '../../../shared/api/voiceRecording';
import {useAudioRecorder,RecordingPresets,requestRecordingPermissionsAsync,setAudioModeAsync} from 'expo-audio';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, AppState, BackHandler, Image, Modal, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import { File } from 'expo-file-system';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { database, memberById, withAvatars, type Member, type DirectMessage } from '../../../entities/member';
import { useColors } from '../../../shared/lib/theme';
import type { Lang } from '../../../shared/lib/data';
import Input from '../../../shared/ui/Input';
import { MotionPress as Button } from '../../../shared/ui/NativeMotion';

type Mode='people'|'inbox'|'edit'|'profile'|'chat';
export default function People({userId,displayName,language,onLogin,initialEdit=false,renderPosts,initialPeer,onProfile}:{userId?:string;displayName?:string;language:Lang;onLogin:()=>void;initialEdit?:boolean;initialPeer?:string;onProfile?:()=>void;renderPosts?:(id:string)=>React.ReactNode}){
 const C=useColors(),s=styles(C);
 const words={en:['People','Messages','My profile','Search name or @username','Save profile','Message','Back','Send','No results yet','Create your public profile to start chatting.','Sign in','Block','Unblock','Report','Reported','Saved','Photo','Remove photo','Public name','Username','About me','Country','Skills and work','These details and your photo are visible to signed-in members. Keep private contact and identity details out of your profile.','No messages yet. Say hello!','Load older messages','Messages are blocked for this person.','Profile not found','Cancel','Refresh','Show more','Refresh and load more'],ru:['Люди','Сообщения','Мой профиль','Поиск по имени или @нику','Сохранить профиль','Написать','Назад','Отправить','Пока нет результатов','Создайте публичный профиль, чтобы общаться.','Войти','Заблокировать','Разблокировать','Пожаловаться','Жалоба отправлена','Сохранено','Фото','Удалить фото','Имя','Имя пользователя','О себе','Страна','Навыки и работа','Эти данные и фото видны участникам. Не указывайте личные контакты и данные документов.','Пока нет сообщений. Поздоровайтесь!','Загрузить предыдущие','Переписка с этим человеком заблокирована.','Профиль не найден','Отмена','Обновить','Показать ещё','Обновить и загрузить ещё'],tj:['Одамон','Паёмҳо','Профили ман','Ҷустуҷӯ бо ном ё @ном','Сабти профил','Навиштан','Бозгашт','Фиристодан','Ҳоло натиҷа нест','Барои суҳбат профили оммавӣ созед.','Ворид шудан','Бастан','Кушодан','Шикоят','Шикоят фиристода шуд','Сабт шуд','Акс','Ҳазфи акс','Ном','Номи корбар','Дар бораи ман','Кишвар','Малака ва кор','Маълумот ва акс ба аъзоён намоён аст. Маълумоти шахсӣ ва ҳуҷҷатҳоро нанависед.','Ҳоло паём нест. Салом гӯед!','Паёмҳои пешина','Суҳбат бо ин шахс баста шудааст.','Профил ёфт нашуд','Бекор кардан','Навсозӣ','Бештар нишон додан','Навсозӣ ва бор кардани бештар']}[language];
 const choosePhotoLabel={en:'Choose profile photo',ru:'Выбрать фото профиля',tj:'Интихоби акси профил'}[language];
 const [attachment,setAttachment]=useState<Attachment|null>(null);
 const [typing,setTyping]=useState(false),[recording,setRecording]=useState(false),[recordBusy,setRecordBusy]=useState(false);
 const recorder=useAudioRecorder(RecordingPresets.HIGH_QUALITY);
 const recordingLock=useRef(false);
 useEffect(()=>{
  const uri=attachment?.uri;
  return ()=>{if(Platform.OS==='web'&&uri?.startsWith('blob:'))URL.revokeObjectURL(uri)};
 },[attachment?.uri]);
 const lastTyping=useRef(0);
 const [mode,setMode]=useState<Mode>(initialEdit?'edit':'inbox');const [me,setMe]=useState<Member|null>(null);
 const [form,setForm]=useState({display_name:displayName||'',handle:'',bio:'',country:'',skills:'',avatar_path:null as string|null});
 const [preview,setPreview]=useState<string>();const [photo,setPhoto]=useState<string|null>(null);
 const [removal,setRemoval]=useState<{kind:'message';id:string;preview:string}|{kind:'chat'}|null>(null);
 const [removalError,setRemovalError]=useState('');
 const removalLock=useRef(false);
 const removeCopy={
  en:{message:'Delete message',chat:'Clear chat',messagePrompt:'Delete this message for both people?',chatPrompt:'Clear this chat from your inbox? The other person will keep their messages.',failed:'Could not delete. Try again.'},
  ru:{message:'Удалить сообщение',chat:'Очистить чат',messagePrompt:'Удалить это сообщение у обоих участников?',chatPrompt:'Очистить чат в вашем списке? У собеседника сообщения сохранятся.',failed:'Не удалось удалить. Попробуйте снова.'},
  tj:{message:'Нест кардани паём',chat:'Пок кардани суҳбат',messagePrompt:'Паёмро барои ҳар ду иштирокчӣ нест мекунед?',chatPrompt:'Суҳбатро аз рӯйхати худ пок мекунед? Паёмҳо барои шахси дигар мемонанд.',failed:'Нест нашуд. Аз нав кӯшиш кунед.'},
 }[language];
 const [members,setMembers]=useState<Member[]>([]);const [peer,setPeer]=useState<Member|null>(null);
 const [messages,setMessages]=useState<DirectMessage[]>([]);const [inbox,setInbox]=useState<{person:Member;last:DirectMessage}[]>([]);
 const [query,setQuery]=useState('');const [draft,setDraft]=useState('');const [error,setError]=useState('');const [notice,setNotice]=useState('');
 const [busy,setBusy]=useState(false);const [loading,setLoading]=useState(false);const [ready,setReady]=useState(false);const [revision,refresh]=useState(0);const [limit,setLimit]=useState(100);
 const [blocked,setBlocked]=useState(false);const [ownBlock,setOwnBlock]=useState(false);const [confirmBlock,setConfirmBlock]=useState(false);
 const followLatest=useRef(true);const request=useRef(0);const scroll=useRef<ComponentRef<typeof ScrollView>>(null);const sendLock=useRef(false);
 useEffect(()=>{if(!userId)return;let active=true;memberById(userId).then(p=>{if(active){setMe(p);if(p){setForm(p);setPreview(p.avatar_url)}setReady(true)}}).catch(e=>{if(active){setError(e.message);setReady(true)}});return()=>{active=false}},[userId,revision]);
 useEffect(()=>{if(Platform.OS!=='android'||initialEdit)return;const sub=BackHandler.addEventListener('hardwareBackPress',()=>{if(recording||recordBusy)return true;if(mode==='people'||mode==='inbox')return false;setMode('people');return true});return()=>sub.remove()},[mode,recording,recordBusy,initialEdit]);
 useEffect(()=>{
  if(!userId||mode==='edit'||mode==='profile')return;
  let active=true;let timer:ReturnType<typeof setTimeout>;const generation=++request.current;
  async function load(){try{
   const db=database();
   if(mode==='people'){
    const text=query.trim().replace(/^@/,'').replace(/[%\\]/g,'').slice(0,60);
    let q=db.from('madadkor_members').select('*').order('display_name').limit(limit);
    if(text){const safe=text.replace(/[,()."]/g,'');q=q.or(`display_name.ilike.%${safe}%,handle.ilike.%${safe}%`)}
    const {data,error}=await q;if(error)throw error;const rows=await withAvatars(data||[]);if(active&&generation===request.current)setMembers(rows);
   }else if(mode==='inbox'){
    const {data,error}=await db.from('madadkor_direct_messages').select('*').order('created_at',{ascending:false}).limit(limit*5);if(error)throw error;
    const latest=new Map<string,DirectMessage>();for(const m of data||[]){const id=m.sender===userId?m.recipient:m.sender;if(!latest.has(id))latest.set(id,m)}
    const ids=[...latest.keys()];let people:Member[]=[];if(ids.length){const r=await db.from('madadkor_members').select('*').in('id',ids);if(r.error)throw r.error;people=await withAvatars(r.data||[])}
    if(active)setInbox(people.map(person=>({person,last:latest.get(person.id)!})).sort((a,b)=>b.last.created_at.localeCompare(a.last.created_at)));
   }else if(peer){
    const [r,b,tp]=await Promise.all([db.from('madadkor_direct_messages').select('*').or(`and(sender.eq.${userId},recipient.eq.${peer.id}),and(sender.eq.${peer.id},recipient.eq.${userId})`).order('created_at',{ascending:false}).limit(limit),db.from('madadkor_blocks').select('*').or(`and(blocker.eq.${userId},blocked.eq.${peer.id}),and(blocker.eq.${peer.id},blocked.eq.${userId})`),db.from('madadkor_typing').select('updated_at').eq('sender',peer.id).eq('recipient',userId!).maybeSingle()]);
    if(active)setTyping(Boolean(tp.data&&Date.now()-new Date(tp.data.updated_at).getTime()<6000));
    if(AppState.currentState==='active'&&followLatest.current){const ids=(r.data||[]).filter(m=>m.recipient===userId&&!m.read_at).map(m=>m.id);if(ids.length)await db.from('madadkor_direct_messages').update({read_at:new Date().toISOString()}).in('id',ids);}
    if(r.error||b.error)throw r.error||b.error;if(active){setMessages((r.data||[]).reverse());setBlocked(Boolean(b.data?.length));setOwnBlock(Boolean(b.data?.some(x=>x.blocker===userId)))}
   }
   if(active){setError('');setLoading(false)}
  }catch(e){if(active){setError((e as Error).message);setLoading(false)}}
  if(active&&mode!=='people')timer=setTimeout(load,3000);
  }
  timer=setTimeout(()=>{setLoading(true);void load()},mode==='people'?300:0);
  return()=>{active=false;clearTimeout(timer)};
 },[userId,mode,query,peer,revision,limit]);
 useEffect(()=>()=>{if(userId&&peer)void database().from('madadkor_typing').delete().eq('sender',userId).eq('recipient',peer.id).then(()=>{})},[userId,peer,mode]);
 function changeDraft(text:string){setDraft(text);if(!peer||!userId||!me||blocked)return;if(!text.trim()){void database().from('madadkor_typing').delete().eq('sender',userId).eq('recipient',peer.id).then(()=>{});return}if(Date.now()-lastTyping.current>2000){lastTyping.current=Date.now();void database().from('madadkor_typing').upsert({sender:userId,recipient:peer.id}).then(()=>{})}}
 async function attach(){try{const media=await chooseMedia();if(media)setAttachment(media)}catch(e){setError((e as Error).message)}}
 async function record(){
  if(recordingLock.current||sendLock.current)return;
  recordingLock.current=true;
  setRecordBusy(true);
  setError('');
  try{
   if(recording){
    await recorder.stop();
    setRecording(false);
    await setAudioModeAsync({allowsRecording:false,playsInSilentMode:true,shouldRouteThroughEarpiece:false});
    const uri=recorder.uri;
    if(!uri)throw Error('Recording could not be saved.');
    if(Platform.OS==='web'){
     try{
      const voice=await prepareBrowserVoice(uri);
      setAttachment({uri:URL.createObjectURL(voice),type:'audio',mime:voice.type});
     }finally{
      URL.revokeObjectURL(uri);
     }
    }else{
     setAttachment({uri,type:'audio',mime:'audio/mp4'});
    }
   }else{
    const permission=await requestRecordingPermissionsAsync();
    if(!permission.granted)throw Error('Allow microphone access in device settings.');
    await setAudioModeAsync({allowsRecording:true,playsInSilentMode:true});
    await recorder.prepareToRecordAsync();
    recorder.record();
    setRecording(true);
   }
  }catch(error){
   setRecording(false);
   await setAudioModeAsync({allowsRecording:false,playsInSilentMode:true,shouldRouteThroughEarpiece:false}).catch(()=>{});
   setError(error instanceof Error?error.message:'Could not record this message. Try again.');
  }finally{
   recordingLock.current=false;
   setRecordBusy(false);
  }
 }
 useEffect(()=>{if(!initialPeer)return;let active=true;memberById(initialPeer).then(p=>{if(active&&p){setPeer(p);setMode('chat')}}).catch(e=>setError(e.message));return()=>{active=false}},[initialPeer]);
 function go(next:Mode){if(recording||recordBusy||sendLock.current)return;setRemoval(null);setRemovalError('');if(next==='edit'&&!initialEdit){onProfile?.();return;}setAttachment(null);setTyping(false);setMode(next);setError('');setNotice('');setLimit(100);setConfirmBlock(false)}
 function open(person:Member,chat=true){followLatest.current=true;setPeer(person);setMessages([]);setDraft('');setBlocked(false);setOwnBlock(false);go(chat?'chat':'profile')}
 async function pick(){try{setError('');const r=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsEditing:true,aspect:[1,1],quality:.8});if(r.canceled)return;
  const img=await ImageManipulator.manipulateAsync(r.assets[0].uri,[{resize:{width:512}}],{compress:.8,format:ImageManipulator.SaveFormat.JPEG});setPhoto(img.uri);setPreview(img.uri);
 }catch(e){setError((e as Error).message)}}
 async function save(){if(busy||!userId)return;const handle=form.handle.trim().toLowerCase();if(form.display_name.trim().length<2||!/^[a-z0-9_]{3,24}$/.test(handle)){setError('Name: 2–60 characters. Username: 3–24 lowercase letters, numbers or underscores.');return}setBusy(true);setError('');
  try{const db=database();let path=form.avatar_path;
   if(photo){path=`${userId}/${Date.now()}.jpg`;const bytes=Platform.OS==='web'?await (await fetch(photo)).arrayBuffer():await new File(photo).arrayBuffer();if(bytes.byteLength>2097152)throw Error('Photo must be smaller than 2 MB.');const upload=await db.storage.from('madadkor-avatars').upload(path,bytes,{contentType:'image/jpeg'});if(upload.error)throw upload.error;}
   const payload={id:userId,display_name:form.display_name.trim(),handle,bio:form.bio.trim(),country:form.country.trim(),skills:form.skills.trim(),avatar_path:path};
   const result=await db.from('madadkor_members').upsert(payload).select().single();if(result.error)throw result.error;
   const saved=(await withAvatars([result.data]))[0];const old=me?.avatar_path;setMe(saved);setForm(saved);setPreview(saved.avatar_url);setPhoto(null);setNotice(words[15]);
   if(old&&old!==path)await db.storage.from('madadkor-avatars').remove([old]);
  }catch(e){setError((e as {code?:string}).code==='23505'?'This username is already taken.':(e as Error).message)}finally{setBusy(false)}
 }
 function requestRemoval(candidate:NonNullable<typeof removal>){
  if(busy||recording||recordBusy||removalLock.current)return;
  setRemovalError('');
  setRemoval(candidate);
 }
 function closeConversation(){
  if(removalLock.current)return;
  if(removal){setRemoval(null);setRemovalError('');return;}
  go('inbox');
 }
 async function confirmRemoval(){
  if(!removal||!peer||!userId||busy||recording||recordBusy||removalLock.current)return;
  removalLock.current=true;
  setBusy(true);
  setRemovalError('');
  try{
   const db=database();
   const result=removal.kind==='chat'
    ? await db.rpc('madadkor_clear_direct_chat',{other_member:peer.id})
    : await db.from('madadkor_direct_messages').delete().eq('id',removal.id).eq('sender',userId);
   if(result.error)throw result.error;
   if(removal.kind==='chat'){
    setMessages([]);
    setInbox(current=>current.filter(item=>item.person.id!==peer.id));
    setDraft('');
    go('inbox');
   }else{
    setMessages(current=>current.filter(message=>message.id!==removal.id));
    refresh(count=>count+1);
   }
   setRemoval(null);
  }catch{
   setRemovalError(removeCopy.failed);
  }finally{
   removalLock.current=false;
   setBusy(false);
  }
 }
 async function send(){
   const body=draft.trim();
   if(sendLock.current||!peer||!userId||(!body&&!attachment)||!me||blocked||recording||recordBusy)return;
   sendLock.current=true;
   setBusy(true);
   setError('');
   let uploaded:string|undefined;
   try {
     if(attachment)uploaded=await uploadMedia(userId,peer.id,attachment);
     const {data,error}=await database().from('madadkor_direct_messages')
       .insert({recipient:peer.id,body,media_path:uploaded??null,media_type:attachment?.type??null})
       .select('*').single();
     if(error)throw error;
     uploaded=undefined;
     setDraft('');
     setAttachment(null);
     followLatest.current=true;
     setMessages(current=>current.some(message=>message.id===data.id)?current:[...current,data]);
     refresh(count=>count+1);
   } catch(error){
     if(uploaded)await removeMedia(uploaded).catch(()=>{});
     setError((error as Error).message);
   } finally {
     sendLock.current=false;
     setBusy(false);
   }
   void database().from('madadkor_typing').delete().eq('sender',userId).eq('recipient',peer.id).then(()=>{});
 }
 async function block(){if(!peer||busy)return;if(!ownBlock&&!confirmBlock){setConfirmBlock(true);return}setBusy(true);try{const db=database();const r=ownBlock?await db.from('madadkor_blocks').delete().eq('blocker',userId!).eq('blocked',peer.id):await db.from('madadkor_blocks').insert({blocked:peer.id});if(r.error)throw r.error;setConfirmBlock(false);refresh(x=>x+1)}catch(e){setError((e as Error).message)}finally{setBusy(false)}}
 async function report(id:string){try{const {error}=await database().from('madadkor_message_reports').upsert({message_id:id},{onConflict:'reporter,message_id',ignoreDuplicates:true});if(error)throw error;setNotice(words[14])}catch(e){setError((e as Error).message)}}
 function avatar(p:Member|null,size=48){return p?.avatar_url?<Image accessibilityLabel={p.display_name} source={{uri:p.avatar_url}} style={{width:size,height:size,borderRadius:size/3}}/>:<View style={[s.avatar,{width:size,height:size}]}><Text style={s.title}>{(p?.display_name||displayName||'M').slice(0,1).toUpperCase()}</Text></View>}
 function personRow(p:Member,last?:DirectMessage){return <Button key={p.id} onPress={()=>open(p,p.id!==userId)} style={s.person}>{avatar(p)}<View style={{flex:1,gap:3}}><Text style={s.name}>{p.display_name}</Text><Text style={s.muted}>@{p.handle} {p.country?'· '+p.country:''}</Text>{last&&<Text numberOfLines={1} style={s.body}>{last.body||(last.media_type==='image'?'📷':last.media_type==='video'?'🎬':'🎙')}</Text>}{last&&last.recipient===userId&&!last.read_at&&<View accessibilityLabel="Unread message" style={{width:8,height:8,borderRadius:4,backgroundColor:C.violet}}/>}</View><MaterialCommunityIcons name="chevron-right" size={22} color={C.muted}/></Button>}
 if(!userId)return <View style={s.card}><Text style={s.title}>{words[0]}</Text><Text style={s.body}>{words[9]}</Text><Button style={s.primary} onPress={onLogin}><Text style={s.onAccent}>{words[10]}</Text></Button></View>;
 return <View style={s.card}>
  {!initialEdit&&<View style={s.row}>{(['people','inbox'] as Mode[]).map((m,i)=><Button key={m} accessibilityRole="tab" accessibilityLabel={words[i]} accessibilityState={{selected:mode===m}} style={[s.pill,{width:48,height:44,justifyContent:'center'},mode===m&&{backgroundColor:C.violetLight,borderColor:C.violet}]} onPress={()=>go(m)}><MaterialCommunityIcons name={(['account-search-outline','chat-outline'] as const)[i]} size={21} color={mode===m?C.violet:C.muted}/></Button>)}<IconButton icon="reload" label={words[29]} onPress={()=>refresh(x=>x+1)}/></View>}
  {mode!=='chat'&&!!error&&<Text accessibilityRole="alert" style={{color:C.danger}}>{error}</Text>}{mode!=='chat'&&!!notice&&<Text accessibilityRole="status" style={{color:C.green}}>{notice}</Text>}
  {!ready?<Skeleton/>:<>
  {mode==='people'&&<><Text style={s.title}>{words[0]}</Text><Input accessibilityLabel={words[3]} placeholder={words[3]} value={query} onChangeText={text=>{setQuery(text);setLimit(100)}}/>{!me&&<Button style={s.person} onPress={()=>go('edit')}><Text style={s.body}>{words[9]} →</Text></Button>}{loading?<Skeleton/>:members.length?members.map(p=>personRow(p)):<Text style={s.muted}>{words[8]}</Text>}{members.length>=limit&&<IconButton icon="chevron-down" label={words[30]} onPress={()=>setLimit(x=>x+100)}/>}</>}
  {mode==='inbox'&&<><Text style={s.title}>{words[1]}</Text>{loading?<Skeleton/>:inbox.length?inbox.map(({person,last})=>personRow(person,last)):<Text style={s.muted}>{words[24]}</Text>}<IconButton icon="reload" label={words[31]} onPress={()=>{setLimit(x=>x+100);refresh(x=>x+1)}}/></>}
  {mode==='edit'&&<><Text style={s.title}>{words[2]}</Text><Text style={s.muted}>{words[23]}</Text><View style={s.row}>{preview?<Image source={{uri:preview}} style={{width:88,height:88,borderRadius:28}}/>:avatar(me,88)}<IconButton icon="image-plus" label={choosePhotoLabel} disabled={busy} onPress={pick}/>{preview&&<IconButton icon="trash-can-outline" label={words[17]} disabled={busy} onPress={()=>{setPreview(undefined);setPhoto(null);setForm({...form,avatar_path:null})}}/>}</View>
   {(['display_name','handle','bio','country','skills'] as const).map((key,i)=><View key={key} style={{gap:7}}><Text style={s.name}>{words[18+i]}</Text><Input accessibilityLabel={words[18+i]} placeholder={({display_name:'Alex',handle:'alex_2026',bio:language==='ru'?'Расскажите о себе':language==='tj'?'Дар бораи худ нависед':'Tell others about yourself',country:language==='ru'?'Страна':language==='tj'?'Кишвар':'Country',skills:language==='ru'?'Навыки и опыт':language==='tj'?'Малака ва таҷриба':'Skills and experience'})[key]} value={form[key]} onChangeText={v=>setForm({...form,[key]:v})} multiline={key==='bio'} autoCapitalize={key==='handle'?'none':'sentences'} maxLength={key==='bio'?500:key==='handle'?24:key==='display_name'?60:key==='country'?80:200}/></View>)}
   <Button disabled={busy} style={s.primary} onPress={save}>{busy?<ActivityIndicator color={C.onAccent}/>:<Text style={s.onAccent}>{words[4]}</Text>}</Button>{renderPosts?.(userId)}</>}
  {mode==='profile'&&peer&&<><IconButton icon="arrow-left" label={words[6]} onPress={()=>go('people')}/>{avatar(peer,88)}<Text style={s.title}>{peer.display_name}</Text><Text style={s.muted}>@{peer.handle}</Text>{!!peer.country&&<Text style={s.body}>◎ {peer.country}</Text>}{!!peer.bio&&<Text style={s.body}>{peer.bio}</Text>}{!!peer.skills&&<Text style={s.body}>{words[22]}: {peer.skills}</Text>}{peer.id===userId?<Button onPress={()=>go('edit')} style={s.primary}><Text style={s.onAccent}>{words[2]}</Text></Button>:<Button style={s.primary} onPress={()=>me?open(peer,true):go('edit')}><Text style={s.onAccent}>{me?words[5]:words[9]}</Text></Button>}{renderPosts?.(peer.id)}</>}
  {mode==='chat'&&peer&&<Modal visible animationType="slide" onRequestClose={closeConversation}>
   <SafeAreaView style={{flex:1,backgroundColor:C.white}}>
   <View style={{flex:1,minHeight:0,width:'100%',maxWidth:900,alignSelf:'center',paddingHorizontal:12}}>
   <View style={[s.row,{flexWrap:'nowrap',paddingVertical:8}]}><IconButton bare icon="arrow-left" label={words[6]} disabled={busy||recording||recordBusy} onPress={closeConversation}/>{avatar(peer)}<Button style={{flex:1}} disabled={busy||recording||recordBusy} onPress={()=>go('profile')}><Text numberOfLines={1} style={s.name}>{peer.display_name}</Text><Text numberOfLines={1} style={s.muted}>@{peer.handle}</Text></Button><Button disabled={busy} style={s.pill} onPress={block}><Text style={{color:C.danger}}>{ownBlock?words[12]:confirmBlock?'✓ '+words[11]:words[11]}</Text></Button><IconButton bare icon="delete-sweep-outline" label={removeCopy.chat} disabled={busy||!!removal} onPress={()=>requestRemoval({kind:'chat'})}/></View>{confirmBlock&&<IconButton bare icon="close" label={words[28]} onPress={()=>setConfirmBlock(false)}/>}
   <ScrollView ref={scroll} onScroll={event=>{const {layoutMeasurement,contentOffset,contentSize}=event.nativeEvent;followLatest.current=layoutMeasurement.height+contentOffset.y>=contentSize.height-70}} scrollEventThrottle={100} onContentSizeChange={()=>{if(followLatest.current)scroll.current?.scrollToEnd({animated:false})}} nativeID="direct-transcript" style={{flex:1,minHeight:0}} contentContainerStyle={{gap:10,paddingVertical:12}} keyboardShouldPersistTaps="handled">{messages.length>=limit&&<IconButton bare icon="chevron-up" label={words[25]} onPress={()=>{followLatest.current=false;setLimit(x=>x+100)}}/>}{!messages.length&&<Text style={s.muted}>{loading?'…':words[24]}</Text>}{messages.map(message=>{
     const own=message.sender===userId;
     const selected=removal?.kind==='message'&&removal.id===message.id;
     const preview=message.body.trim()||({image:'Photo',video:'Video',audio:'Voice message'}[message.media_type??'']??'Attachment');
     const chooseMessage=()=>requestRemoval({kind:'message',id:message.id,preview});
     const ink=own?C.onAccent:C.ink;
     return <View nativeID={`direct-message-${message.id}`} key={message.id} style={[
       s.bubble,{alignSelf:own?'flex-end':'flex-start',backgroundColor:own?C.violet:C.paper,borderWidth:2,borderColor:selected?C.ink:'transparent'}
     ]}>
       {message.media_path&&<View style={{width:220,maxWidth:'100%'}}>
         <MediaPreview expandable path={message.media_path} type={message.media_type!}/>
       </View>}
       {!!message.body&&(own?
         <Button accessibilityRole="button" accessibilityLabel={preview} onLongPress={chooseMessage} onPress={chooseMessage} disabled={busy||!!removal}>
           <Text style={[s.body,{color:ink}]}>{message.body}</Text>
         </Button>:<Text selectable style={[s.body,{color:ink}]}>{message.body}</Text>)}
       <View style={{flexDirection:'row',alignItems:'center',justifyContent:'flex-end',gap:6}}>
         <Text style={{fontSize:11,color:ink}}>{new Date(message.created_at).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</Text>
         {own&&<>
           <MaterialCommunityIcons accessibilityLabel={message.read_at?'Read':'Sent'} name={message.read_at?'check-all':'check'} size={16} color={message.read_at?'#9DDFFF':ink}/>
           <Button accessibilityRole="button" accessibilityLabel={removeCopy.message+' · '+preview.slice(0,80)}
             disabled={busy||!!removal} onPress={chooseMessage} style={{width:44,height:44,alignItems:'center',justifyContent:'center'}}>
             <MaterialCommunityIcons name="dots-horizontal" size={22} color={ink}/>
           </Button>
         </>}
         {!own&&<Button onPress={()=>report(message.id)}><Text style={s.muted}>{words[13]}</Text></Button>}
       </View>
     </View>;
   })}</ScrollView>
   {typing&&<Thinking label={language==='ru'?'Печатает':language==='tj'?'Менависад':'Typing'}/>}
   {attachment&&<View style={{gap:8}}>{!recording&&!recordBusy&&<MediaPreview uri={attachment.uri} type={attachment.type}/>}<IconButton icon="close" label="Remove attachment" disabled={busy||recording||recordBusy} onPress={()=>setAttachment(null)}/></View>}
   {recording&&<Thinking label={language==='ru'?'Запись — нажмите стоп':language==='tj'?'Сабт — истро пахш кунед':'Recording — tap stop'}/>}
   {!!error&&<Text accessibilityRole="alert" style={{color:C.danger}}>{error}</Text>}
   {!!notice&&<Text accessibilityRole="status" style={{color:C.green}}>{notice}</Text>}
   {removal&&<View style={{gap:8,padding:10,backgroundColor:C.paper,borderRadius:14}}>
     <Text style={s.body}>{removal.kind==='chat'?removeCopy.chatPrompt:removeCopy.messagePrompt}</Text>
     {removal.kind==='message'&&<Text numberOfLines={2} style={s.muted}>{removal.preview}</Text>}
     {!!removalError&&<Text accessibilityRole="alert" style={{color:C.danger}}>{removalError}</Text>}
     <View style={s.row}>
       <IconButton bare icon="close" label={words[28]} disabled={busy} onPress={()=>setRemoval(null)}/>
       <Button accessibilityRole="button" disabled={busy} style={s.pill} onPress={confirmRemoval}><Text style={{color:C.danger}}>{removal.kind==='chat'?removeCopy.chat:removeCopy.message}</Text></Button>
     </View>
   </View>}
   {blocked?<Text style={{color:C.danger,paddingVertical:10}}>{words[26]}</Text>:!me?
     <Button style={s.pill} onPress={()=>go('edit')}><Text style={s.name}>{words[9]}</Text></Button>:
     <View nativeID="direct-composer" style={{flexDirection:'row',alignItems:'flex-end',gap:3,paddingVertical:4,borderTopWidth:1,borderColor:C.line}}>
       <IconButton bare icon="plus" label="Attach photo or video" disabled={busy||recording||recordBusy} onPress={attach}/>
       <Input variant="composer" accessibilityLabel={words[5]} placeholder={words[5]+'…'} multiline value={draft} maxLength={3000} editable={!busy} onChangeText={changeDraft} style={{flex:1,minWidth:0,maxHeight:104}}/>
       <IconButton bare icon={recording?'stop':'microphone-outline'} label={recording?'Stop recording':'Record audio'} disabled={busy||recordBusy} onPress={record}/>
       <Button accessibilityRole="button" accessibilityLabel={words[7]} disabled={busy||!!removal||recording||recordBusy||(!draft.trim()&&!attachment)} onPress={send}
         style={{width:44,height:44,alignItems:'center',justifyContent:'center',borderRadius:16,backgroundColor:C.violet}}>
         {busy?<ActivityIndicator color={C.onAccent}/>:<MaterialCommunityIcons name="arrow-up" size={22} color={C.onAccent}/>}
       </Button>
     </View>}
   </View>
   </SafeAreaView>
   </Modal>}
  </>}
 </View>;
}
const styles=(C:ReturnType<typeof useColors>)=>StyleSheet.create({card:{backgroundColor:C.white,borderWidth:1,borderColor:C.line,borderRadius:20,padding:16,gap:16},row:{flexDirection:'row',alignItems:'center',gap:10,flexWrap:'wrap'},pill:{paddingHorizontal:13,paddingVertical:10,borderRadius:14,backgroundColor:C.paper},title:{fontSize:25,fontFamily:'PlusJakartaSans_700Bold',color:C.ink},name:{fontSize:15,fontFamily:'PlusJakartaSans_600SemiBold',color:C.ink},muted:{fontSize:13,lineHeight:20,color:C.muted},body:{fontSize:16,lineHeight:25,color:C.ink},person:{flexDirection:'row',alignItems:'center',gap:12,padding:14,borderRadius:18,backgroundColor:C.paper},avatar:{borderRadius:18,backgroundColor:C.violetLight,alignItems:'center',justifyContent:'center'},primary:{padding:16,borderRadius:17,backgroundColor:C.violet,alignItems:'center'},onAccent:{fontSize:16,fontFamily:'PlusJakartaSans_700Bold',color:C.onAccent},bubble:{maxWidth:'90%',padding:13,borderRadius:18,gap:5}});
