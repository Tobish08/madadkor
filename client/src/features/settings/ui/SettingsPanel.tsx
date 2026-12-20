import DeleteAccount from './DeleteAccount';
import { MotionPress as TouchableOpacity } from '../../../shared/ui/NativeMotion';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text, View, useWindowDimensions } from 'react-native';
import { usePreferences } from '../../../shared/model/preferences';
import { claySurface, useColors } from '../../../shared/lib/theme';
import type { Lang } from '../../../shared/lib/data';

export default function SettingsPanel({language,onLanguage,userId,onAccountDeleted}:{language:Lang;onLanguage:(lang:Lang)=>void;userId?:string;onAccountDeleted:()=>void}){
 const C = useColors();
 const {width}=useWindowDimensions();
 const wide=width>=900;
 const {preferences,update}=usePreferences();
 const copy={
  en:{title:'Settings',appearance:'Appearance',lightTheme:'Light theme',darkTheme:'Dark theme',language:'Language',voice:'AI voice',speed:'Reading speed',account:'Account',deleteHint:'Permanently remove your account and its data.'},
  ru:{title:'Настройки',appearance:'Оформление',lightTheme:'Светлая тема',darkTheme:'Тёмная тема',language:'Язык',voice:'Голосовые ответы AI',speed:'Скорость чтения',account:'Аккаунт',deleteHint:'Безвозвратно удалить аккаунт и связанные с ним данные.'},
  tj:{title:'Танзимот',appearance:'Намуди зоҳирӣ',lightTheme:'Намуди равшан',darkTheme:'Намуди торик',language:'Забон',voice:'Овози AI',speed:'Суръати хониш',account:'Ҳисоб',deleteHint:'Ҳисоб ва маълумоти онро пурра нест кунед.'}
 }[language];
 const card={...claySurface(C,3),width:'100%',maxWidth:640,alignSelf:'center' as const,padding:16,borderRadius:22,gap:16};
 const option={minHeight:44,flexDirection:'row' as const,alignItems:'center' as const,justifyContent:'center' as const,gap:8,paddingHorizontal:14,borderRadius:13,borderWidth:1,borderColor:C.line};
 const heading={fontFamily:'PlusJakartaSans_700Bold',fontSize:15,color:C.ink,includeFontPadding:false};
 const iconBox={width:34,height:34,borderRadius:12,backgroundColor:C.violetLight,alignItems:'center' as const,justifyContent:'center' as const};
 const cardHeader={position:'relative' as const,minHeight:34,alignItems:'center' as const,justifyContent:'center' as const};
 const headerIcon={...iconBox,position:'absolute' as const,left:0};
 const centeredHeading={...heading,textAlign:'center' as const,paddingHorizontal:42};
 const selectedOption={backgroundColor:C.violetLight,borderColor:C.violet};
 const optionText={fontFamily:'PlusJakartaSans_600SemiBold',fontSize:14,color:C.ink,includeFontPadding:false,textAlignVertical:'center' as const};
 return <View style={{width:'100%',maxWidth:680,alignSelf:'center',alignItems:'center',gap:18,padding:wide?6:0}}>
  <Text role="heading" aria-level={1} style={{fontFamily:'PlusJakartaSans_800ExtraBold',fontSize:27,color:C.ink,textAlign:'center'}}>{copy.title}</Text>
  <View style={{width:'100%',alignItems:'center',gap:14}}>
   <View style={card}>
    <View style={cardHeader}>
     <View style={headerIcon}><MaterialCommunityIcons name="theme-light-dark" size={18} color={C.violet}/></View>
     <Text style={centeredHeading}>{copy.appearance}</Text>
    </View>
    <View style={{flexDirection:'row',gap:10}}>
     {(['light','dark'] as const).map(theme=><TouchableOpacity key={theme} accessibilityRole="button" accessibilityLabel={theme==='light'?copy.lightTheme:copy.darkTheme} accessibilityState={{selected:preferences.theme===theme}} onPress={()=>update({theme})} style={[option,{flex:1,paddingHorizontal:5},preferences.theme===theme&&selectedOption]}>
      <MaterialCommunityIcons style={{position:'absolute',left:10,top:'50%',transform:[{translateY:-9}]}} name={theme==='light'?'white-balance-sunny':'weather-night'} size={18} color={preferences.theme===theme?C.violet:C.muted}/>
      <View style={{flex:1,minHeight:44,alignItems:'center',justifyContent:'center',paddingHorizontal:20}}>
       <Text style={[optionText,{textAlign:'center'}]}>{theme==='light'?copy.lightTheme:copy.darkTheme}</Text>
      </View>
     </TouchableOpacity>)}
    </View>
   </View>
   <View style={card}>
    <View style={cardHeader}>
     <View style={headerIcon}><MaterialCommunityIcons name="translate" size={18} color={C.violet}/></View>
     <Text style={centeredHeading}>{copy.language}</Text>
    </View>
    <View style={{flexDirection:'row',gap:10}}>
     {(['tj','ru','en'] as Lang[]).map(lang=><TouchableOpacity key={lang} accessibilityRole="button" accessibilityState={{selected:lang===language}} onPress={()=>onLanguage(lang)} style={[option,{flex:1},lang===language&&selectedOption]}>
      <View style={{flex:1,minHeight:44,alignItems:'center',justifyContent:'center'}}>
       <Text style={optionText}>{lang.toUpperCase()}</Text>
      </View>
      {lang===language&&<MaterialCommunityIcons style={{position:'absolute',right:10,top:'50%',transform:[{translateY:-8}]}} name="check" size={16} color={C.violet}/>}
     </TouchableOpacity>)}
    </View>
   </View>
   <View style={card}>
    <View style={cardHeader}>
     <View style={headerIcon}><MaterialCommunityIcons name="volume-high" size={18} color={C.violet}/></View>
     <Text style={centeredHeading}>{copy.voice}</Text>
    </View>
    <View style={{height:1,backgroundColor:C.line}}/>
    <View style={{alignItems:'center',gap:12}}>
     <Text style={[heading,{textAlign:'center'}]}>{copy.speed}</Text>
     <View style={{flexDirection:'row',justifyContent:'center',gap:10}}>
      {[.8,1,1.2].map(rate=><TouchableOpacity key={rate} accessibilityRole="button" accessibilityState={{selected:preferences.rate===rate}} onPress={()=>update({rate})} style={[option,{minWidth:72},preferences.rate===rate&&selectedOption]}>
       <Text style={optionText}>{rate}×</Text>
      </TouchableOpacity>)}
     </View>
    </View>
   </View>
   {userId&&<View style={[card,{borderColor:C.line,backgroundColor:C.white}]}>
    <View style={cardHeader}>
     <View style={{...headerIcon,backgroundColor:C.apricotLight}}><MaterialCommunityIcons name="account-remove-outline" size={18} color={C.danger}/></View>
     <View style={{width:'100%',maxWidth:440,gap:2,paddingHorizontal:42}}>
      <Text style={[heading,{color:C.danger,textAlign:'center'}]}>{copy.account}</Text>
      <Text style={{fontFamily:'PlusJakartaSans_400Regular',fontSize:13,lineHeight:19,color:C.muted,textAlign:'center'}}>{copy.deleteHint}</Text>
     </View>
    </View>
    <DeleteAccount language={language} userId={userId} onDeleted={onAccountDeleted}/>
   </View>}
  </View>
 </View>;
}
