import TextInput from '../../../shared/ui/Input';
import { MotionPress as TouchableOpacity, MotionView } from '../../../shared/ui/NativeMotion';
import ThemeSwitch from '../../../shared/ui/ThemeSwitch';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Keyboard, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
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
  const heroCopy={
    en:{welcome:'Welcome back',continue:'Sign in to continue',signup:'Create an account to plan your next step.'},
    ru:{welcome:'С возвращением',continue:'Войдите, чтобы продолжить',signup:'Создайте аккаунт, чтобы спланировать следующий шаг.'},
    tj:{welcome:'Хуш омадед',continue:'Барои идома ворид шавед',signup:'Барои нақшаи қадами нав ҳисоб созед.'},
  }[t];
  const heroTitle=mode==='login'?heroCopy.welcome:value('signup',t);
  const heroSubtitle=mode==='login'?heroCopy.continue:heroCopy.signup;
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
  const panel = (
    <View nativeID="auth-panel" style={[styles.formCard, wide && styles.formCardWide]}>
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
      <TouchableOpacity accessibilityRole="button" onPress={submit} disabled={loading||!isSupabaseConfigured} style={[styles.primaryButton,(!isSupabaseConfigured||loading)&&styles.disabledButton]}>
        <LinearGradient pointerEvents="none" colors={[C.violet,C.buttonEdge]} start={{x:0,y:0}} end={{x:1,y:0}} style={styles.primaryGradient}/>
        <View style={styles.primaryContents}><Text style={styles.primaryText}>{loading?(language==='en'?'Please wait…':language==='ru'?'Подождите…':'Лутфан, интизор шавед…'):value(mode,t)}</Text><MaterialCommunityIcons name="arrow-right" size={20} color={C.onAccent}/></View>
      </TouchableOpacity>
      {!isSupabaseConfigured&&<Text style={styles.configNote}>{({en:'Sign-in is unavailable right now.',ru:'Вход сейчас недоступен.',tj:'Воридшавӣ ҳоло дастрас нест.'})[t]}</Text>}
      <TouchableOpacity accessibilityRole="button" disabled={loading||resetting} style={styles.modeLink} onPress={()=>{setMode(mode==='login'?'signup':'login');setNotice('')}}>
        <Text style={styles.modeText}>{value(mode==='login'?'signup':'login',t)}</Text>
      </TouchableOpacity>
    </View>
  );
  return (
    <View style={styles.root}>
      <LinearGradient pointerEvents="none" colors={[C.paper,C.violetLight,C.white]} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>
      <View pointerEvents="none" style={[styles.glowOrb,styles.glowTop]}/>
      <View pointerEvents="none" style={[styles.glowOrb,styles.glowBottom]}/>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <MotionView style={[styles.frame,wide&&styles.frameWide]}>
          <View style={styles.header}><View style={styles.headerSpacer}/><View style={styles.preferences}>{languages}<ThemeSwitch/></View></View>
          <View style={[styles.authBody,wide&&styles.authBodyWide]}>
            {wide&&<View style={styles.intro}>
              <View style={styles.heroMarkWide}>
                <View style={styles.heroHalo}/>
                <LinearGradient colors={[C.violet,C.banner]} start={{x:0,y:0}} end={{x:1,y:1}} style={styles.heroIconWide}>
                  <MaterialCommunityIcons name="compass-rose" size={68} color={C.bannerAccent}/>
                </LinearGradient>
              </View>
              <Text style={styles.heroBrand}>MADADKOR</Text>
              <Text role="heading" aria-level={1} style={styles.introTitle}>{heroTitle}</Text>
              <Text style={styles.introText}>{heroSubtitle}</Text>
            </View>}
            <View style={[styles.authColumn,wide&&styles.authColumnWide]}>
              {!wide&&<View style={styles.mobileHero}>
                <View style={styles.heroMark}>
                  <View style={styles.heroHalo}/>
                  <LinearGradient colors={[C.violet,C.banner]} start={{x:0,y:0}} end={{x:1,y:1}} style={styles.heroIcon}>
                    <MaterialCommunityIcons name="compass-rose" size={49} color={C.bannerAccent}/>
                  </LinearGradient>
                </View>
                <Text style={styles.heroBrand}>MADADKOR</Text>
                <Text role="heading" aria-level={1} style={styles.mobileTitle}>{heroTitle}</Text>
                <Text style={styles.mobileSubtitle}>{heroSubtitle}</Text>
              </View>}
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
  root:{flex:1,backgroundColor:C.paper,overflow:'hidden'},
  glowOrb:{position:'absolute',borderRadius:999,backgroundColor:C.violetLight},
  glowTop:{width:260,height:260,top:-105,right:-110,opacity:.58},
  glowBottom:{width:320,height:320,bottom:-180,left:-155,opacity:.45},
  scroll:{flex:1,backgroundColor:'transparent'},
  scrollContent:{flexGrow:1,paddingHorizontal:20,paddingVertical:24,justifyContent:'center',alignItems:'center'},
  frame:{width:'100%',maxWidth:480,gap:24},
  frameWide:{maxWidth:480,gap:18},
  header:{flexDirection:'row',alignItems:'center',justifyContent:'flex-end',gap:8},
  headerSpacer:{flex:1},
  preferences:{flexDirection:'row',alignItems:'center',gap:9},
  languages:{flexDirection:'row',gap:2,backgroundColor:C.white,padding:3,borderRadius:14,borderWidth:1,borderColor:C.line,shadowColor:'#3470D8',shadowOpacity:.08,shadowRadius:10,shadowOffset:{width:0,height:4},elevation:1},
  languageOption:{minWidth:34,minHeight:38,alignItems:'center',justifyContent:'center',borderRadius:10},
  languageActive:{backgroundColor:C.violetLight},
  languageText:{color:C.muted,fontFamily:bold,fontSize:12},
  languageTextActive:{color:C.violet},
  authBody:{gap:18},
  authBodyWide:{flexDirection:'column',alignItems:'center',justifyContent:'center',gap:12},
  intro:{width:'100%',maxWidth:460,alignItems:'center',gap:8,paddingHorizontal:18},
  heroMark:{width:118,height:118,alignItems:'center',justifyContent:'center',marginBottom:2},
  heroMarkWide:{width:142,height:142,alignItems:'center',justifyContent:'center',marginBottom:2},
  heroHalo:{position:'absolute',width:'100%',height:'100%',borderRadius:999,backgroundColor:C.white,borderWidth:1,borderColor:C.line,shadowColor:C.violet,shadowOpacity:.2,shadowRadius:24,shadowOffset:{width:0,height:10},elevation:5},
  heroIcon:{width:78,height:78,borderRadius:29,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:C.line,shadowColor:C.violet,shadowOpacity:.28,shadowRadius:18,shadowOffset:{width:0,height:8},elevation:5},
  heroIconWide:{width:96,height:96,borderRadius:36,alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:C.line,shadowColor:C.violet,shadowOpacity:.28,shadowRadius:22,shadowOffset:{width:0,height:10},elevation:6},
  heroBrand:{color:C.violet,fontFamily:bold,fontSize:11,letterSpacing:3,marginTop:1},
  mobileHero:{alignItems:'center',gap:5,marginBottom:5},
  mobileTitle:{color:C.ink,fontFamily:heavy,fontSize:29,lineHeight:36,letterSpacing:-.9,textAlign:'center',marginTop:1},
  mobileSubtitle:{color:C.muted,fontFamily:semibold,fontSize:12,letterSpacing:2,textAlign:'center',textTransform:'uppercase',marginTop:1},
  introTitle:{color:C.ink,fontFamily:heavy,fontSize:36,lineHeight:44,letterSpacing:-1.2,textAlign:'center',marginTop:4},
  introText:{color:C.inkSoft,fontFamily:font,fontSize:16,lineHeight:25,textAlign:'center',maxWidth:390},
  authColumn:{minWidth:0,width:'100%',maxWidth:460,alignSelf:'center'},
  authColumnWide:{width:'100%',maxWidth:460,flexGrow:0,flexShrink:0},
  formCard:{backgroundColor:C.white,borderRadius:27,padding:22,borderWidth:1.5,borderColor:C.line,shadowColor:'#235FD3',shadowOpacity:.14,shadowRadius:28,shadowOffset:{width:0,height:14},elevation:5,boxShadow:'0px 18px 48px rgba(37,99,235,0.15)'},
  formCardWide:{padding:28},
  modeLink:{minHeight:44,alignItems:'center',justifyContent:'center',marginTop:8},
  modeText:{color:C.violet,fontFamily:semibold,fontSize:14,textAlign:'center'},
  socialRow:{flexDirection:'row'},
  socialButton:{flex:1,minHeight:52,borderRadius:16,borderWidth:1,borderColor:C.line,backgroundColor:C.white,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:9,shadowColor:'#235FD3',shadowOpacity:.08,shadowRadius:12,shadowOffset:{width:0,height:5},elevation:2},
  googleG:{color:C.violet,fontFamily:heavy,fontSize:20},
  socialText:{color:C.ink,fontFamily:semibold,fontSize:14},
  dividerRow:{flexDirection:'row',alignItems:'center',gap:12,marginVertical:15},
  divider:{flex:1,height:1,backgroundColor:C.line},
  orText:{color:C.muted,fontFamily:semibold,fontSize:13},
  fieldWrap:{marginBottom:13},
  label:{color:C.inkSoft,fontFamily:semibold,fontSize:13,marginBottom:7},
  input:{minHeight:48},
  forgot:{alignSelf:'flex-end',minHeight:42,justifyContent:'center',marginBottom:4},
  forgotText:{color:C.violet,fontFamily:semibold,fontSize:14},
  notice:{backgroundColor:C.dangerSurface,color:C.danger,padding:13,borderRadius:14,fontFamily:semibold,fontSize:14,lineHeight:20,marginBottom:10},
  primaryButton:{minHeight:56,borderRadius:17,backgroundColor:C.violet,borderWidth:1,borderColor:C.buttonEdge,alignItems:'center',justifyContent:'center',overflow:'hidden',shadowColor:C.violet,shadowOpacity:.26,shadowRadius:14,shadowOffset:{width:0,height:7},elevation:4,boxShadow:'0px 9px 22px rgba(37,99,235,0.26)'},
  primaryGradient:{...StyleSheet.absoluteFill},
  primaryContents:{width:'100%',minHeight:56,flexDirection:'row',alignItems:'center',justifyContent:'center',paddingHorizontal:18},
  disabledButton:{opacity:.5},
  primaryText:{flex:1,color:C.onAccent,fontFamily:bold,fontSize:16,textAlign:'center',marginLeft:20},
  configNote:{fontFamily:font,color:C.muted,fontSize:14,lineHeight:20,marginTop:8,textAlign:'center'},
  guestButton:{alignSelf:'center',paddingHorizontal:16,paddingVertical:13,flexDirection:'row',alignItems:'center',gap:8,borderRadius:15},
  guestText:{fontFamily:semibold,fontSize:14,color:C.violet},
});
