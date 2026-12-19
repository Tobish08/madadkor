import TextInput from '../../../shared/ui/Input';
import { MotionPress as TouchableOpacity, MotionView } from '../../../shared/ui/NativeMotion';
import ThemeSwitch from '../../../shared/ui/ThemeSwitch';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Logo from '../../../shared/ui/Logo';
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
      <View style={styles.modeSwitch}>
        {(['login','signup'] as const).map(item=>(
          <TouchableOpacity key={item} accessibilityRole="button" accessibilityState={{selected:mode===item}} style={[styles.modeItem,mode===item&&styles.modeItemActive]} onPress={()=>{setMode(item);setNotice('')}}>
            <Text style={[styles.modeText,mode===item&&styles.modeTextActive]}>{value(item,t)}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <Text role="heading" aria-level={1} style={styles.formTitle}>{value(mode==='signup'?'welcome':'login',t)}</Text>
      <View style={styles.socialRow}>
        <TouchableOpacity disabled={loading} onPress={()=>provider('google')} style={styles.socialButton}><Text style={styles.googleG}>G</Text><Text style={styles.socialText}>Google</Text></TouchableOpacity>
      </View>
      <View style={styles.dividerRow}><View style={styles.divider}/><Text style={styles.orText}>{value('or',t)}</Text><View style={styles.divider}/></View>
      <Field label={value('email',t)} value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" />
      <Field label={value('password',t)} value={password} onChangeText={setPassword} placeholder="••••••••" secureTextEntry autoCapitalize="none" />
      {mode==='login'&&<TouchableOpacity style={styles.forgot} disabled={resetting||loading} onPress={requestReset}>
        <Text style={styles.forgotText}>{resetting?resetCopy.sending:resetCopy.action}</Text>
      </TouchableOpacity>}
      {notice!==''&&<Text accessibilityRole="alert" style={styles.notice}>{notice}</Text>}
      <TouchableOpacity onPress={submit} disabled={loading||!isSupabaseConfigured} style={[styles.primaryButton,(!isSupabaseConfigured||loading)&&styles.disabledButton]}><Text style={styles.primaryText}>{loading?(language==='en'?'Please wait…':language==='ru'?'Подождите…':'Лутфан, интизор шавед…'):value('continue',t)} <Text style={styles.arrow}>→</Text></Text></TouchableOpacity>
      {!isSupabaseConfigured&&<Text style={styles.configNote}>{language==='ru'?'Добавьте параметры проекта Supabase в client/.env.local, чтобы включить вход.':language==='en'?'Add your Supabase project settings to client/.env.local to enable sign-in.':'Барои фаъол кардани воридшавӣ, танзимоти Supabase-ро дар client/.env.local гузоред.'}</Text>}

    </View>
  );
  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
      <MotionView style={styles.frame}>
        <View style={styles.header}><Logo compact={width<360}/><View style={styles.preferences}>{languages}<ThemeSwitch/></View></View>
        <View style={styles.authBody}>
          {wide&&<View style={styles.intro}>
            <View style={styles.introIcon}>
              <MaterialCommunityIcons name="compass-rose" size={28} color={C.bannerAccent}/>
            </View>
            <View style={styles.introCopy}>
              <Text style={styles.introTitle}>{value('greeting',t)}</Text>
              <Text style={styles.introText}>{value('plannerIntro',t)}</Text>
            </View>
          </View>}
          <View style={styles.authColumn}>
            {panel}
            <TouchableOpacity accessibilityRole="button" onPress={onGuest} style={styles.guestButton}>
              <Text style={styles.guestText}>{({en:'Continue as guest',ru:'Продолжить как гость',tj:'Ҳамчун меҳмон идома диҳед'})[t]}</Text>
              <MaterialCommunityIcons name="arrow-right" size={18} color={C.violet}/>
            </TouchableOpacity>
          </View>
        </View>
      </MotionView>
    </ScrollView>
  );
}

