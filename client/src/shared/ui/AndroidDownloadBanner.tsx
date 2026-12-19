import {useState} from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import {MaterialCommunityIcons} from '@expo/vector-icons';
import {downloadAndroid} from '../lib/androidDownload';
import type {Lang} from '../lib/data';
import {useColors} from '../lib/theme';

const copy = {
  en:{title:'Madadkor for Android',download:'Download APK',close:'Dismiss Android download banner'},
  ru:{title:'Madadkor для Android',download:'Скачать APK',close:'Закрыть приглашение скачать приложение'},
  tj:{title:'Madadkor барои Android',download:'Боргирии APK',close:'Пӯшидани огоҳии боргирӣ'},
};

export default function AndroidDownloadBanner({language}:{language:Lang}) {
  const colors = useColors();
  const [visible,setVisible] = useState(true);
  if(!visible)return null;

  const labels=copy[language];

  return (
    <View style={[styles.banner,{backgroundColor:colors.banner,borderColor:colors.bannerEdge}]}>
      <View style={styles.content}>
        <View style={styles.heading}>
          <MaterialCommunityIcons name="android" size={21} color={colors.bannerAccent}/>
          <Text style={[styles.title,{color:colors.bannerInk}]}>{labels.title}</Text>
        </View>
        <Pressable accessibilityRole="link" onPress={downloadAndroid}
          style={[styles.download,{backgroundColor:colors.bannerAccent}]}>
          <Text style={styles.downloadText}>{labels.download}</Text>
        </Pressable>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={labels.close} onPress={()=>setVisible(false)} style={styles.close}>
        <MaterialCommunityIcons name="close" size={20} color={colors.bannerInk}/>
      </Pressable>
    </View>
  );
}

const styles=StyleSheet.create({
  banner:{flexDirection:'row',alignItems:'center',justifyContent:'center',borderBottomWidth:1,paddingHorizontal:12,paddingVertical:5,gap:8},
  content:{flexShrink:1,flexDirection:'row',alignItems:'center',justifyContent:'center',flexWrap:'wrap',columnGap:16,rowGap:6},
  heading:{flexDirection:'row',alignItems:'center',gap:8,flexShrink:1},
  title:{fontFamily:'PlusJakartaSans_700Bold',fontSize:14,flexShrink:1},
  download:{borderRadius:9,paddingHorizontal:12,minHeight:44,justifyContent:'center'},
  downloadText:{color:'#182746',fontFamily:'PlusJakartaSans_700Bold',fontSize:13},
  close:{width:44,height:44,alignItems:'center',justifyContent:'center'},
});
