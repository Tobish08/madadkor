import People from '../../../features/people';
import ProfilePosts from '../../../features/community';
import Notifications from '../../../features/notifications';
import TextInput from '../../../shared/ui/Input';
import { MotionPress as TouchableOpacity, MotionView } from '../../../shared/ui/NativeMotion';
import GlassNavigation, { type GlassTab } from '../../../shared/ui/GlassNavigation';
import ThemeSwitch from '../../../shared/ui/ThemeSwitch';
import Logo from '../../../shared/ui/Logo';
import SettingsPanel from '../../../features/settings';
import AccountPanel from '../../../features/account';
import Assistant from '../../../features/assistant';
import { useScreenStyles } from '../../../shared/lib/screenStyles';
import { useEffect, useState } from 'react';
import { Alert, BackHandler, Linking, Platform, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useColors } from '../../../shared/lib/theme';
import { DATA, type Lang, value } from '../../../shared/lib/data';
import { supabase } from '../../../shared/lib/supabase';
import { getFunctionErrorMessage } from '../../../shared/lib/functionError';
import { loadPlan, savePlan, type MigrationProfile } from '../../../entities/migration-plan';
import SocialHub from '../../../widgets/social';
import JobSearchScreen from '../../../features/job-search';
import DownloadsPage, { appsLabels } from '../../downloads';
import { DifficultyRating, VisaGuide } from '../../../features/migration-guidance';

const sidebarTabs = ['plan', 'jobs', 'check', 'ask', 'community', 'chats', 'sos', 'downloads'] as const;
type Tab = typeof sidebarTabs[number];
const postLabels = {en:'Posts',ru:'Публикации',tj:'Навиштаҳо'};
const chatLabels = {en:'Chats',ru:'Чаты',tj:'Суҳбатҳо'};
type Props = { language: Lang; onLanguage: (lang:Lang)=>void; onSignOut:()=>void; onAccountDeleted:()=>void; guest: boolean; userId?:string; displayName?:string };


