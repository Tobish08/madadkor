import { useEffect, useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { ActivityIndicator, Animated, Easing, Image, Platform, StyleSheet, View } from 'react-native';
import { useReducedMotion } from './NativeMotion';

const useNativeDriver = Platform.OS !== 'web';
const easeOut = Easing.out(Easing.cubic);

export default function LaunchScreen({ready}:{ready:boolean}) {
  const reducedMotion = useReducedMotion();
  const [visible,setVisible] = useState(true);
  const [introduced,setIntroduced] = useState(false);
  const [intro] = useState(() => new Animated.Value(0));
  const [exit] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!visible || reducedMotion) return;
    const animation = Animated.timing(intro, {
      toValue:1,duration:820,easing:Easing.linear,useNativeDriver,
    });
    animation.start(({finished}) => { if (finished) setIntroduced(true); });
    return () => animation.stop();
  },[intro,reducedMotion,visible]);

  useEffect(() => {
    if (!ready || !visible || (!introduced && !reducedMotion)) return;
    const animation = Animated.timing(exit, {
      toValue:1,duration:reducedMotion?0:280,easing:easeOut,useNativeDriver,
    });
    animation.start(({finished}) => { if (finished) setVisible(false); });
    return () => animation.stop();
  },[exit,introduced,ready,reducedMotion,visible]);

  if (!visible) return null;

  const orbit = reducedMotion ? undefined : {
    opacity:intro.interpolate({inputRange:[0,.34,1],outputRange:[.12,1,1]}),
    transform:[
      {rotate:intro.interpolate({inputRange:[0,1],outputRange:['-54deg','0deg'],easing:easeOut})},
      {scale:intro.interpolate({inputRange:[0,1],outputRange:[.72,1],easing:easeOut})},
    ],
  };
  const compass = reducedMotion ? undefined : {
    opacity:intro.interpolate({inputRange:[0,.14,.58,1],outputRange:[.15,.15,1,1]}),
    transform:[
      {rotate:intro.interpolate({inputRange:[0,.14,.76,1],outputRange:['-32deg','-32deg','3deg','0deg']})},
      {scale:intro.interpolate({inputRange:[0,.14,.72,1],outputRange:[.6,.6,1.06,1]})},
    ],
  };
  const name = reducedMotion ? undefined : {
    opacity:intro.interpolate({inputRange:[0,.43,.92,1],outputRange:[0,0,1,1]}),
    transform:[{translateY:intro.interpolate({inputRange:[0,.43,1],outputRange:[14,14,0]})}],
  };

  return (
    <Animated.View
      nativeID="madadkor-launch"
      accessibilityLabel="Madadkor"
      accessibilityElementsHidden={ready}
      aria-hidden={ready}
      style={[StyleSheet.absoluteFill,styles.surface,{opacity:exit.interpolate({inputRange:[0,1],outputRange:[1,0]})}]}
    >
      <LinearGradient colors={['#10182C','#1D3153','#10182C']} locations={[0,.58,1]} style={StyleSheet.absoluteFill}/>
      <Animated.View style={[styles.content,reducedMotion?undefined:{
        transform:[{scale:exit.interpolate({inputRange:[0,1],outputRange:[1,1.06]})}],
      }]}>
        <View style={styles.dial}>
          <Animated.View nativeID="madadkor-launch-orbit" style={[StyleSheet.absoluteFill,styles.orbit,orbit]}>
            <View style={styles.outerRing}/>
            <View style={styles.innerRing}/>
            <View style={styles.horizontal}/>
            <View style={styles.vertical}/>
            <View style={[styles.tick,styles.north]}/>
            <View style={[styles.tick,styles.east]}/>
            <View style={[styles.tick,styles.south]}/>
            <View style={styles.beacon}/>
          </Animated.View>
          <Animated.View style={[styles.mark,compass]}>
            <Image source={require('../../../assets/favicon.png')} accessible={false} style={styles.image}/>
          </Animated.View>
        </View>
        <Animated.Text nativeID="madadkor-launch-wordmark" style={[styles.wordmark,name]}>
          madadkor
        </Animated.Text>
        {!ready&&<View style={styles.progress}><ActivityIndicator animating={!reducedMotion} color="#FFD18D"/></View>}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  surface:{alignItems:'center',justifyContent:'center',backgroundColor:'#10182C'},
  content:{alignItems:'center'},
  dial:{width:184,height:184,alignItems:'center',justifyContent:'center'},
  orbit:{alignItems:'center',justifyContent:'center'},
  outerRing:{position:'absolute',width:176,height:176,borderRadius:88,borderWidth:1,borderColor:'#86ACEE66'},
  innerRing:{position:'absolute',width:140,height:140,borderRadius:70,borderWidth:1,borderColor:'#86ACEE40'},
  horizontal:{position:'absolute',width:176,height:1,backgroundColor:'#86ACEE32'},
  vertical:{position:'absolute',width:1,height:176,backgroundColor:'#86ACEE32'},
  tick:{position:'absolute',backgroundColor:'#9DB9E8',borderRadius:2},
  north:{top:1,width:2,height:7},
  east:{right:1,width:7,height:2},
  south:{bottom:1,width:2,height:7},
  beacon:{position:'absolute',left:0,width:9,height:9,borderRadius:5,backgroundColor:'#FFD18D'},
  mark:{width:88,height:88,borderRadius:25,borderWidth:1,borderColor:'#FFD18D65',backgroundColor:'#182746',alignItems:'center',justifyContent:'center'},
  image:{width:74,height:74},
  wordmark:{fontFamily:'PlusJakartaSans_800ExtraBold',color:'#FCFAF5',fontSize:36,letterSpacing:-1.8,marginTop:14},
  progress:{position:'absolute',bottom:-37},
});