function Field({label,value,onChangeText,placeholder,secureTextEntry,autoCapitalize,keyboardType}:{label:string;value:string;onChangeText:(v:string)=>void;placeholder:string;secureTextEntry?:boolean;autoCapitalize?:'none'|'sentences';keyboardType?:'email-address'}) {
 const C = useColors();
 const styles = make_styles(C);

  return <View style={styles.fieldWrap}><Text style={styles.label}>{label}</Text><TextInput accessibilityLabel={label} style={styles.input} value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={C.muted} secureTextEntry={secureTextEntry} autoCapitalize={autoCapitalize} keyboardType={keyboardType} autoCorrect={false} /></View>;
}

const make_styles = (C: ReturnType<typeof useColors>) => StyleSheet.create({
  scroll:{flex:1,backgroundColor:C.paper},
  scrollContent:{flexGrow:1,paddingHorizontal:16,paddingVertical:24,justifyContent:'center',alignItems:'center'},
  frame:{width:'100%',maxWidth:460,gap:16},
  header:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8},
  preferences:{flexDirection:'row',alignItems:'center',gap:8},
  languages:{flexDirection:'row',gap:2,backgroundColor:C.white,padding:3,borderRadius:12,borderWidth:1,borderColor:C.line},
  languageOption:{minWidth:34,minHeight:34,alignItems:'center',justifyContent:'center',borderRadius:8},
  languageActive:{backgroundColor:C.violetLight},
  languageText:{color:C.muted,fontFamily:bold,fontSize:12},
  languageTextActive:{color:C.violet},
  authBody:{gap:12},
  intro:{
    backgroundColor:C.banner,borderColor:C.bannerEdge,borderWidth:1,borderRadius:20,
    flexDirection:'row',alignItems:'flex-start',gap:14,padding:18,
  },
  introIcon:{
    width:44,height:44,borderRadius:12,backgroundColor:C.bannerEdge,
    alignItems:'center',justifyContent:'center',
  },
  introCopy:{flex:1,minWidth:0,gap:4},
  introTitle:{color:C.bannerInk,fontFamily:heavy,fontSize:22,lineHeight:28,letterSpacing:-.4},
  introText:{color:C.bannerMuted,fontFamily:font,fontSize:14,lineHeight:20},
  authColumn:{minWidth:0},
  formCard:{backgroundColor:C.white,borderRadius:20,padding:18,borderWidth:1,borderColor:C.line},
  formCardWide:{padding:26},
  modeSwitch:{flexDirection:'row',backgroundColor:C.paper,padding:4,borderRadius:12,marginBottom:18},
  modeItem:{flex:1,alignItems:'center',justifyContent:'center',minHeight:42,paddingHorizontal:6,borderRadius:8},
  modeItemActive:{backgroundColor:C.violetLight},
  modeText:{color:C.muted,fontFamily:semibold,fontSize:14,textAlign:'center'},
  modeTextActive:{color:C.violet},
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
  forgot:{alignSelf:'flex-end',paddingVertical:8,marginBottom:4},
  forgotText:{color:C.violet,fontFamily:semibold,fontSize:14},
  notice:{backgroundColor:C.dangerSurface,color:C.danger,padding:12,borderRadius:10,fontFamily:semibold,fontSize:14,lineHeight:20,marginBottom:10},
  primaryButton:{minHeight:48,borderRadius:12,backgroundColor:C.violet,borderWidth:1,borderColor:C.buttonEdge,alignItems:'center',justifyContent:'center'},
  disabledButton:{opacity:.5},
  primaryText:{color:C.onAccent,fontFamily:bold,fontSize:15},
  arrow:{fontFamily:heavy,fontSize:18},
  configNote:{fontFamily:font,color:C.muted,fontSize:14,lineHeight:20,marginTop:8,textAlign:'center'},
  guestButton:{alignSelf:'center',paddingHorizontal:12,paddingVertical:14,flexDirection:'row',alignItems:'center',gap:8},
  guestText:{fontFamily:semibold,fontSize:14,color:C.violet},
});
