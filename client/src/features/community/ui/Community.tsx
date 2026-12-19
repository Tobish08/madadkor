import {IconButton,Skeleton} from '../../../shared/ui/Feedback';
import MediaPreview from '../../../shared/ui/MediaPreview';
import {chooseMedia,uploadMedia,removeMedia,type Attachment} from '../../../shared/api/media';
import TextInput from '../../../shared/ui/Input';
import { MotionPress as TouchableOpacity } from '../../../shared/ui/NativeMotion';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { supabase } from '../../../shared/lib/supabase';
import { useColors } from '../../../shared/lib/theme';
import type { Lang } from '../../../shared/lib/data';

type Post = {id:string; owner:string; author_name:string; country:string; workplace:string; message:string; parent_id:string|null; created_at:string;media_path?:string;media_type?:string};
const labels = {
 en:{title:'Community room',work:'Workplace or industry (optional)',country:'Country (optional)',draft:'Share an experience or ask a question…',post:'Post',login:'Sign in to join',you:'You',member:'Member',report:'Report',remove:'Delete',empty:'Start a conversation',privacy:'Posts are visible to signed-in members. Use a display name and keep personal details private.',reply:'Reply',back:'All conversations',search:'Search country, workplace or message',loading:'Loading conversations…',confirm:'Confirm delete',cancel:'Cancel',replyHint:'Write a reply…',noResults:'No conversations match your search.',notice:'Member experiences are personal accounts. Check job offers and employers before making decisions.'},
 ru:{title:'Общий чат',work:'Место работы или отрасль (необязательно)',country:'Страна (необязательно)',draft:'Поделитесь опытом или задайте вопрос…',post:'Отправить',login:'Войдите, чтобы участвовать',you:'Вы',member:'Участник',report:'Пожаловаться',remove:'Удалить',empty:'Начните разговор',privacy:'Сообщения видны участникам. Используйте публичное имя и не раскрывайте личные данные.',reply:'Ответить',back:'Все беседы',search:'Поиск по стране, месту работы или сообщению',loading:'Загрузка бесед…',confirm:'Подтвердить удаление',cancel:'Отмена',replyHint:'Напишите ответ…',noResults:'По вашему запросу бесед нет.',notice:'Участники делятся личным опытом. Проверяйте предложения и работодателей перед принятием решений.'},
 tj:{title:'Суҳбати умумӣ',work:'Ҷойи кор ё соҳа (ихтиёрӣ)',country:'Кишвар (ихтиёрӣ)',draft:'Таҷриба ё саволи худро нависед…',post:'Фиристодан',login:'Барои иштирок ворид шавед',you:'Шумо',member:'Иштирокчӣ',report:'Шикоят',remove:'Нест кардан',empty:'Суҳбатро оғоз кунед',privacy:'Паёмҳо ба иштирокчиён намоёнанд. Номи оммавӣ истифода баред ва маълумоти шахсиро нанависед.',reply:'Ҷавоб додан',back:'Ҳамаи суҳбатҳо',search:'Ҷустуҷӯ аз рӯи кишвар, ҷойи кор ё паём',loading:'Суҳбатҳо бор мешаванд…',confirm:'Тасдиқи несткунӣ',cancel:'Бекор кардан',replyHint:'Ҷавоб нависед…',noResults:'Суҳбати мувофиқ ёфт нашуд.',notice:'Иштирокчиён таҷрибаи шахсӣ менависанд. Пеш аз қарор корфармо ва пешниҳодро санҷед.'}
};
export default function Community({language,userId,displayName,onLogin,profileOwner}:{profileOwner?:string;language:Lang;userId?:string;displayName?:string;onLogin:()=>void}){
 const C = useColors();
 const s = make_s(C);

 const t=labels[language];
 const [attachment,setAttachment]=useState<Attachment|null>(null);
 const canPost=!profileOwner||profileOwner===userId;
 async function attach(){try{const media=await chooseMedia();if(media)setAttachment(media)}catch(e){setError((e as Error).message)}}
 const [posts,setPosts]=useState<Post[]>([]);
 const [work,setWork]=useState('');
 const [country,setCountry]=useState('');
 const [draft,setDraft]=useState('');
 const [query,setQuery]=useState('');
 const [thread,setThread]=useState<Post|null>(null);
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(false);
 const [revision,refresh]=useState(0);
 const [loaded,setLoaded]=useState(false);
 const [confirm,setConfirm]=useState<string|null>(null);
 useEffect(()=>{
   const db=supabase;
   if(!db||!userId)return;
   let active=true;
   let timer:ReturnType<typeof setTimeout>;
   async function read(){
     try{
       let request=db!.from('madadkor_posts').select('*').order('created_at',{ascending:false}).limit(100);
       if(profileOwner)request=request.eq('owner',profileOwner);
       request=thread?request.eq('parent_id',thread.id):request.is('parent_id',null);
       const [feed,reports]=await Promise.all([request,db!.from('madadkor_reports').select('post_id')]);
       if(!active)return;
       if(feed.error||reports.error)throw feed.error||reports.error;
       const hidden=new Set(reports.data?.map(row=>row.post_id));
       const rows=(feed.data||[]).filter(row=>!hidden.has(row.id));
       setPosts(thread?rows.reverse():rows);
       setLoaded(true);setError('');
     }catch(error){if(active)setError((error as Error).message)}
     if(active)timer=setTimeout(read,5000);
   }
   void read();
   return ()=>{active=false;clearTimeout(timer)};
 },[userId,revision,thread,profileOwner]);
 function openThread(post:Post|null){setThread(post);setPosts([]);setLoaded(false);setDraft('');setConfirm(null);setError('');}
 async function submit(post?:Post){
   if(!supabase||busy)return;
   if(post&&post.owner===userId&&confirm!==post.id){setConfirm(post.id);return;}
   setBusy(true);setError('');
   let uploaded:string|undefined;
   try{
     if(!post&&attachment&&userId)uploaded=await uploadMedia(userId,'posts',attachment);
     const result=post
       ? post.owner===userId ? await supabase.from('madadkor_posts').delete().eq('id',post.id) : await supabase.from('madadkor_reports').upsert({post_id:post.id},{onConflict:'post_id,reporter',ignoreDuplicates:true})
       : await supabase.from('madadkor_posts').insert({author_name:(displayName||t.member).slice(0,60),country:country.trim(),workplace:work.trim(),message:draft.trim(),parent_id:thread?.id??null,media_path:uploaded??null,media_type:attachment?.type??null});
     if(result.error)throw result.error;
     setConfirm(null);
     if(post?.id===thread?.id)openThread(null);
     else {if(!post){setDraft('');setAttachment(null)}refresh(x=>x+1);}
   }catch(error){if(uploaded)await removeMedia(uploaded);setError((error as Error).message)}
   finally{setBusy(false)}
 }
 function postCard(post:Post){
   const own=post.owner===userId;
   return <View nativeID={`post-${post.id}`} key={post.id} style={[s.post,own&&s.ownPost]}>
     <View style={s.row}><View style={s.avatar}><Text style={s.initial}>{(post.author_name||t.member).slice(0,1).toUpperCase()}</Text></View>
       <View style={{flex:1}}><Text style={s.author}>{post.author_name||t.member}{own?' · '+t.you:''}</Text><Text style={s.meta}>{new Date(post.created_at).toLocaleString(language==='tj'?'tg':language,{dateStyle:'medium',timeStyle:'short'})}</Text></View>
     </View>
     {!!(post.country||post.workplace)&&<Text style={s.location}>{[post.country,post.workplace].filter(Boolean).join(' · ')}</Text>}
     <Text selectable style={s.body}>{post.message}</Text>{post.media_path&&<MediaPreview path={post.media_path} type={post.media_type!}/>}
     <View style={s.actions}>
       {!thread&&!post.parent_id&&<TouchableOpacity accessibilityRole="button" accessibilityLabel={t.reply} onPress={()=>openThread(post)} style={[s.action,{minWidth:44,minHeight:44,justifyContent:'center'}]}><MaterialCommunityIcons name="message-reply-outline" size={19} color={C.violet}/></TouchableOpacity>}
       <TouchableOpacity disabled={busy} onPress={()=>submit(post)} style={s.action}><Text style={[s.link,{color:own?C.danger:C.muted}]}>{confirm===post.id?t.confirm:own?t.remove:t.report}</Text></TouchableOpacity>
       {confirm===post.id&&<IconButton bare icon="close" label={t.cancel} onPress={()=>setConfirm(null)}/>}
     </View>
   </View>;
 }
 const visible=thread?posts:posts.filter(post=>[post.country,post.workplace,post.message,post.author_name].join(' ').toLowerCase().includes(query.toLowerCase()));
 return <View style={s.card}>
   <View style={s.row}><View style={s.avatar}><MaterialCommunityIcons name="forum-outline" size={23} color={C.violet}/></View><Text style={s.title}>{profileOwner?(language==='ru'?'Публикации':language==='tj'?'Нашрҳо':'Posts'):(language==='ru'?'Новости':language==='tj'?'Навигариҳо':'News')}</Text><View style={{marginLeft:'auto'}}><IconButton icon="reload" label="Refresh posts" onPress={()=>refresh(x=>x+1)}/></View></View>
   <Text style={s.note}>{t.privacy}</Text>
   {!userId?<TouchableOpacity style={s.button} onPress={onLogin}><Text style={s.white}>{t.login}</Text></TouchableOpacity>:<>
     {thread?<><TouchableOpacity onPress={()=>openThread(null)}><Text style={s.link}>← {t.back}</Text></TouchableOpacity>{postCard(thread)}</>:<TextInput accessibilityLabel={t.search} placeholder={t.search} style={s.input} value={query} onChangeText={setQuery}/>}
     {!loaded?<Skeleton/>:<View style={{gap:12}}>
       {!visible.length&&<View style={s.empty}><MaterialCommunityIcons name="message-text-outline" size={30} color={C.violet}/><Text style={s.author}>{query?t.noResults:t.empty}</Text></View>}
       {visible.map(post=>postCard(post))}
     </View>}
     {canPost&&<View style={s.composer}>
       {!thread&&<View style={s.fields}><TextInput accessibilityLabel={t.country} placeholder={t.country} style={[s.input,s.field]} value={country} maxLength={80} onChangeText={setCountry}/><TextInput accessibilityLabel={t.work} placeholder={t.work} style={[s.input,s.field]} value={work} maxLength={100} onChangeText={setWork}/></View>}
       <TextInput accessibilityLabel={thread?t.replyHint:t.draft} placeholder={thread?t.replyHint:t.draft} style={[s.input,{minHeight:94,textAlignVertical:'top'}]} multiline value={draft} maxLength={1500} editable={!busy} onChangeText={setDraft}/>
       {attachment&&<View style={{gap:8}}><MediaPreview uri={attachment.uri} type={attachment.type}/><IconButton icon="close" label="Remove attachment" onPress={()=>setAttachment(null)}/></View>}<View style={s.actions}><IconButton icon="image-plus" label="Attach photo or video" disabled={busy} onPress={attach}/><Text style={s.meta}>{draft.length} / 1500</Text><TouchableOpacity accessibilityRole="button" accessibilityLabel={thread?t.reply:t.post} disabled={busy||(!draft.trim()&&!attachment)} onPress={()=>submit()} style={[s.button,{minWidth:46,minHeight:44,paddingHorizontal:14,justifyContent:'center',marginLeft:'auto'},(busy||(!draft.trim()&&!attachment))&&{opacity:.5}]}>{busy?<ActivityIndicator color={C.onAccent}/>:<MaterialCommunityIcons name="send" size={18} color={C.onAccent}/>}</TouchableOpacity></View>
     </View>}
     {!!error&&<Text accessibilityRole="alert" style={s.error}>{error}</Text>}
   </>}
   <Text style={s.note}>{t.notice}</Text>
 </View>;
}
const make_s = (C: ReturnType<typeof useColors>) => StyleSheet.create({
 card:{backgroundColor:C.white,padding:16,borderRadius:20,borderWidth:1,borderColor:C.line,gap:16},
 title:{fontFamily:'PlusJakartaSans_700Bold',fontSize:23.0,color:C.ink},row:{flexDirection:'row',gap:12,alignItems:'center'},
 avatar:{width:42,height:42,borderRadius:14,backgroundColor:C.violetLight,alignItems:'center',justifyContent:'center'},initial:{fontSize:20.0,color:C.violet,fontWeight:'700'},
 input:{borderWidth:1,borderColor:C.line,padding:13,borderRadius:13,fontSize:17.0,color:C.ink,backgroundColor:C.paper,fontFamily:'PlusJakartaSans_400Regular'},
 fields:{flexDirection:'row',flexWrap:'wrap',gap:10},field:{flex:1,minWidth:180},
 button:{backgroundColor:C.violet,paddingVertical:13,paddingHorizontal:22,borderRadius:12,alignItems:'center'},white:{color:C.onAccent,fontFamily:'PlusJakartaSans_700Bold'},
 post:{borderWidth:1,borderColor:C.line,padding:17,borderRadius:18,gap:10},ownPost:{backgroundColor:C.paper},
 author:{fontFamily:'PlusJakartaSans_700Bold',color:C.ink,fontSize:16.0},body:{fontSize:17.0,lineHeight:27.0,color:C.ink,fontFamily:'PlusJakartaSans_400Regular'},
 link:{color:C.violet,fontSize:15.0,fontFamily:'PlusJakartaSans_600SemiBold'},location:{color:C.violet,fontSize:15.0,fontWeight:'600'},
 meta:{color:C.muted,fontSize:14},note:{color:C.muted,fontSize:14,lineHeight:21.0},actions:{flexDirection:'row',gap:18,alignItems:'center',flexWrap:'wrap'},action:{flexDirection:'row',alignItems:'center',gap:6,paddingVertical:5},
 empty:{alignItems:'center',gap:12,paddingVertical:32},composer:{gap:12,borderTopWidth:1,borderColor:C.line,paddingTop:16},
 error:{color:C.danger,padding:12,backgroundColor:C.apricotLight,borderRadius:12}
});
