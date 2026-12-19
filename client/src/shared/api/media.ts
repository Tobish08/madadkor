import {Platform} from 'react-native';
import * as Picker from 'expo-image-picker';
import * as Manipulator from 'expo-image-manipulator';
import {File} from 'expo-file-system';
import {randomUUID} from 'expo-crypto';
import {supabase} from '../lib/supabase';
export type Attachment={uri:string;type:'image'|'video'|'audio';mime:string};
export async function chooseMedia():Promise<Attachment|null>{
 const r=await Picker.launchImageLibraryAsync({mediaTypes:['images','videos'],quality:.8});if(r.canceled)return null;
 const a=r.assets[0];if(a.fileSize&&a.fileSize>20*1024*1024)throw Error('Choose a file smaller than 20 MB.');
 if(a.type==='video')return {uri:a.uri,type:'video',mime:a.mimeType||'video/mp4'};
 const image=await Manipulator.manipulateAsync(a.uri,[{resize:{width:Math.min(a.width||1280,1280)}}],{compress:.8,format:Manipulator.SaveFormat.JPEG});
 return {uri:image.uri,type:'image',mime:'image/jpeg'};
}
export async function uploadMedia(userId:string,target:string,media:Attachment){
 if(!supabase)throw Error('Sign in to upload.');
 const bytes=Platform.OS==='web'?await (await fetch(media.uri)).arrayBuffer():await new File(media.uri).arrayBuffer();
 if(!bytes.byteLength||bytes.byteLength>20*1024*1024)throw Error('Choose a non-empty file smaller than 20 MB.');
 const mime=media.mime.split(';')[0];const extension=({'image/jpeg':'jpg','video/quicktime':'mov','audio/mp4':'m4a','audio/m4a':'m4a'} as Record<string,string>)[mime]||mime.split('/')[1];
 const path=`${userId}/${target}/${randomUUID()}.${extension}`;
 const {error}=await supabase.storage.from('madadkor-media').upload(path,bytes,{contentType:mime});if(error)throw error;return path;
}
export async function removeMedia(path:string){if(supabase)await supabase.storage.from('madadkor-media').remove([path]);}