export default function MainScreen({language,onLanguage,onSignOut,onAccountDeleted,guest,userId,displayName}:Props){
 const C = useColors();
 const hero = make_hero(C);
 const desktop = make_desktop(C);
 const styles = useScreenStyles();

  const [sidebarCollapsed,setSidebarCollapsed]=useState(false);
  const [settingsOpen,setSettingsOpen]=useState(false);
  const [accountOpen,setAccountOpen]=useState(false);
  const [moreOpen,setMoreOpen]=useState(false);
  const [editPublic,setEditPublic]=useState(false);
  const [initialPeer,setInitialPeer]=useState<string>();
  const openMessage=(id:string)=>{setInitialPeer(id);setMoreOpen(false);setAccountOpen(false);setSettingsOpen(false);setTab('chats')};
  const [tab,setTab]=useState<Tab>('plan');
  const [discovery,setDiscovery]=useState<any|null>(null);
  const [toast,setToast]=useState('');
  const [toastError,setToastError]=useState(false);
  const [profile,setProfile]=useState<MigrationProfile>({education:'',skills:'',workType:'',languages:'',timeline:'',budget:'',citizenship:'',residence:''});
  const [recommending,setRecommending]=useState(false);
  const {width}=useWindowDimensions(); const isAndroid=Platform.OS==='android'; const wide=!isAndroid&&width>=850; const compactNav=!wide; const t=language;
  useEffect(()=>{
    if(!isAndroid)return;
    const subscription=BackHandler.addEventListener('hardwareBackPress',()=>{
      if(moreOpen){setMoreOpen(false);return true;}
      if(accountOpen&&editPublic){setEditPublic(false);return true;}
      if(settingsOpen||accountOpen){setSettingsOpen(false);setAccountOpen(false);return true;}
      if(tab!=='plan'){setTab('plan');return true;}
      return false;
    });
    return ()=>subscription.remove();
  },[isAndroid,moreOpen,settingsOpen,accountOpen,editPublic,tab]);
  const openProfile=(edit=false)=>{
    setMoreOpen(false);setSettingsOpen(false);setEditPublic(edit);setAccountOpen(true);
  };
  const openSettings=()=>{
    setMoreOpen(false);setAccountOpen(false);setSettingsOpen(true);
  };
  const profileLabel={en:'Profile',ru:'Профиль',tj:'Профил'}[t];
  const settingsLabel={en:'Settings',ru:'Настройки',tj:'Танзимот'}[t];
  const sidebarToggleLabel={en:'Toggle sidebar',ru:'Открыть или закрыть меню',tj:'Кушодан ё бастани меню'}[t];
  const workspaceLabel={en:'WORKSPACE',ru:'РАБОЧЕЕ ПРОСТРАНСТВО',tj:'ФАЗОИ КОРӢ'}[t];
  const accountSectionLabel={en:'ACCOUNT',ru:'АККАУНТ',tj:'ҲИСОБ'}[t];
  const showToast=(message:string,isError=false)=>{setToast(message);setToastError(isError)};
  const navigateTab=(next:Tab)=>{
    setMoreOpen(false);setAccountOpen(false);setSettingsOpen(false);setEditPublic(false);setInitialPeer(undefined);setTab(next);
  };
  useEffect(()=>{if(userId){void loadPlan(userId).then(({profile:savedProfile,budget,discovery})=>{setProfile(v=>({...v,...savedProfile,budget:budget!==null?String(budget):v.budget}));if(discovery)setDiscovery(discovery)}).catch(()=>showToast('Could not load your plan. Please retry.',true)) }},[userId]);
  const recommend=async()=>{if(recommending)return;if(!userId){onSignOut();return}if(!Number.isFinite(Number(profile.budget))||Number(profile.budget)<0){showToast('Enter a valid budget of 0 or more.',true);return}if(!profile.education.trim()||!profile.skills.trim()||!profile.budget.trim()||!profile.timeline.trim()){showToast(language==='ru'?'Заполните образование, навыки, бюджет и срок поездки.':language==='tj'?'Маълумот, малака, буҷа ва вақти сафарро пур кунед.':'Fill education, skills, budget, and travel timing first.',true);return}if(!supabase){showToast('Connect Supabase to get AI recommendations.',true);return}setRecommending(true);try{const {data,error}=await supabase.functions.invoke('migration-assistant',{body:{action:'discover',language,profile}});setRecommending(false);if(error){showToast(await getFunctionErrorMessage(error),true);return}setDiscovery(data);}catch(error){showToast(error instanceof Error?error.message:'Search failed. Please retry.',true)}finally{setRecommending(false)}};
  const save=async()=>{
    if(!userId){showToast(t==='ru'?'Войдите, чтобы сохранить маршрут в аккаунте.':t==='en'?'Log in to sync this route to your account.':'Барои сабти нақша ба ҳисоб ворид шавед.',true);return;}
    const result=await savePlan(userId,discovery?.destination?.name??'',t,profile,discovery);
    showToast(result.error?result.error:value('saved',t),Boolean(result.error));
  };
  const socialOpen = tab==='community'||tab==='chats';
  const aiOpen = !moreOpen && !settingsOpen && !accountOpen && (tab==='ask'||tab==='check');
  const dockTabs:GlassTab[]=compactNav?[
    {key:'plan',icon:'map-marker-path',label:{en:'Plan',ru:'План',tj:'Нақша'}[t]},
    {key:'jobs',icon:'briefcase-search-outline',label:{en:'Jobs',ru:'Работа',tj:'Кор'}[t]},
    {key:'ask',icon:'message-text-outline',label:'AI'},
    {key:'sos',icon:'phone-alert-outline',label:'SOS'},
    {key:'more',icon:'dots-horizontal',label:{en:'More',ru:'Ещё',tj:'Бештар'}[t]},
  ]:[
    {key:'plan',icon:'map-marker-path',label:{en:'Plan',ru:'План',tj:'Нақша'}[t]},
    {key:'jobs',icon:'briefcase-search-outline',label:{en:'Jobs',ru:'Работа',tj:'Кор'}[t]},
    {key:'check',icon:'shield-search',label:{en:'Check',ru:'Проверка',tj:'Санҷиш'}[t]},
    {key:'ask',icon:'message-text-outline',label:'AI'},
    {key:'community',icon:'forum-outline',label:{en:'Chat',ru:'Чат',tj:'Чат'}[t]},
    {key:'sos',icon:'phone-alert-outline',label:'SOS'},
    {key:'profile',icon:'account-circle-outline',label:profileLabel},
    {key:'settings',icon:'cog-outline',label:settingsLabel},
  ];
  const nav=(sidePanel:boolean)=><View nativeID={sidePanel?'sidebar-content':undefined} style={[styles.nav,sidePanel&&styles.navWide,sidePanel&&desktop.sidebar]}>
    {sidePanel&&<View nativeID="sidebar-selection" pointerEvents="none" style={[desktop.sidebarSelection,{opacity:settingsOpen||accountOpen?0:1,transform:[{translateY:sidebarTabs.indexOf(tab)*60}]}]}/>}
    {sidePanel&&<Text style={[desktop.sidebarSection, {fontFamily:'PlusJakartaSans_700Bold',fontSize:10,letterSpacing:1.2,paddingHorizontal:12}]}>{workspaceLabel}</Text>}
    {([
    ['plan','map-marker-path',value('plan',t)],['jobs','briefcase-search-outline',t==='ru'?'Вакансии':t==='en'?'Jobs':'Кор'],['check','shield-search',value('check',t)],['ask','message-text-outline',value('ask',t)],['community','newspaper-variant-outline',postLabels[t]],['chats','forum-outline',chatLabels[t]],['sos','phone-alert-outline',value('sos',t)],['downloads','download-outline',appsLabels[t]]
  ] as [Tab,any,string][]).map(([key,icon,label])=>{
    const selected=tab===key;
    const active=selected&&!settingsOpen&&!accountOpen;
    return <TouchableOpacity nativeID={sidePanel?'sidebar-item-'+key:undefined} key={key} accessibilityRole="tab" accessibilityLabel={label} aria-selected={active} accessibilityState={{selected:active}} onPress={()=>navigateTab(key)} style={[sidePanel?styles.navItemWide:styles.navItem,!sidePanel&&active&&styles.navActive]}>
      <MaterialCommunityIcons name={icon} size={sidePanel?19:20} color={sidePanel?(active?C.violet:C.muted):active?C.violet:C.muted}/>
      <Text numberOfLines={1} ellipsizeMode="tail" style={[styles.navText,sidePanel&&desktop.sidebarItemText,active&&!sidePanel&&styles.navTextActive,active&&sidePanel&&desktop.sidebarItemTextActive]}>{label}</Text>
      {sidePanel&&<View nativeID={'sidebar-dot-'+key} style={[styles.navDot,{backgroundColor:C.violet,opacity:active?1:0,transform:[{scale:active?1:.4}]}]}/>
      }
    </TouchableOpacity>
  })}
    {sidePanel&&<>
    <View style={{flex:1,minHeight:12}}/>
      <View style={[desktop.sidebarSeparator,{height:1,marginVertical:8}]}/>
      <Text style={[desktop.sidebarSection, {fontFamily:'PlusJakartaSans_700Bold',fontSize:10,letterSpacing:1.2,paddingHorizontal:12}]}>{accountSectionLabel}</Text>
      <TouchableOpacity accessibilityRole="tab" accessibilityState={{selected:accountOpen}} onPress={()=>openProfile()} style={[styles.navItemWide,accountOpen&&desktop.sidebarItemSelected]}><MaterialCommunityIcons name="account-circle-outline" size={19} color={accountOpen?C.violet:C.muted}/><Text style={[styles.navText,desktop.sidebarItemText,accountOpen&&desktop.sidebarItemTextActive]}>{profileLabel}</Text></TouchableOpacity>
      <TouchableOpacity accessibilityRole="tab" accessibilityState={{selected:settingsOpen}} onPress={openSettings} style={[styles.navItemWide,settingsOpen&&desktop.sidebarItemSelected]}><MaterialCommunityIcons name="cog-outline" size={19} color={settingsOpen?C.violet:C.muted}/><Text style={[styles.navText,desktop.sidebarItemText,settingsOpen&&desktop.sidebarItemTextActive]}>{settingsLabel}</Text></TouchableOpacity>
    </>}
  </View>;
  return <View style={styles.root}>
    {wide?<View style={[styles.desktopTop,desktop.header]}><View style={styles.brand}><TouchableOpacity accessibilityRole="button" accessibilityLabel={sidebarToggleLabel} accessibilityState={{expanded:!sidebarCollapsed}} onPress={()=>setSidebarCollapsed(v=>!v)} style={{padding:8}}><MaterialCommunityIcons name="menu" size={25} color={C.ink}/></TouchableOpacity><Logo/><View style={styles.topline}/><Text style={[styles.routeTag,desktop.routeTag]}>{value('brandLine',t)}</Text></View><View style={styles.headerRight}><Notifications userId={userId} language={t} onOpen={openMessage}/><ThemeSwitch/><Text style={[styles.syncLabel,desktop.memberBadge]}>{guest?(t==='ru'?'ГОСТЕВОЙ РЕЖИМ':t==='en'?'GUEST MODE':'МЕҲМОНИ'):displayName?.toUpperCase()||'MADADKOR MEMBER'}</Text></View></View>:<View style={styles.mobileTop}><View style={styles.brand}><Logo compact={width<400}/></View><View style={styles.headerRight}><Notifications userId={userId} language={t} onOpen={openMessage}/></View></View>}
    <View style={[styles.body,wide&&styles.bodyWide]}>
      {wide&&<View nativeID={sidebarCollapsed?'sidebar-collapsed':'sidebar-expanded'} accessibilityElementsHidden={sidebarCollapsed} aria-hidden={sidebarCollapsed} style={{width:sidebarCollapsed?0:224,overflow:'hidden'}}>{!sidebarCollapsed&&<ScrollView style={desktop.sidebarScroll} contentContainerStyle={desktop.sidebarContent}>{nav(true)}</ScrollView>}</View>}
      {aiOpen ? <Assistant key={tab+userId} review={tab==='check'} language={t} userId={userId} onLogin={onSignOut}/> : <ScrollView style={styles.scroll} contentContainerStyle={[styles.page,wide&&styles.pageWide,wide&&desktop.page,{paddingBottom:wide?40:24}]} keyboardShouldPersistTaps="handled">
       <MotionView nativeID="workspace-page" key={settingsOpen?'settings':accountOpen?'account':moreOpen?'more':tab}>{moreOpen?<MoreScreen language={t} onSelect={key=>key==='profile'?openProfile():key==='settings'?openSettings():navigateTab(key)}/>:settingsOpen?<SettingsPanel language={t} onLanguage={onLanguage} userId={userId} onAccountDeleted={onAccountDeleted}/>:accountOpen?<View style={{gap:14,width:'100%',maxWidth:600,alignSelf:'center'}}>
         {guest ? <View style={styles.profileCard}><Text style={styles.sectionTitle}>{profileLabel}</Text><TouchableOpacity onPress={onSignOut} style={styles.recommendButton}><Text style={styles.recommendText}>{({en:'Sign in or create an account',ru:'Войти или создать аккаунт',tj:'Ворид шавед ё ҳисоб созед'})[t]}</Text></TouchableOpacity></View>
         : editPublic ? <>
           <TouchableOpacity accessibilityRole="button" onPress={()=>setEditPublic(false)}><Text style={styles.changeLinkText}>← {profileLabel}</Text></TouchableOpacity>
           <People initialEdit language={t} displayName={displayName} userId={userId} onLogin={onSignOut} renderPosts={id=><ProfilePosts language={t} displayName={displayName} userId={userId} profileOwner={id} onLogin={onSignOut}/>}/>
         </> : <AccountPanel onPublicProfile={()=>openProfile(true)} language={t} displayName={displayName} onDone={()=>setAccountOpen(false)} onSignOut={onSignOut}/>}
       </View>:tab==='downloads'?<DownloadsPage language={t}/>:<>
        <View style={[styles.pageHead,hero.panel,wide&&hero.desktop,socialOpen&&hero.community]}>
          <View style={[hero.icon,socialOpen&&hero.communityIcon]}>
            <MaterialCommunityIcons
              name={tab==='plan'?'compass-outline':tab==='jobs'?'briefcase-search-outline':tab==='sos'?'phone-alert-outline':tab==='community'&&wide?'newspaper-variant-outline':'forum-outline'}
              size={wide?30:24}
              color={socialOpen?C.violet:C.bannerAccent}
            />
          </View>
          <View style={{flex:1,minWidth:0}}>
            <Text role="heading" aria-level={1} style={[styles.pageTitle,hero.title,wide&&hero.desktopTitle,socialOpen&&{color:C.ink}]}>
              {tab==='plan'?value('greeting',t):tab==='jobs'?({ru:'Найдите работу',en:'Find work that fits',tj:'Ҷойи кори мувофиқ ёбед'}[t]):socialOpen?(wide?(tab==='chats'?chatLabels[t]:postLabels[t]):({ru:'Опыт работников',en:'Worker community',tj:'Таҷрибаи коргарон'}[t])):value('sosTitle',t)}
            </Text>
            {!socialOpen&&<Text style={[styles.pageSub,hero.subtitle]}>
              {tab==='plan'?value('plannerIntro',t):tab==='jobs'?({ru:'Поиск актуальных вакансий по навыкам и стране.',en:'Current openings matched to your skills and destination.',tj:'Ҷустуҷӯи ҷойҳои холӣ аз рӯи малака ва кишвар.'}[t]):value('sosIntro',t)}
            </Text>}
          </View>
        </View>
        {toast!==''&&<TouchableOpacity nativeID="app-notice" onPress={()=>setToast('')} style={[styles.toast,toastError&&styles.toastError]}><Text style={[styles.toastText,toastError&&styles.toastTextError]}>{toast}　×</Text></TouchableOpacity>}
        {tab==='plan'&&<Planner language={t} onSave={save} profile={profile} onProfile={setProfile} onRecommend={recommend} discovery={discovery} busy={recommending}/>}
        {tab==='jobs'&&<JobSearchScreen language={t} userId={userId} profile={profile} result={discovery} onSearch={recommend} busy={recommending}/>}
        {socialOpen&&<SocialHub key={initialPeer||tab} initialSection={tab==='chats'?'chats':'news'} showTabs={!wide} initialPeer={initialPeer} onProfile={()=>openProfile(true)} language={t} displayName={displayName} userId={userId} onLogin={onSignOut}/>}
        {tab==='sos'&&<Sos language={t}/>}
       </>}</MotionView>
      </ScrollView>}
    </View>
    {!wide&&<GlassNavigation selected={compactNav&&(moreOpen||settingsOpen||accountOpen||tab==='check'||socialOpen||tab==='downloads')?'more':settingsOpen?'settings':accountOpen?'profile':tab}
      onSelect={key=>key==='settings'?openSettings():key==='profile'?openProfile():key==='more'?(setAccountOpen(false),setSettingsOpen(false),setMoreOpen(true)):navigateTab(key as Tab)}
      inFlow={aiOpen||!wide} tabs={dockTabs}/>}

  </View>
}

