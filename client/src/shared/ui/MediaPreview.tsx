import {useEffect,useState} from 'react';
import {Image,Modal,View,Text} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import {MotionPress} from './NativeMotion';
import {useVideoPlayer,VideoView} from 'expo-video';
import {useAudioPlayer,useAudioPlayerStatus} from 'expo-audio';
import {supabase} from '../lib/supabase';
import {useColors} from '../lib/theme';
import {IconButton,Skeleton} from './Feedback';
export default function MediaPreview({path,uri,type,expandable=false}:{path?:string|null;uri?:string;type:string;expandable?:boolean}){
 const [viewerOpen,setViewerOpen]=useState(false);
 const C=useColors();const [url,setUrl]=useState(uri),[error,setError]=useState(''),[revision,refresh]=useState(0);
 useEffect(()=>{if(uri)return;if(!path||!supabase)return;let active=true;supabase.storage.from('madadkor-media').createSignedUrl(path,3600).then(({data,error})=>{if(active){if(error)setError('Could not load media');else {setError('');setUrl(data?.signedUrl)}}}).catch(()=>{if(active)setError('Could not load media')});const timer=setTimeout(()=>refresh(v=>v+1),3300000);return()=>{active=false;clearTimeout(timer)}},[path,uri,revision]);
 const resolved=uri||url;
 if(error)return <View style={{flexDirection:'row',alignItems:'center'}}><Text style={{color:C.muted}}>{error}</Text><IconButton icon="reload" label="Retry media" onPress={()=>refresh(v=>v+1)}/></View>;
 if(!resolved)return <Skeleton rows={1}/>;
 const photo=type==='image';
 if(expandable&&(photo||type==='video'))return (
   <>
     <MotionPress accessibilityRole="button" accessibilityLabel={photo?'Open photo':'Open video'} onPress={()=>setViewerOpen(true)}
       style={{height:photo?160:104,overflow:'hidden',backgroundColor:C.paper,borderRadius:12,justifyContent:'center',alignItems:'center'}}>
       {photo ? <Image source={{uri:resolved}} resizeMode="cover" onError={()=>setError('Could not load media')}
         style={{width:'100%',height:'100%'}}/>
       : <MaterialCommunityIcons name="play-circle-outline" size={44} color={C.violet}/>}
     </MotionPress>
     {viewerOpen&&<Modal visible animationType="fade" onRequestClose={()=>setViewerOpen(false)}>
       <SafeAreaView style={{flex:1,backgroundColor:C.ink}}>
         <View style={{alignItems:'flex-end',padding:10,backgroundColor:C.white}}>
           <IconButton bare icon="close" label="Close media viewer" onPress={()=>setViewerOpen(false)}/>
         </View>
         {photo ? <Image accessibilityLabel="Full-size photo" source={{uri:resolved}} resizeMode="contain"
           style={{flex:1,width:'100%',backgroundColor:'#111'}}/>
         : <Video url={resolved} expanded/>}
       </SafeAreaView>
     </Modal>}
   </>
 );
 if(photo)return <Image accessibilityLabel="Attached photo" source={{uri:resolved}} resizeMode="contain" onError={()=>setError('Could not load media')} style={{width:'100%',height:220,borderRadius:14,backgroundColor:C.paper}}/>;
 return type==='video'?<Video url={resolved}/>:<Audio url={resolved}/>;
}
function Video({url,expanded=false}:{url:string;expanded?:boolean}){
 const player=useVideoPlayer(url);
 return <VideoView player={player} nativeControls contentFit="contain" surfaceType="textureView" fullscreenOptions={{enable:true}}
   style={expanded?{flex:1,width:'100%',backgroundColor:'#111'}:{width:'100%',height:220,borderRadius:14}}/>;
}

function Audio({url}:{url:string}){const C=useColors(),player=useAudioPlayer(url),status=useAudioPlayerStatus(player);return <View style={{flexDirection:'row',alignItems:'center',gap:10}}><IconButton label={status.playing?'Pause audio':'Play audio'} icon={status.playing?'pause':'play'} onPress={()=>{if(status.playing)player.pause();else {if(status.didJustFinish)void player.seekTo(0);player.play()}}}/><Text style={{color:C.ink}}>{Math.floor(status.currentTime||0)} / {Math.floor(status.duration||0)}s</Text></View>}
