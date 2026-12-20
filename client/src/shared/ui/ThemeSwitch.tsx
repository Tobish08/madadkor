import { TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { usePreferences } from '../model/preferences';
import { useColors } from '../lib/theme';
export default function ThemeSwitch(){
 const C = useColors();

 const {preferences,update}=usePreferences();
 return <TouchableOpacity accessibilityRole="button" accessibilityLabel={preferences.theme==='dark'?'Use light theme':'Use dark theme'} onPress={()=>update({theme:preferences.theme==='dark'?'light':'dark'})} style={{padding:10,borderRadius:15,backgroundColor:C.white,borderWidth:1,borderColor:C.line,shadowColor:C.violet,shadowOpacity:.1,shadowRadius:10,shadowOffset:{width:0,height:4},elevation:2,boxShadow:'0px 4px 14px rgba(37,99,235,0.12)'}}><MaterialCommunityIcons name={preferences.theme==='dark'?'weather-sunny':'weather-night'} size={21} color={C.ink}/></TouchableOpacity>;
}