function MoreScreen({language,onSelect}:{language:Lang;onSelect:(key:'check'|'community'|'profile'|'settings'|'downloads')=>void}){
 const C=useColors();
 const styles=useScreenStyles();
 const words={
  en:{title:'More tools',intro:'Explore the rest of Madadkor.',check:'Check a job offer for warning signs.',community:'Connect with other workers and share experiences.',profile:'View your account and public profile.',settings:'Manage language, appearance, and account settings.'},
  ru:{title:'Другие разделы',intro:'Остальные возможности Madadkor.',check:'Проверьте вакансию на признаки обмана.',community:'Общайтесь с другими работниками и делитесь опытом.',profile:'Откройте аккаунт и публичный профиль.',settings:'Измените язык, оформление и настройки аккаунта.'},
  tj:{title:'Бахшҳои дигар',intro:'Имкониятҳои дигари Madadkor.',check:'Эълони корро барои нишонаҳои қаллобӣ санҷед.',community:'Бо коргарони дигар муошират кунед ва таҷриба мубодила намоед.',profile:'Ҳисоб ва профили ҷамъиятии худро бинед.',settings:'Забон, намуди барнома ва танзимоти ҳисобро идора кунед.'},
 }[language];
 const downloadsDescription={en:'Get the Android app and see upcoming platforms.',ru:'Скачайте приложение для Android и узнайте о других платформах.',tj:'Барномаро барои Android боргирӣ кунед ва платформаҳои дигарро бинед.'}[language];
 const options=[
  {key:'check' as const,label:value('check',language),description:words.check,icon:'shield-search' as const},
  {key:'community' as const,label:{en:'Chat',ru:'Чат',tj:'Чат'}[language],description:words.community,icon:'forum-outline' as const},
  {key:'downloads' as const,label:appsLabels[language],description:downloadsDescription,icon:'download-outline' as const},
  {key:'profile' as const,label:{en:'Profile',ru:'Профиль',tj:'Профил'}[language],description:words.profile,icon:'account-circle-outline' as const},
  {key:'settings' as const,label:{en:'Settings',ru:'Настройки',tj:'Танзимот'}[language],description:words.settings,icon:'cog-outline' as const},
 ];
 return <View style={{gap:18}}>
  <View style={{flexDirection:'row',alignItems:'center',gap:13}}>
   <View style={{width:48,height:48,borderRadius:16,backgroundColor:C.violetLight,alignItems:'center',justifyContent:'center'}}><MaterialCommunityIcons name="view-grid-outline" size={23} color={C.violet}/></View>
   <View style={{flex:1}}><Text style={[styles.pageTitle,{fontSize:25,lineHeight:32,marginTop:0}]}>{words.title}</Text><Text style={[styles.pageSub,{fontSize:14,lineHeight:20,marginTop:3}]}>{words.intro}</Text></View>
  </View>
  <View style={{gap:11}}>
   {options.map(option=><TouchableOpacity key={option.key} accessibilityRole="button" onPress={()=>onSelect(option.key)} style={{flexDirection:'row',alignItems:'center',gap:13,backgroundColor:C.white,borderWidth:1,borderColor:C.line,borderRadius:19,padding:15}}>
    <View style={{width:42,height:42,borderRadius:14,backgroundColor:C.violetLight,alignItems:'center',justifyContent:'center'}}><MaterialCommunityIcons name={option.icon} size={21} color={C.violet}/></View>
    <View style={{flex:1,gap:3}}><Text style={{fontFamily:'PlusJakartaSans_700Bold',fontSize:15,color:C.ink}}>{option.label}</Text><Text style={{fontFamily:'PlusJakartaSans_400Regular',fontSize:13,lineHeight:19,color:C.muted}}>{option.description}</Text></View>
    <MaterialCommunityIcons name="chevron-right" size={20} color={C.muted}/>
   </TouchableOpacity>)}
  </View>
 </View>;
}

