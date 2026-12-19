import TextInput from '../../../shared/ui/Input';
import { MotionPress as TouchableOpacity } from '../../../shared/ui/NativeMotion';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { supabase } from '../../../shared/lib/supabase';
import { useColors } from '../../../shared/lib/theme';
import type { Lang } from '../../../shared/lib/data';

export default function AccountPanel({language,displayName='',recovery=false,onDone,onSignOut,onPublicProfile}:{language:Lang;displayName?:string;recovery?:boolean;onDone:()=>void;onSignOut?:()=>void;onPublicProfile?:()=>void}){
 const C = useColors();
 const s = make_s(C);

 const [contact,setContact]=useState('');
 useEffect(()=>{let active=true;void supabase?.auth.getUser().then(({data})=>{if(active)setContact(String(data.user?.user_metadata?.contact||''))});return()=>{active=false}},[]);
 const contactLabel=language==='ru'?'Личный контакт':language==='tj'?'Тамоси шахсӣ':'Private contact';
 const [name,setName]=useState(displayName);
 const [password,setPassword]=useState('');
 const [confirm,setConfirm]=useState('');
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(false);
 const t={
  en:['Your account','Display name','New password','Confirm password','Save changes','Choose a new password','Use at least 8 characters and make sure both passwords match.','Add a display name with 2–60 characters.','Back','Sign out'],
  ru:['Ваш аккаунт','Публичное имя','Новый пароль','Повторите пароль','Сохранить','Выберите новый пароль','Используйте минимум 8 символов. Пароли должны совпадать.','Имя должно содержать от 2 до 60 символов.','Назад','Выйти'],
  tj:['Ҳисоби шумо','Номи оммавӣ','Рамзи нав','Такрори рамз','Сабт кардан','Рамзи нав интихоб кунед','Камаш 8 аломат истифода баред. Рамзҳо бояд яксон бошанд.','Ном бояд аз 2 то 60 аломат дошта бошад.','Бозгашт','Баромадан']
 }[language];
 const publicProfileLabel=language==='ru'?'Фото и публичный профиль':language==='tj'?'Акс ва профили оммавӣ':'Photo & public profile';
 async function save(){
  if(!supabase||busy)return;
  if(recovery&&(password.length<8||password!==confirm)){setError(t[6]);return;}
  if(!recovery&&(name.trim().length<2||name.trim().length>60)){setError(t[7]);return;}
  setBusy(true);setError('');
  try{
   const {error}=await supabase.auth.updateUser(recovery?{password}:{data:{display_name:name.trim(),contact:contact.trim()}});
   if(error)throw error;
   onDone();
  }catch(error){setError((error as Error).message)}
  finally{setBusy(false)}
 }
 return <View style={s.card}>
  <Text style={s.title}>{t[recovery?5:0]}</Text>
  {recovery?<><Text style={s.label}>{t[2]}</Text><TextInput accessibilityLabel={t[2]} secureTextEntry autoCapitalize="none" autoComplete="new-password" style={s.input} value={password} onChangeText={setPassword}/>
  <Text style={s.label}>{t[3]}</Text><TextInput accessibilityLabel={t[3]} secureTextEntry autoCapitalize="none" autoComplete="new-password" style={s.input} value={confirm} onChangeText={setConfirm}/></>:<>
  <Text style={s.label}>{t[1]}</Text><TextInput accessibilityLabel={t[1]} style={s.input} value={name} placeholder={t[1]} maxLength={60} onChangeText={setName}/><Text style={s.label}>{contactLabel}</Text><TextInput accessibilityLabel={contactLabel} placeholder="Phone / Telegram" maxLength={120} value={contact} onChangeText={setContact}/></>}
  {!!error&&<Text accessibilityRole="alert" style={s.error}>{error}</Text>}
  <TouchableOpacity accessibilityRole="button" accessibilityLabel={t[4]} onPress={save} disabled={busy} style={s.button}>{busy?<ActivityIndicator color={C.onAccent}/>:<><MaterialCommunityIcons name="content-save-outline" size={18} color={C.onAccent}/><Text style={s.white}>{t[4]}</Text></>}</TouchableOpacity>
  {!recovery&&onPublicProfile&&<TouchableOpacity accessibilityRole="button" accessibilityLabel={publicProfileLabel} style={s.button} onPress={onPublicProfile}><MaterialCommunityIcons name="account-box-outline" size={19} color={C.onAccent}/><Text style={s.white}>{publicProfileLabel}</Text></TouchableOpacity>}
  {!recovery&&<TouchableOpacity accessibilityRole="button" onPress={onDone} style={s.linkRow}><MaterialCommunityIcons name="arrow-left" size={18} color={C.violet}/><Text style={s.link}>{t[8]}</Text></TouchableOpacity>}
  {onSignOut&&<TouchableOpacity accessibilityRole="button" onPress={onSignOut} style={s.linkRow}><MaterialCommunityIcons name="logout" size={18} color={C.danger}/><Text style={s.dangerLink}>{t[9]}</Text></TouchableOpacity>}
 </View>;
}
const make_s = (C: ReturnType<typeof useColors>) => StyleSheet.create({card:{padding:24,borderRadius:24,backgroundColor:C.white,borderWidth:1,borderColor:C.line,gap:14,width:'100%',maxWidth:520,alignSelf:'center'},title:{fontSize:24,color:C.ink,fontFamily:'PlusJakartaSans_700Bold'},label:{fontSize:14,color:C.inkSoft},input:{fontSize:16,padding:14,borderWidth:1,borderColor:C.line,borderRadius:14,color:C.ink,backgroundColor:C.paper},button:{backgroundColor:C.violet,padding:16,borderRadius:14,alignItems:'center',flexDirection:'row',justifyContent:'center',gap:8},white:{color:C.onAccent,fontWeight:'700'},linkRow:{flexDirection:'row',alignItems:'center',alignSelf:'flex-start',gap:3},link:{color:C.violet,fontSize:14,padding:5},dangerLink:{color:C.danger,fontSize:14,padding:5},error:{color:C.danger,fontSize:14}});
