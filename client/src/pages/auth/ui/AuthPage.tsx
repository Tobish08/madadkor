import TextInput from '../../../shared/ui/Input';
import { MotionPress as TouchableOpacity, MotionView } from '../../../shared/ui/NativeMotion';
import ThemeSwitch from '../../../shared/ui/ThemeSwitch';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Logo from '../../../shared/ui/Logo';
import { useState } from 'react';
import { ImageBackground, Keyboard, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useColors } from '../../../shared/lib/theme';
import { type Lang, value } from '../../../shared/lib/data';
import { isSupabaseConfigured } from '../../../shared/lib/supabase';
import { resetPassword, signInWithEmail, signInWithProvider, signUpWithEmail } from '../../../entities/session';

const font = 'PlusJakartaSans_400Regular';
const semibold = 'PlusJakartaSans_600SemiBold';
const bold = 'PlusJakartaSans_700Bold';
const heavy = 'PlusJakartaSans_800ExtraBold';

type Props = { language: Lang; onLanguage:(lang:Lang)=>void; onGuest: () => void; onMessage: (message: string) => void };
export default function AuthScreen({ language, onLanguage, onGuest, onMessage }: Props) {
 const C = useColors();
 const styles = make_styles(C);

  const [mode, setMode] = useState<'login'|'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');
  const [resetting,setResetting]=useState(false);
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  const t = language;
  const submit = async () => {
    setNotice('');
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setNotice(language==='ru'?'Введите корректный адрес электронной почты.':language==='en'?'Enter a valid email address.':'Суроғаи дурусти почтаи электрониро ворид кунед.');
    if (mode === 'signup' && password.length < 8) return setNotice(language==='ru'?'Пароль должен содержать не менее 8 символов.':language==='en'?'Use at least 8 characters for your password.':'Рамз бояд камаш 8 аломат дошта бошад.');
    Keyboard.dismiss();
    setLoading(true);
    try {
    const result = mode === 'signup' ? await signUpWithEmail(email,password) : await signInWithEmail(email,password);
    setLoading(false);
    if (result.error) setNotice(result.error);
    else if (result.confirmationRequired){setMode('login');setNotice(language==='ru'?'Откройте письмо и подтвердите аккаунт. Затем вернитесь сюда и нажмите «Продолжить».':language==='en'?'Confirm your account using the email, then return here and press Continue.':'Ҳисобро аз почта тасдиқ кунед, баъд ба барнома баргашта «Идома»-ро пахш кунед.');}
    } catch(error){setNotice(error instanceof Error?error.message:'Sign-in failed. Try again.')} finally {setLoading(false)}
  };
  const provider = async (name: 'google') => {
    setNotice(''); setLoading(true);
    try {
    const result = await signInWithProvider(name);
    setLoading(false);
    if (result.error) setNotice(result.error);
    } catch(error){setNotice(error instanceof Error?error.message:'Sign-in failed. Try again.')} finally {setLoading(false)}
  };
  const resetCopy={
    en:{action:'Forgot password?',email:'Enter a valid email address first.',sending:'Sending reset link…',sent:'Check your inbox and spam folder. Open the reset link in this browser.',failed:'Could not send the reset email. Try again.'},
    ru:{action:'Забыли пароль?',email:'Сначала введите корректный адрес почты.',sending:'Отправляем ссылку…',sent:'Проверьте входящие и спам. Откройте ссылку в этом браузере.',failed:'Не удалось отправить письмо. Попробуйте ещё раз.'},
    tj:{action:'Рамзро фаромӯш кардед?',email:'Аввал суроғаи дурусти почтаро ворид кунед.',sending:'Пайванд фиристода мешавад…',sent:'Почта ва ҷузвдони спамро санҷед. Пайвандро дар ҳамин браузер кушоед.',failed:'Паём фиристода нашуд. Аз нав кӯшиш кунед.'},
  }[language];
  const requestReset=async()=>{
    if(resetting||loading)return;
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())){
      setNotice(resetCopy.email);
      return;
    }
    setNotice('');
    setResetting(true);
    try{
      const result=await resetPassword(email);
      setNotice(result.error??resetCopy.sent);
    }catch{
      setNotice(resetCopy.failed);
    }finally{
      setResetting(false);
    }
  };
  const languages = (
    <View style={styles.languages}>
      {(['tj','ru','en'] as Lang[]).map(lang=>(
        <TouchableOpacity key={lang} accessibilityRole="button" accessibilityState={{selected:language===lang}} style={[styles.languageOption,language===lang&&styles.languageActive]} onPress={()=>onLanguage(lang)}>
          <Text style={[styles.languageText,language===lang&&styles.languageTextActive]}>{lang.toUpperCase()}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
  const introKicker = {
    en: 'SAFER WORK MIGRATION',
    ru: 'БЕЗОПАСНЫЙ МАРШРУТ ДЛЯ РАБОТЫ',
    tj: 'САФАРИ БЕХАТАР БАРОИ КОР',
  }[t];
  const journeyLabels = {
    en: ['Plan', 'Check', 'Get help'],
    ru: ['План', 'Проверить', 'Помощь'],
    tj: ['Нақша', 'Санҷиш', 'Ёрӣ'],
  }[t];
  const panel = (
    <View nativeID="auth-panel" style={[styles.formCard, wide && styles.formCardWide]}>
      <Text role="heading" aria-level={1} style={styles.formTitle}>{value(mode,t)}</Text>
      <View style={styles.socialRow}>
        <TouchableOpacity accessibilityRole="button" disabled={loading} onPress={()=>provider('google')} style={styles.socialButton}><Text aria-hidden style={styles.googleG}>G</Text><Text style={styles.socialText}>{({en:'Continue with Google',ru:'Войти через Google',tj:'Ворид шудан бо Google'})[t]}</Text></TouchableOpacity>
      </View>
      <View style={styles.dividerRow}><View style={styles.divider}/><Text style={styles.orText}>{value('or',t)}</Text><View style={styles.divider}/></View>
      <Field label={value('email',t)} value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" />
      <Field label={value('password',t)} value={password} onChangeText={setPassword} placeholder="••••••••" secureTextEntry autoCapitalize="none" />
      {mode==='login'&&<TouchableOpacity style={styles.forgot} disabled={resetting||loading} onPress={requestReset}>
        <Text style={styles.forgotText}>{resetting?resetCopy.sending:resetCopy.action}</Text>
      </TouchableOpacity>}
      {notice!==''&&<Text accessibilityRole="alert" style={styles.notice}>{notice}</Text>}
      <TouchableOpacity onPress={submit} disabled={loading||!isSupabaseConfigured} style={[styles.primaryButton,(!isSupabaseConfigured||loading)&&styles.disabledButton]}><Text style={styles.primaryText}>{loading?(language==='en'?'Please wait…':language==='ru'?'Подождите…':'Лутфан, интизор шавед…'):value(mode,t)}</Text></TouchableOpacity>
      {!isSupabaseConfigured&&<Text style={styles.configNote}>{({en:'Sign-in is unavailable right now.',ru:'Вход сейчас недоступен.',tj:'Воридшавӣ ҳоло дастрас нест.'})[t]}</Text>}
      <TouchableOpacity accessibilityRole="button" disabled={loading||resetting} style={styles.modeLink} onPress={()=>{setMode(mode==='login'?'signup':'login');setNotice('')}}>
        <Text style={styles.modeText}>{value(mode==='login'?'signup':'login',t)}</Text>
      </TouchableOpacity>
    </View>
  );
  return (
    <View style={styles.scene}>
      <ImageBackground source={require('../../../../assets/madadkor-landscape.png')} resizeMode="cover" style={StyleSheet.absoluteFill}/>
      <LinearGradient pointerEvents="none" colors={['rgba(10,18,24,0.52)','rgba(12,24,23,0.82)','rgba(10,18,24,0.84)']}
        start={{x:.5,y:0}} end={{x:.5,y:1}} style={StyleSheet.absoluteFill}/>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
      <MotionView style={[styles.frame,wide&&styles.frameWide]}>
        <View style={styles.header}><Logo compact={width<360}/><View style={styles.preferences}>{languages}<ThemeSwitch/></View></View>
        <View style={[styles.authBody,wide&&styles.authBodyWide]}>
          <View style={[styles.intro,wide?styles.introWide:styles.introMobile]}>
            {!wide&&<>
              <ImageBackground source={require('../../../../assets/madadkor-landscape.png')} resizeMode="cover"
                imageStyle={styles.introImage} style={StyleSheet.absoluteFill}/>
              <LinearGradient pointerEvents="none" colors={['rgba(12,21,26,0.2)','rgba(12,24,23,0.76)']}
                start={{x:.5,y:0}} end={{x:.5,y:1}} style={StyleSheet.absoluteFill}/>
            </>}
            <View style={styles.introIcon}>
              <MaterialCommunityIcons name="compass-rose" size={28} color={C.bannerAccent}/>
            </View>
            <View style={styles.introCopy}>
              <Text style={styles.introKicker}>{introKicker}</Text>
              <Text style={[styles.introTitle,styles.introTitleWide]}>{value('greeting',t)}</Text>
              <Text style={[styles.introText,styles.introTextWide]}>{value('plannerIntro',t)}</Text>
              <View style={styles.journeyTags}>{journeyLabels.map(label=><Text key={label} style={styles.journeyTag}>{label}</Text>)}</View>
            </View>
          </View>
          <View style={[styles.authColumn,wide&&styles.authColumnWide]}>
            {panel}
            <TouchableOpacity accessibilityRole="button" onPress={onGuest} style={styles.guestButton}>
              <Text style={styles.guestText}>{({en:'Continue as guest',ru:'Продолжить как гость',tj:'Ҳамчун меҳмон идома диҳед'})[t]}</Text>
              <MaterialCommunityIcons name="arrow-right" size={18} color={C.violet}/>
            </TouchableOpacity>
          </View>
        </View>
      </MotionView>
      </ScrollView>
    </View>
  );
}

function Field({label,value,onChangeText,placeholder,secureTextEntry,autoCapitalize,keyboardType}:{label:string;value:string;onChangeText:(v:string)=>void;placeholder:string;secureTextEntry?:boolean;autoCapitalize?:'none'|'sentences';keyboardType?:'email-address'}) {
 const C = useColors();
 const styles = make_styles(C);

  return <View style={styles.fieldWrap}><Text style={styles.label}>{label}</Text><TextInput accessibilityLabel={label} style={styles.input} value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={C.muted} secureTextEntry={secureTextEntry} autoCapitalize={autoCapitalize} keyboardType={keyboardType} autoCorrect={false} /></View>;
}

const make_styles = (C: ReturnType<typeof useColors>) => StyleSheet.create({
  scene:{flex:1,backgroundColor:'#111B1A',overflow:'hidden'},
  scroll:{flex:1,backgroundColor:'transparent'},
  scrollContent:{flexGrow:1,minHeight:'100%',paddingHorizontal:20,paddingVertical:24,justifyContent:'center',alignItems:'center'},
  frame:{width:'100%',maxWidth:460,gap:20},
  header:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8,backgroundColor:C.white,borderWidth:1,borderColor:C.line,borderRadius:18,paddingHorizontal:12,paddingVertical:8},
  preferences:{flexDirection:'row',alignItems:'center',gap:8},
  languages:{flexDirection:'row',gap:2,backgroundColor:C.white,padding:3,borderRadius:12,borderWidth:1,borderColor:C.line},
  languageOption:{minWidth:36,minHeight:44,alignItems:'center',justifyContent:'center',borderRadius:8},
  languageActive:{backgroundColor:C.violetLight},
  languageText:{color:C.muted,fontFamily:bold,fontSize:12},
  languageTextActive:{color:C.violet},
  authBody:{gap:12},
  authBodyWide:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:56},
  intro:{position:'relative',overflow:'hidden',borderRadius:24,borderWidth:1,borderColor:'rgba(255,255,255,0.16)',flexDirection:'column',alignItems:'flex-start',justifyContent:'center',gap:18,padding:20,backgroundColor:C.banner},
  introWide:{flex:1,minWidth:0,minHeight:430,padding:30,gap:24,borderWidth:0,borderRadius:0,backgroundColor:'transparent'},
  introMobile:{minHeight:208},
  introImage:{borderRadius:24},
  introIcon:{
    width:54,height:54,borderRadius:18,backgroundColor:'rgba(237,218,180,0.15)',borderWidth:1,borderColor:'rgba(237,218,180,0.28)',
    alignItems:'center',justifyContent:'center',
  },
  introCopy:{flex:1,minWidth:0,gap:10,zIndex:1},
  introKicker:{color:C.bannerAccent,fontFamily:bold,fontSize:11,letterSpacing:1.6},
  introTitle:{color:'#F4F2E9',fontFamily:heavy,fontSize:25,lineHeight:32,letterSpacing:-.4},
  introTitleWide:{fontSize:42,lineHeight:50,maxWidth:540},
  introText:{color:'#D3DBD2',fontFamily:font,fontSize:14,lineHeight:20},
  introTextWide:{fontSize:17,lineHeight:27,maxWidth:500},
  journeyTags:{flexDirection:'row',flexWrap:'wrap',gap:8,marginTop:3},
  journeyTag:{color:'#F4F2E9',fontFamily:semibold,fontSize:12,borderWidth:1,borderColor:'rgba(255,255,255,0.25)',backgroundColor:'rgba(14,25,26,0.38)',borderRadius:99,paddingHorizontal:13,paddingVertical:8,overflow:'hidden'},
  authColumn:{minWidth:0},
  authColumnWide:{width:420,maxWidth:'100%'},
  formCard:{backgroundColor:C.white,borderRadius:22,padding:18,borderWidth:1,borderColor:C.line,boxShadow:'0px 24px 60px rgba(0,0,0,0.28)'},
  formCardWide:{padding:26},
  modeLink:{minHeight:44,alignItems:'center',justifyContent:'center',marginTop:8},
  modeText:{color:C.violet,fontFamily:semibold,fontSize:14,textAlign:'center'},
  formTitle:{color:C.ink,fontFamily:heavy,fontSize:28,lineHeight:36,letterSpacing:-.6,marginBottom:14},
  socialRow:{flexDirection:'row'},
  socialButton:{flex:1,minHeight:46,borderRadius:12,borderWidth:1,borderColor:C.line,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8},
  googleG:{color:C.violet,fontFamily:heavy,fontSize:20},
  socialText:{color:C.ink,fontFamily:semibold,fontSize:14},
  dividerRow:{flexDirection:'row',alignItems:'center',gap:10,marginVertical:14},
  divider:{flex:1,height:1,backgroundColor:C.line},
  orText:{color:C.muted,fontFamily:semibold,fontSize:13},
  fieldWrap:{marginBottom:12},
  label:{color:C.ink,fontFamily:semibold,fontSize:14,marginBottom:6},
  input:{minHeight:48},
  forgot:{alignSelf:'flex-end',minHeight:44,justifyContent:'center',marginBottom:4},
  forgotText:{color:C.violet,fontFamily:semibold,fontSize:14},
  notice:{backgroundColor:C.dangerSurface,color:C.danger,padding:12,borderRadius:10,fontFamily:semibold,fontSize:14,lineHeight:20,marginBottom:10},
  primaryButton:{minHeight:48,borderRadius:12,backgroundColor:C.violet,borderWidth:1,borderColor:C.buttonEdge,alignItems:'center',justifyContent:'center'},
  disabledButton:{opacity:.5},
  primaryText:{color:C.onAccent,fontFamily:bold,fontSize:15},
  configNote:{fontFamily:font,color:C.muted,fontSize:14,lineHeight:20,marginTop:8,textAlign:'center'},
  guestButton:{alignSelf:'center',paddingHorizontal:18,paddingVertical:12,marginTop:8,borderRadius:99,borderWidth:1,borderColor:'rgba(255,255,255,0.22)',backgroundColor:'rgba(16,28,30,0.76)',flexDirection:'row',alignItems:'center',gap:8},
  guestText:{fontFamily:semibold,fontSize:14,color:'#F4F2E9'},
  frameWide:{maxWidth:1180,gap:24},
});