function Planner({language,onSave,profile,onProfile,onRecommend,discovery,busy}:{language:Lang;onSave:()=>void;profile:MigrationProfile;onProfile:(p:MigrationProfile)=>void;onRecommend:()=>void;discovery:any|null;busy:boolean}){
 const C = useColors();
 const styles = useScreenStyles();
 const desktop = make_desktop(C);

 const {width}=useWindowDimensions();
 const words={
  en:{kicker:'YOUR PROFILE',title:'Your work and travel profile',intro:'We’ll search destinations worldwide and check current job listings against your answers.',education:'Education and training',educationHint:'School, college, degree, or training',skills:'Skills and experience',skillsHint:'Cooking, driving, welding',work:'Work preference',workHint:'Seasonal, full-time, remote, or flexible',languages:'Languages and level',languagesHint:'Tajik fluent, Russian B1',timeline:'When could you travel?',timelineHint:'As soon as possible, in 2 months',budget:'Available budget (USD)',budgetHint:'Money for travel and settling',button:'Find my best destination and jobs',busy:'Searching current sources…',match:'AI DESTINATION MATCH',pay:'Estimated pay',cost:'Estimated starting cost',alternatives:'Other possible matches',source:'Open source',safety:'Check all job and visa details on official sources before making plans.',searching:'Searching current job listings and comparing your profile…',guideTitle:'A clearer route, one step at a time',guideSteps:['Share your goals','Compare your options','Review official sources']},
  ru:{kicker:'ВАШ ПРОФИЛЬ',title:'Ваш профиль для поиска работы',intro:'Сравним направления по всему миру и проверим актуальные вакансии с учётом ваших ответов.',education:'Образование и обучение',educationHint:'Школа, колледж, диплом или курсы',skills:'Навыки и опыт',skillsHint:'Готовка, вождение, сварка',work:'Предпочтительный формат работы',workHint:'Сезонная, полная занятость, удалённо',languages:'Языки и уровень',languagesHint:'Таджикский свободно, русский B1',timeline:'Когда вы готовы ехать?',timelineHint:'Как можно скорее, через 2 месяца',budget:'Доступный бюджет (USD)',budgetHint:'На дорогу и первые расходы',button:'Подобрать страну и вакансии',busy:'Ищем актуальные источники…',match:'ПОДХОДЯЩЕЕ НАПРАВЛЕНИЕ',pay:'Оценка зарплаты',cost:'Примерные расходы на старте',alternatives:'Другие варианты',source:'Открыть источник',safety:'Перед поездкой проверьте вакансии и правила на официальных сайтах.',searching:'Ищем вакансии и сравниваем ваш профиль…',guideTitle:'Понятный маршрут — шаг за шагом',guideSteps:['Расскажите о целях','Сравните варианты','Проверьте официальные источники']},
  tj:{kicker:'ПРОФИЛИ ШУМО',title:'Профили шумо барои ҷустуҷӯи кор',intro:'Мо кишварҳои ҷаҳонро муқоиса карда, эълонҳои ҷории корро аз рӯи ҷавобҳои шумо меҷӯем.',education:'Маълумот ва омӯзиш',educationHint:'Мактаб, коллеҷ, диплом ё курсҳо',skills:'Малака ва таҷриба',skillsHint:'Пухтупаз, ронандагӣ, кафшергарӣ',work:'Навъи кори дилхоҳ',workHint:'Мавсимӣ, доимӣ, фосилавӣ',languages:'Забонҳо ва сатҳ',languagesHint:'Тоҷикӣ озод, русӣ B1',timeline:'Кай сафар карда метавонед?',timelineHint:'Ҳарчи зудтар ё пас аз 2 моҳ',budget:'Буҷети дастрас (USD)',budgetHint:'Барои роҳкиро ва хароҷоти аввал',button:'Кишвар ва ҷойи кори мувофиқро ёбед',busy:'Манбаъҳои ҷориро меҷӯем…',match:'КИШВАРИ МУВОФИҚИ AI',pay:'Маоши тахминӣ',cost:'Хароҷоти тахминии оғоз',alternatives:'Интихобҳои дигар',source:'Дидани манбаъ',safety:'Пеш аз қарор маълумоти кор ва раводидро дар манбаъҳои расмӣ санҷед.',searching:'Эълонҳои корро меҷӯем ва профилро муқоиса мекунем…',guideTitle:'Роҳи равшан — қадам ба қадам',guideSteps:['Ҳадафҳоятонро нависед','Имконотро муқоиса кунед','Манбаъҳои расмиро санҷед']}
 }[language];
 const routeFields = {
   en: ['Citizenship', 'Country of citizenship', 'Current residence', 'Country you live in'],
   ru: ['Гражданство', 'Страна гражданства', 'Место проживания', 'Страна, в которой вы живёте'],
   tj: ['Шаҳрвандӣ', 'Кишвари шаҳрвандӣ', 'Ҷойи зист', 'Кишваре, ки дар он зиндагӣ мекунед'],
 }[language];
 const fields:[keyof MigrationProfile,string,string][]=[['education',words.education,words.educationHint],['skills',words.skills,words.skillsHint],['workType',words.work,words.workHint],['languages',words.languages,words.languagesHint],['timeline',words.timeline,words.timelineHint],['budget',words.budget,words.budgetHint],['citizenship',routeFields[0],routeFields[1]],['residence',routeFields[2],routeFields[3]]];
 const destination=discovery?.destination;
 return <View style={[styles.planLayout,width>=1200&&desktop.plannerLayout]}>
  <View style={[desktop.plannerMain,width>=1200&&desktop.plannerMainWide]}>
  <View style={[styles.profileCard,width>=850&&desktop.profileCard]}>
   <View style={styles.formHeading}><View style={styles.formHeadingIcon}><MaterialCommunityIcons name="compass-outline" size={22} color={C.violet}/></View><View style={{flex:1,gap:3}}>{width>=850&&<Text style={styles.cardKicker}>{words.kicker}</Text>}<Text style={[styles.sectionTitle,{marginTop:0}]}>{words.title}</Text>{width>=850&&<Text style={[styles.profileHint,{marginBottom:0}]}>{words.intro}</Text>}</View></View>

   <View style={[styles.formGrid,{marginTop:20}]}>{fields.map(([key,label,placeholder])=><View key={key} style={[styles.formField,width>=720&&styles.formFieldHalf]}><View style={[styles.fieldLabelRow,{justifyContent:'flex-start',gap:9,marginBottom:8}]}><View style={{width:28,height:28,borderRadius:9,backgroundColor:C.violetLight,alignItems:'center',justifyContent:'center'}}><MaterialCommunityIcons name={({education:'school-outline',skills:'tools',workType:'briefcase-outline',languages:'translate',timeline:'calendar-clock-outline',budget:'wallet-outline',citizenship:'flag-outline',residence:'home-outline'} as const)[key]} size={16} color={C.violet}/></View><Text style={[styles.profileLabel,{marginBottom:0,fontSize:14}]}>{label}</Text></View><TextInput accessibilityLabel={label} keyboardType={key==='budget'?'numeric':'default'} value={profile[key]} onChangeText={v=>onProfile({...profile,[key]:v})} placeholder={placeholder} placeholderTextColor={C.muted} style={styles.profileInput}/></View>)}</View>
   <TouchableOpacity onPress={onRecommend} disabled={busy} style={[styles.recommendButton,busy&&styles.recommendButtonBusy]}><MaterialCommunityIcons name={busy?'progress-clock':'star-four-points'} size={18} color={C.onAccent}/><Text style={styles.recommendText}>{busy?words.busy:words.button}</Text><MaterialCommunityIcons name="arrow-right" size={18} color={C.onAccent}/></TouchableOpacity>
   <Text style={styles.formFootnote}><MaterialCommunityIcons name="lock-outline" size={13} color={C.muted}/>　{language==='ru'?'Не указывайте номер паспорта или другие документы.':language==='tj'?'Рақами шиноснома ё маълумоти ҳуҷҷатҳоро нанависед.':'Don’t enter passport numbers or identity documents.'}</Text>
  </View>
  {busy&&<View style={styles.profileCard}><Text style={styles.thinking}>{words.searching}</Text></View>}
  {destination&&<View nativeID="destination-result" style={styles.profileCard}><Text style={styles.cardKicker}>{words.match}</Text><Text style={styles.destinationName}>{destination.name}</Text><Text style={styles.profileHint}>{destination.reason}</Text><DifficultyRating language={language} assessment={destination}/>{destination.salary&&<Text style={styles.profileLabel}>{words.pay}: {destination.salary}</Text>}{destination.estimated_cost&&<Text style={styles.profileLabel}>{words.cost}: {destination.estimated_cost}</Text>}<VisaGuide language={language} guide={destination.guide}/>{Array.isArray(destination.checks)&&destination.checks.map((item:any,i:number)=><View key={i} style={styles.recommendation}><Text style={styles.profileHint}>{item.text}</Text>{item.url&&<TouchableOpacity onPress={()=>Linking.openURL(item.url)}><Text style={styles.changeLinkText}>{words.source} ↗</Text></TouchableOpacity>}</View>)}{Array.isArray(discovery.alternatives)&&discovery.alternatives.length>0&&<><Text style={[styles.sectionTitle,{marginTop:14}]}>{words.alternatives}</Text>{discovery.alternatives.map((a:any,i:number)=><View key={i} style={styles.recommendation}><Text style={styles.recommendName}>{a.name}</Text><Text style={styles.profileHint}>{a.reason}</Text><DifficultyRating language={language} assessment={a}/></View>)}</>}<Text style={styles.legalNote}>{discovery.note||words.safety}</Text><TouchableOpacity onPress={onSave} style={styles.saveButton}><Text style={styles.saveText}>{value('save',language)}　↗</Text></TouchableOpacity></View>}
  </View>
  {width>=1200&&<View style={desktop.guideCard}>
    <View style={desktop.guideIcon}><MaterialCommunityIcons name="map-marker-path" size={23} color={C.violet}/></View>
    <Text style={desktop.guideTitle}>{words.guideTitle}</Text>
    {words.guideSteps.map((step,index)=><View key={step} style={desktop.guideStep}>
      <View style={desktop.guideNumber}><Text style={desktop.guideNumberText}>{index+1}</Text></View>
      <Text style={desktop.guideText}>{step}</Text>
    </View>)}
    <View style={desktop.guideNote}><MaterialCommunityIcons name="shield-check-outline" size={17} color={C.violet}/><Text style={desktop.guideNoteText}>{words.safety}</Text></View>
  </View>}
 </View>
}

