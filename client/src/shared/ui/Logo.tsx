import { useColors } from '../lib/theme';
import { Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
export default function Logo({compact=false}:{compact?:boolean}){
 const C = useColors();

 return <View accessibilityLabel="Madadkor" style={{flexDirection:'row',alignItems:'center',gap:10}}>
  <View style={{width:40,height:40,borderRadius:14,backgroundColor:C.banner,alignItems:'center',justifyContent:'center'}}>
   <MaterialCommunityIcons name="compass-rose" size={30} color={C.bannerAccent}/>
  </View>{!compact&&<Text style={{fontFamily:'PlusJakartaSans_800ExtraBold',fontSize:23,color:C.ink,letterSpacing:-.8}}>madadkor</Text>}
 </View>;
}
