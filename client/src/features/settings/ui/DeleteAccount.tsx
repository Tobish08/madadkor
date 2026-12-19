import {useRef, useState} from 'react';
import {ActivityIndicator, Text, View} from 'react-native';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import Input from '../../../shared/ui/Input';
import {MotionPress} from '../../../shared/ui/NativeMotion';
import {useColors} from '../../../shared/lib/theme';
import {supabase} from '../../../shared/lib/supabase';
import {getFunctionErrorMessage} from '../../../shared/lib/functionError';
import type {Lang} from '../../../shared/lib/data';

const labels = {
  en: {title:'Delete account', warning:'This permanently deletes your Madadkor account, posts, messages, plans, and uploads. Type DELETE to confirm.', cancel:'Cancel', confirm:'Permanently delete account', input:'Type DELETE', failed:'Could not delete the account. Try again.'},
  ru: {title:'Удалить аккаунт', warning:'Аккаунт Madadkor, публикации, сообщения, планы и файлы будут удалены навсегда. Введите DELETE для подтверждения.', cancel:'Отмена', confirm:'Удалить аккаунт навсегда', input:'Введите DELETE', failed:'Не удалось удалить аккаунт. Попробуйте снова.'},
  tj: {title:'Нест кардани ҳисоб', warning:'Ҳисоби Madadkor, нашрҳо, паёмҳо, нақшаҳо ва файлҳо пурра нест мешаванд. Барои тасдиқ DELETE нависед.', cancel:'Бекор кардан', confirm:'Ҳисобро пурра нест кунед', input:'DELETE нависед', failed:'Ҳисоб нест нашуд. Аз нав кӯшиш кунед.'},
} satisfies Record<Lang,Record<string,string>>;

export default function DeleteAccount({language, userId, onDeleted}:{language:Lang;userId:string;onDeleted:()=>void}) {
  const C=useColors();
  const copy=labels[language];
  const [open,setOpen]=useState(false);
  const [confirmation,setConfirmation]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const lock=useRef(false);

  async function removeAccount() {
    const client=supabase;
    if(!client||lock.current||confirmation.trim()!=='DELETE')return;
    lock.current=true;
    setBusy(true);
    setError('');
    try {
      const {data,error}=await client.functions.invoke('madadkor-delete-account',{
        body:{confirmation:'DELETE',accountId:userId},
      });
      if(error)throw new Error(await getFunctionErrorMessage(error,copy.failed));
      if(data?.deleted!==true)throw new Error(copy.failed);
      try { await client.auth.signOut({scope:'local'}); }
      finally { onDeleted(); }
    }catch(error){
      setError(error instanceof Error?error.message:copy.failed);
    }finally{
      lock.current=false;
      setBusy(false);
    }
  }

  return <View style={{gap:12,paddingTop:16,borderTopWidth:1,borderColor:C.line}}>
    {open ? <>
      <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
        <MaterialCommunityIcons name="alert-circle-outline" size={20} color={C.danger}/>
        <Text accessibilityRole="header" style={{fontSize:18,fontWeight:'700',color:C.danger}}>{copy.title}</Text>
      </View>
      <Text style={{fontSize:15,lineHeight:22,color:C.ink}}>{copy.warning}</Text>
      <Input accessibilityLabel={copy.input} placeholder={copy.input} value={confirmation} onChangeText={setConfirmation}
        maxLength={12} autoCapitalize="characters" autoCorrect={false} editable={!busy}/>
      {!!error&&<Text accessibilityRole="alert" style={{color:C.danger}}>{error}</Text>}
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:12}}>
        <MotionPress accessibilityRole="button" accessibilityLabel={copy.cancel} disabled={busy} onPress={()=>{setOpen(false);setConfirmation('');setError('')}} style={{flexDirection:'row',alignItems:'center',gap:7,padding:12,borderRadius:12,backgroundColor:C.paper}}>
          <MaterialCommunityIcons name="close" size={18} color={C.ink}/>
          <Text style={{color:C.ink}}>{copy.cancel}</Text>
        </MotionPress>
        <MotionPress accessibilityRole="button" accessibilityLabel={copy.confirm} disabled={busy||confirmation.trim()!=='DELETE'} onPress={removeAccount} style={{flexDirection:'row',alignItems:'center',gap:7,padding:12,borderRadius:12,backgroundColor:C.paper}}>
          {busy?<ActivityIndicator color={C.danger}/>:<MaterialCommunityIcons name="delete-forever" size={18} color={C.danger}/>}
          {!busy&&<Text style={{fontWeight:'700',color:C.danger}}>{copy.confirm}</Text>}
        </MotionPress>
      </View>
    </>:<MotionPress accessibilityRole="button" accessibilityLabel={copy.title} onPress={()=>setOpen(true)} style={{flexDirection:'row',alignItems:'center',gap:8,alignSelf:'flex-start',padding:12,borderRadius:12,backgroundColor:C.paper}}>
      <MaterialCommunityIcons name="delete-outline" size={18} color={C.danger}/>
      <Text style={{fontWeight:'700',color:C.danger}}>{copy.title}</Text>
    </MotionPress>}
  </View>;
}
