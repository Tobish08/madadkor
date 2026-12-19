import { useState } from 'react';
import { View } from 'react-native';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import Community from '../../../features/community';
import People from '../../../features/people';
import { MotionPress } from '../../../shared/ui/NativeMotion';
import { useColors } from '../../../shared/lib/theme';
import type { Lang } from '../../../shared/lib/data';
export default function SocialHub(props:{language:Lang;userId?:string;displayName?:string;onLogin:()=>void;onProfile?:()=>void;initialPeer?:string}){
 const [section,setSection]=useState(props.initialPeer?'chats':'news');const C=useColors();
 const labels={en:['News','Chats'],ru:['Новости','Чаты'],tj:['Навигариҳо','Суҳбатҳо']}[props.language];
 return <View style={{gap:16}}><View style={{flexDirection:'row',gap:6,backgroundColor:C.white,padding:5,borderRadius:18}}>{['news','chats'].map((key,i)=><MotionPress key={key} accessibilityRole="tab" accessibilityLabel={labels[i]} onPress={()=>setSection(key)} accessibilityState={{selected:section===key}} style={{flex:1,minHeight:48,paddingVertical:12,borderRadius:14,alignItems:'center',justifyContent:'center',backgroundColor:section===key?C.violetLight:C.white}}><MaterialCommunityIcons name={(['newspaper-variant-outline','chat-outline'] as const)[i]} size={22} color={section===key?C.violet:C.muted}/></MotionPress>)}</View>{section==='news'?<Community {...props}/>:<People key={section} {...props} renderPosts={id=><Community {...props} profileOwner={id}/>}/>}</View>;
}
