import {Component,type ReactNode} from 'react';
import {Text,View,Pressable} from 'react-native';
/** Recover a rendering failure without terminating the signed-in app. */
export default class AppBoundary extends Component<{children:ReactNode},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true}}
 render(){return this.state.failed?<View style={{flex:1,justifyContent:'center',alignItems:'center',padding:24,gap:18,backgroundColor:'#F5F2ED'}}><Text style={{fontSize:22,color:'#18243C'}}>Madadkor</Text><Text style={{fontSize:16,textAlign:'center',color:'#18243C'}}>This screen could not open. Tap Retry to try again.</Text><Pressable accessibilityRole="button" onPress={()=>this.setState({failed:false})} style={{padding:18,borderRadius:14,backgroundColor:'#206550'}}><Text style={{color:'white'}}>↻ Retry / Повторить / Такрор</Text></Pressable></View>:this.props.children}
}
