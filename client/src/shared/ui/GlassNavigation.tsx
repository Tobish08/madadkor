import { useEffect, useState , type ComponentProps } from 'react';
import { Animated, StyleSheet, Text, View, Keyboard } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useColors } from '../lib/theme';
import { usePreferences } from '../model/preferences';
import { MotionPress, MotionView, useReducedMotion } from './NativeMotion';
export type GlassTab={key:string;label:string;icon:ComponentProps<typeof MaterialCommunityIcons>['name']};
export default function GlassNavigation({tabs,selected,onSelect,compact=false,inFlow=false}:{tabs:GlassTab[];selected:string;onSelect:(key:string)=>void;compact?:boolean;inFlow?:boolean}){
 const C=useColors();const {preferences}=usePreferences();const dark=preferences.theme==='dark';
 const reduced=useReducedMotion();const [width,setWidth]=useState(0);const [keyboard,setKeyboard]=useState(false);
 const [position]=useState(()=>new Animated.Value(0));
 const index=tabs.findIndex(tab=>tab.key===selected);const cell=width/tabs.length;
 useEffect(()=>{const show=Keyboard.addListener('keyboardDidShow',()=>setKeyboard(true));const hide=Keyboard.addListener('keyboardDidHide',()=>setKeyboard(false));return()=>{show.remove();hide.remove()};},[]);
 useEffect(()=>{
  const toValue=Math.max(0,index)*cell;
  if(reduced){position.setValue(toValue);return;}
  const animation=Animated.spring(position,{toValue,stiffness:240,damping:26,mass:.85,useNativeDriver:true});animation.start();return()=>animation.stop();
 },[cell,index,position,reduced]);
 if(keyboard)return null;
 return <View pointerEvents="box-none" style={[s.anchor,compact&&{left:undefined,right:20,width:172},inFlow&&{position:'relative',bottom:0,left:undefined,right:undefined,marginHorizontal:10,marginVertical:6},inFlow&&compact&&{alignSelf:'flex-end'}]}><MotionView style={[s.shadow,{shadowColor:dark?'#000':'#263956'}]}><View style={[s.shell,{borderColor:dark?'#ffffff26':'#ffffff',backgroundColor:dark?'#1b2537ed':'#fffbf5ed'}]}>
  <LinearGradient pointerEvents="none" colors={dark?['#ffffff1c','#ffffff03','#a7bdff18']:['#ffffffd9','#ffffff40','#c5d5ff60']} start={{x:0,y:0}} end={{x:.8,y:1}} style={StyleSheet.absoluteFill}/>
  <View pointerEvents="none" style={[s.shine,{backgroundColor:dark?'#ffffff33':'#ffffff'}]}/>
  <View style={s.row} onLayout={event=>setWidth(event.nativeEvent.layout.width)}>
   {width>0&&index>=0&&<Animated.View pointerEvents="none" style={[s.selection,{width:cell-4,backgroundColor:dark?'#a7bdff26':'#e7eeff',borderColor:dark?'#a7bdff65':C.line,transform:[{translateX:position}]}]}/>}
   {tabs.map(tab=><MotionPress key={tab.key} accessibilityRole="tab" accessibilityLabel={tab.label} accessibilityState={{selected:tab.key===selected}} onPress={()=>onSelect(tab.key)} style={s.tab}>
    <MaterialCommunityIcons name={tab.icon} size={tabs.length>6?20:23} color={tab.key===selected?C.violet:C.inkSoft}/>
    <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={[s.label,{color:tab.key===selected?C.violet:C.inkSoft}]}>{tab.label}</Text>
    <View style={{width:4,height:4,borderRadius:2,backgroundColor:tab.key===selected?C.violet:'transparent'}}/>
   </MotionPress>)}
  </View>
 </View></MotionView></View>;
}
const s=StyleSheet.create({anchor:{position:'absolute',bottom:10,left:10,right:10,alignItems:'center'},shadow:{width:'100%',maxWidth:560,borderRadius:34,elevation:12,shadowOpacity:.18,shadowRadius:18,shadowOffset:{width:0,height:6}},shell:{borderWidth:1,borderRadius:34,overflow:'hidden',padding:7},shine:{position:'absolute',top:0,left:28,right:28,height:1},row:{flexDirection:'row',height:56},tab:{flex:1,minWidth:0,alignItems:'center',justifyContent:'center',gap:3},label:{fontFamily:'PlusJakartaSans_600SemiBold',fontSize:10},selection:{position:'absolute',left:2,top:0,bottom:0,borderRadius:27,borderWidth:1}});
