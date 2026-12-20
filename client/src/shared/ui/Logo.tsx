import { useColors } from '../lib/theme';
import { Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
export default function Logo({compact=false}:{compact?:boolean}){
 const C = useColors();

 return <View accessibilityLabel="Madadkor" style={{flexDirection:'row',alignItems:'center',gap:10}}>
  <View style={{width:42,height:42,borderRadius:16,alignItems:'center',justifyContent:'center',backgroundColor:C.violetLight,borderWidth:1,borderColor:C.clayHighlight,shadowColor:C.clayShadow,shadowOpacity:.38,shadowRadius:11,shadowOffset:{width:4,height:4},elevation:4,boxShadow:`5px 5px 12px ${C.clayShadow}, -5px -5px 12px ${C.clayHighlight}`}}>
   <MaterialCommunityIcons name="compass-rose" size={29} color={C.violet}/>
  </View>{!compact&&<Text style={{fontFamily:'PlusJakartaSans_800ExtraBold',fontSize:23,color:C.ink,letterSpacing:-.8}}>madadkor</Text>}
 </View>;
}
