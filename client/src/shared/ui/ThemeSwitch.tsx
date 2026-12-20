import { TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { usePreferences } from '../model/preferences';
import { claySurface, useColors } from '../lib/theme';
export default function ThemeSwitch(){
 const C = useColors();

 const {preferences,update}=usePreferences();
 return <TouchableOpacity accessibilityRole="button" accessibilityLabel={preferences.theme==='dark'?'Use light theme':'Use dark theme'} onPress={()=>update({theme:preferences.theme==='dark'?'light':'dark'})} style={[claySurface(C,2),{padding:10,borderRadius:15}]}><MaterialCommunityIcons name={preferences.theme==='dark'?'weather-sunny':'weather-night'} size={21} color={C.ink}/></TouchableOpacity>;
}
