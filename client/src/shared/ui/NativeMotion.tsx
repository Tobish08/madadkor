import { useColors } from '../lib/theme';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, TouchableOpacity, StyleSheet, type TouchableOpacityProps, type ViewProps } from 'react-native';

export function useReducedMotion(){
 const [reduced,setReduced]=useState(true);
 useEffect(()=>{
  let active=true;
  void AccessibilityInfo.isReduceMotionEnabled().then(value=>{if(active)setReduced(value)});
  const subscription=AccessibilityInfo.addEventListener('reduceMotionChanged',setReduced);
  return ()=>{active=false;subscription.remove()};
 },[]);
 return reduced;
}
export function MotionView(props:ViewProps){
 const reduced=useReducedMotion();
 const [progress]=useState(()=>new Animated.Value(1));
 useEffect(()=>{
  if(reduced){progress.setValue(1);return;}
  progress.setValue(0);
  const animation=Animated.timing(progress,{toValue:1,duration:360,easing:Easing.out(Easing.cubic),useNativeDriver:Platform.OS!=='web'});
  animation.start();return ()=>animation.stop();
 },[progress,reduced]);

 return <Animated.View {...props} style={[props.style,{opacity:progress,transform:[{translateY:progress.interpolate({inputRange:[0,1],outputRange:[14,0]})}]}]}/>;
}
const AnimatedTouch=Animated.createAnimatedComponent(TouchableOpacity);
export function MotionPress({onPressIn,onPressOut,...props}:TouchableOpacityProps){
 const C=useColors();
 const flat=StyleSheet.flatten(props.style)||{};
 const isTab=props.accessibilityRole==='tab';
 const framed=!isTab&&(Boolean(flat.backgroundColor)||Boolean(flat.borderRadius));
 const filled=flat.backgroundColor===C.violet||flat.backgroundColor===C.ink;
 const selected=props.accessibilityState?.selected===true||props.accessibilityState?.checked===true;
 const frame=framed?{borderWidth:1,borderColor:filled?C.buttonEdge:selected?C.violet:C.line,
  borderRadius:flat.borderRadius||14,
  ...(filled ? {
   shadowColor:C.clayShadow,shadowOpacity:.32,shadowRadius:9,shadowOffset:{width:4,height:4},elevation:2,
   boxShadow:`4px 4px 10px ${C.clayShadow}, -4px -4px 10px ${C.clayHighlight}`,
  } : {}),
  ...(props.disabled?{opacity:.45}:{})}:{};
 const reduced=useReducedMotion();
 const [scale]=useState(()=>new Animated.Value(1));
 const animate=(toValue:number)=>{
  scale.stopAnimation();
  if(reduced){scale.setValue(1);return;}
  Animated.spring(scale,{toValue,useNativeDriver:true,stiffness:380,damping:25,mass:.6}).start();
 };
 if(Platform.OS!=='android')return <TouchableOpacity {...props} style={[props.style,frame]} onPressIn={onPressIn} onPressOut={onPressOut}/>;
 return <AnimatedTouch {...props} activeOpacity={.85} style={[props.style,frame,{transform:[{scale}]}]} onPressIn={event=>{animate(.96);onPressIn?.(event)}} onPressOut={event=>{animate(1);onPressOut?.(event)}}/>;
}