function Sos({language}:{language:Lang}){
 const C = useColors();
 const styles = useScreenStyles();

 const [filter,setFilter]=useState('ALL');
 const countryNames:Record<string,string[]>={ALL:['All countries','Все страны','Ҳамаи кишварҳо'],TJ:['Tajikistan','Таджикистан','Тоҷикистон'],RU:['Russia','Россия','Русия'],EU:['European Union','Евросоюз','Иттиҳоди Аврупо'],UK:['United Kingdom','Великобритания','Британия'],DE:['Germany','Германия','Олмон'],US:['United States','США','ИМА']};
 const languageIndex=language==='en'?0:language==='ru'?1:2;
 const contacts=DATA.offline_sos_contacts.filter(contact=>filter==='ALL'||contact.country===filter||(filter==='DE'&&contact.country==='EU'));

 const contactCountry=(country:string)=>countryNames[country]?.[languageIndex]||country;
 const dial=(number:string)=>Linking.openURL(`tel:${number.replace(/[\s()]/g,'')}`).catch(()=>Alert.alert('Madadkor',language==='ru'?'Не удалось открыть приложение для звонков.':language==='en'?'Could not open the phone app.':'Барномаи занг боз нашуд.'));
 return <View style={styles.sosWrap}><View style={styles.emergencyBanner}><View style={styles.emergencyIcon}><MaterialCommunityIcons name="phone-alert" color="#B54B42" size={23}/></View><View style={{flex:1}}><Text style={styles.emergencyTitle}>{language==='ru'?'Если вы в опасности':language==='en'?'If you are in danger':'Агар дар хатар бошед'}</Text><Text style={styles.emergencyBody}>{value('sosIntro',language)}</Text></View></View><Text style={styles.sectionTitle}>{language==='ru'?'Контакты помощи':language==='en'?'Support contacts':'Тамосҳои ёрӣ'}</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:8,marginVertical:12}}>{Object.entries(countryNames).map(([code,names])=><TouchableOpacity key={code} onPress={()=>setFilter(code)} accessibilityRole="button" accessibilityState={{selected:filter===code}} style={{paddingHorizontal:13,paddingVertical:10,borderRadius:12,backgroundColor:filter===code?C.violet:C.white}}><Text style={{color:filter===code?C.onAccent:C.inkSoft,fontSize:13}}>{names[languageIndex]}</Text></TouchableOpacity>)}</View>{contacts.map(contact=><View style={styles.contactCard} key={contact.phone}><View style={styles.contactTop}><Text style={styles.contactCountry}>{contactCountry(contact.country)}</Text><Text style={styles.contactNumber}>{contact.phone}</Text></View><Text style={styles.contactName}>{contact.title[language]}</Text>{'source' in contact && typeof contact.source==='string' && <Text style={styles.changeLinkText} onPress={()=>Linking.openURL(String(contact.source))}>{language==='ru'?'Источник':language==='tj'?'Манбаъ':'Official source'} ↗</Text>}<TouchableOpacity onPress={()=>dial(contact.phone)} style={styles.callButton}><MaterialCommunityIcons name="phone-outline" size={16} color={C.onAccent}/><Text style={styles.callText}>{value('call',language)}</Text></TouchableOpacity></View>)}<Text style={styles.offlineNote}>●　{language==='ru'?'Звонки требуют связи. Сайты источников открываются через интернет.':language==='en'?'Calls require phone service. Source websites require internet.':'Зангҳо шабакаи телефонӣ, сомонаҳо интернетро талаб мекунанд.'}</Text></View>
}

