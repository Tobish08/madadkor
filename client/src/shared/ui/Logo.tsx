import { useColors } from '../lib/theme';
import { Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
export default function Logo({compact=false}:{compact?:boolean}){
 const C = useColors();

 return <View accessibilityLabel="Madadkor" style={{flexDirection:'row',alignItems:'center',gap:10}}>
  <LinearGradient colors={[C.violet,C.banner]} start={{x:0,y:0}} end={{x:1,y:1}} style={{width:42,height:42,borderRadius:16,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'#FFFFFF88',shadowColor:C.violet,shadowOpacity:.24,shadowRadius:12,shadowOffset:{width:0,height:5},elevation:4}}>
   <MaterialCommunityIcons name="compass-rose" size={29} color={C.bannerAccent}/>
  </LinearGradient>{!compact&&<Text style={{fontFamily:'PlusJakartaSans_800ExtraBold',fontSize:23,color:C.ink,letterSpacing:-.8}}>madadkor</Text>}
 </View>;
}