const make_hero = (C: ReturnType<typeof useColors>) => StyleSheet.create({
  panel: {
    backgroundColor:C.banner,borderWidth:1,borderColor:C.bannerEdge,
    borderRadius:20,padding:18,gap:12,alignItems:'flex-start',marginBottom:8,
  },
  desktop: { padding:28,gap:20,alignItems:'center' },
  icon: {
    width:42,height:42,borderRadius:12,backgroundColor:C.bannerEdge,
    alignItems:'center',justifyContent:'center',flexShrink:0,
  },
  title: { color:C.bannerInk,marginTop:0,fontSize:24,lineHeight:32,letterSpacing:-.5 },
  desktopTitle: { fontSize:34,lineHeight:44 },
  subtitle: { color:C.bannerMuted,marginTop:6,fontSize:15,lineHeight:22 },
  community: { backgroundColor:C.white,borderColor:C.line },
  communityIcon: { backgroundColor:C.violetLight },
});

const make_desktop = (C: ReturnType<typeof useColors>) => StyleSheet.create({
  sidebarScroll: { flex:1 },
  sidebarContent: { flexGrow:1 },
  sidebar: { height:'auto',flexGrow:1,width:224,minWidth:224,flexBasis:224,backgroundColor:C.white,borderRightColor:C.line,paddingTop:24 },
  sidebarSelection: {
    position:'absolute',top:44,left:14,right:14,height:52,borderRadius:12,
    backgroundColor:C.violetLight,borderLeftWidth:3,borderLeftColor:C.violet,
  },
  sidebarSection: { color:C.muted },
  sidebarItemSelected: { backgroundColor:C.violetLight,borderRadius:12 },
  sidebarItemText: { color:C.inkSoft },
  sidebarItemTextActive: { color:C.violet,fontFamily:'PlusJakartaSans_700Bold' },
  sidebarSeparator: { backgroundColor:C.line },
  header: { height:70,paddingHorizontal:24,backgroundColor:C.white,borderColor:C.line },
  routeTag: { color:C.muted,fontSize:11,letterSpacing:.7 },
  memberBadge: {
    backgroundColor:C.paper,borderRadius:12,paddingHorizontal:12,paddingVertical:8,
    fontSize:10,letterSpacing:.6,maxWidth:160,
  },
  page: { maxWidth:1180,paddingHorizontal:32,paddingTop:28 },
  profileCard: { padding:24 },
  plannerLayout: { flexDirection:'row',alignItems:'flex-start',gap:16 },
  plannerMain: { gap:12 },
  plannerMainWide: { flex:1,minWidth:0 },
  guideCard: { width:248,padding:20,borderRadius:18,backgroundColor:C.white,borderWidth:1,borderColor:C.line,gap:14,marginTop:14 },
  guideIcon: { width:42,height:42,borderRadius:12,backgroundColor:C.violetLight,alignItems:'center',justifyContent:'center' },
  guideTitle: { fontFamily:'PlusJakartaSans_700Bold',fontSize:18,lineHeight:25,color:C.ink },
  guideStep: { flexDirection:'row',alignItems:'center',gap:10 },
  guideNumber: { width:27,height:27,borderRadius:8,backgroundColor:C.violetLight,alignItems:'center',justifyContent:'center' },
  guideNumberText: { fontFamily:'PlusJakartaSans_700Bold',fontSize:12,color:C.violet },
  guideText: { flex:1,fontFamily:'PlusJakartaSans_600SemiBold',fontSize:13,lineHeight:18,color:C.inkSoft },
  guideNote: { flexDirection:'row',alignItems:'flex-start',gap:8,borderTopWidth:1,borderColor:C.line,paddingTop:14 },
  guideNoteText: { flex:1,fontFamily:'PlusJakartaSans_400Regular',fontSize:12,lineHeight:18,color:C.muted },
});
