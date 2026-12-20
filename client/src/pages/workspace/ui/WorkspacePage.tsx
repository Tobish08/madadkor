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
import { loadGuestPlan, loadPlan, saveGuestPlan, savePlan, type MigrationProfile } from '../../../entities/migration-plan';
import SocialHub from '../../../widgets/social';
import JobSearchScreen, { JobResults, type Job } from '../../../features/job-search';
import DownloadsPage, { appsLabels } from '../../downloads';
import { DifficultyRating, VisaGuide } from '../../../features/migration-guidance';
import SearchFallback from '../../../features/job-search/ui/SearchFallback';

const sidebarTabs = ['plan', 'jobs', 'check', 'ask', 'community', 'chats', 'sos', 'downloads'] as const;
type Tab = typeof sidebarTabs[number];
const postLabels = {en:'Posts',ru:'Публикации',tj:'Навиштаҳо'};
const chatLabels = {en:'Chats',ru:'Чаты',tj:'Суҳбатҳо'};
type Props = { language: Lang; onLanguage: (lang:Lang)=>void; onSignOut:()=>void; onAccountDeleted:()=>void; guest: boolean; userId?:string; displayName?:string };
type DiscoveryResult = {
  destination?: { name?: string; guide?: unknown[]; [key:string]: unknown };
  alternatives?: unknown[];
  jobs?: Job[];
  searchUnavailable?: boolean;
  sources?: { url:string; title?:string; content?:string }[];
  note?: string;
};
function isFunctionTimeout(error:unknown):boolean{
  if(!error||typeof error!=='object'||!('context' in error))return false;
  const cause=error.context;
  return cause instanceof Error&&cause.name==='AbortError';
}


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
  const [discovery,setDiscovery]=useState<DiscoveryResult|null>(null);
  const [guestPlanReady,setGuestPlanReady]=useState(!guest);
  const [toast,setToast]=useState('');
  const [toastError,setToastError]=useState(false);
  const [profile,setProfile]=useState<MigrationProfile>({education:'',skills:'',workType:'',languages:'',timeline:'',budget:'',citizenship:'',residence:''});
  const [recommending,setRecommending]=useState(false);
  const {width}=useWindowDimensions(); const isAndroid=Platform.OS==='android'; const wide=!isAndroid&&width>=850; const t=language;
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
  const accountUserId=guest?undefined:userId;
  const showGuestAiUnavailable=()=>showToast(t==='ru'?'Включите анонимный вход в настройках Supabase.':t==='tj'?'Дар танзимоти Supabase воридшавии беномро фаъол кунед.':'Enable anonymous sign-ins in Supabase.',true);
  const navigateTab=(next:Tab)=>{
    setMoreOpen(false);setAccountOpen(false);setSettingsOpen(false);setEditPublic(false);setInitialPeer(undefined);setTab(next);
  };
  useEffect(()=>{
    if(guest){
      let active=true;
      void loadGuestPlan().then(({profile:savedProfile,budget,discovery:savedDiscovery})=>{
        if(!active)return;
        setProfile(v=>({...v,...savedProfile,budget:budget!==null?String(budget):savedProfile.budget??v.budget}));
        if(savedDiscovery)setDiscovery(savedDiscovery);
        setGuestPlanReady(true);
      }).catch(error=>{if(active)showToast(error instanceof Error?error.message:'Could not load the saved guest plan.',true)});
      return ()=>{active=false};
    }
    if(userId)void loadPlan(userId).then(({profile:savedProfile,budget,discovery:savedDiscovery})=>{setProfile(v=>({...v,...savedProfile,budget:budget!==null?String(budget):v.budget}));if(savedDiscovery)setDiscovery(savedDiscovery)}).catch(()=>showToast('Could not load your plan. Please retry.',true));
  },[guest,userId]);
  useEffect(()=>{
    if(!guest||!guestPlanReady)return;
    const timer=setTimeout(()=>{void saveGuestPlan(discovery?.destination?.name??'',t,profile,discovery).catch(error=>{setToast(error instanceof Error?error.message:'Could not save the guest plan.');setToastError(true)})},400);
    return ()=>clearTimeout(timer);
  },[guest,guestPlanReady,profile,discovery,t]);
  const runSearch=async(action:'discover'|'jobs')=>{
    if(recommending)return;
    if(!userId){
      showToast(guest
        ? (t==='ru'?'Онлайн-ИИ гостя недоступен. Включите анонимный вход в Supabase.':'Guest AI is unavailable. Enable anonymous sign-ins in Supabase.')
        : (t==='ru'?'Для ИИ-рекомендаций войдите в аккаунт.':t==='tj'?'Барои тавсияҳои зеҳни сунъӣ ба ҳисоб ворид шавед.':'Sign in to get AI recommendations.'),true);
      return;
    }
    if(!Number.isFinite(Number(profile.budget))||Number(profile.budget)<0){showToast('Enter a valid budget of 0 or more.',true);return}
    if(!profile.education.trim()||!profile.skills.trim()||!profile.budget.trim()||!profile.timeline.trim()){
      showToast(language==='ru'?'Заполните образование, навыки, бюджет и срок поездки.':language==='tj'?'Маълумот, малака, буҷа ва вақти сафарро пур кунед.':'Fill education, skills, budget, and travel timing first.',true);
      return;
    }
    if(!supabase){showToast('Connect Supabase to get AI recommendations.',true);return}
    setRecommending(true);
    try{
      const {data,error}=await supabase.functions.invoke('migration-assistant',{
        body:{action,language,profile},
        ...(action==='jobs'?{timeout:50_000}:{}),
      });
      if(error){
        const timeoutMessage=t==='ru'?'Поиск вакансий занял слишком много времени. Попробуйте ещё раз.':t==='tj'?'Ҷустуҷӯи кор вақти зиёд гирифт. Боз кӯшиш кунед.':'Job search timed out. Please try again.';
        showToast(isFunctionTimeout(error)&&action==='jobs'?timeoutMessage:await getFunctionErrorMessage(error),true);
        return;
      }
      if(data?.searchUnavailable){
        setDiscovery(current=>({...current,searchUnavailable:true,note:data.note}));
      }else if(action==='jobs'){
        setDiscovery(current=>({
          ...(current??{}),
          searchUnavailable:false,
          jobs:Array.isArray(data?.jobs)?data.jobs:[],
          sources:Array.isArray(data?.sources)?data.sources:[],
          note:typeof data?.note==='string'?data.note:'',
        }));
      }else{
        setDiscovery(data);
      }
    }catch(error){showToast(error instanceof Error?error.message:'Search failed. Please retry.',true)}
    finally{setRecommending(false)}
  };
  const recommend=()=>runSearch('discover');
  const searchJobs=()=>runSearch('jobs');
  const save=async()=>{
    if(guest){
      try{
        await saveGuestPlan(discovery?.destination?.name??'',t,profile,discovery);
        showToast(t==='ru'?'План сохранён на устройстве.':t==='tj'?'Нақша дар дастгоҳ сабт шуд.':'Plan saved on this device.');
      }catch(error){showToast(error instanceof Error?error.message:'Could not save the guest plan.',true)}
      return;
    }
    if(!userId){showToast(t==='ru'?'Войдите, чтобы сохранить маршрут в аккаунте.':t==='en'?'Log in to sync this route to your account.':'Барои сабти нақша ба ҳисоб ворид шавед.',true);return;}
    const result=await savePlan(userId,discovery?.destination?.name??'',t,profile,discovery);
    showToast(result.error?result.error:value('saved',t),Boolean(result.error));
  };
  const socialOpen = tab==='community'||tab==='chats';
  const aiOpen = !moreOpen && !settingsOpen && !accountOpen && (tab==='ask'||tab==='check');
  const moreLabel = {en:'More',ru:'Ещё',tj:'Бештар'}[t];
  const dockTabs:GlassTab[] = [
    {key:'plan',icon:'map-marker-path',label:{en:'Plan',ru:'План',tj:'Нақша'}[t]},
    {key:'jobs',icon:'briefcase-search-outline',label:{en:'Jobs',ru:'Работа',tj:'Кор'}[t]},
    {key:'ask',icon:'message-text-outline',label:{en:'Ask AI',ru:'ИИ',tj:'Ёрдамчӣ'}[t]},
    {key:'sos',icon:'phone-alert-outline',label:'SOS'},
    {key:'more',icon:'dots-horizontal',label:moreLabel},
  ];
  const dockSelection = moreOpen || settingsOpen || accountOpen || tab==='check' || socialOpen || tab==='downloads'
    ? 'more'
    : tab;
  const selectDock = (key:string) => {
    if (key !== 'more') {
      navigateTab(key as Tab);
      return;
    }
    setAccountOpen(false);
    setSettingsOpen(false);
    setMoreOpen(true);
  };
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
    {wide?<View style={[styles.desktopTop,desktop.header]}><View style={styles.brand}><TouchableOpacity accessibilityRole="button" accessibilityLabel={sidebarToggleLabel} accessibilityState={{expanded:!sidebarCollapsed}} onPress={()=>setSidebarCollapsed(v=>!v)} style={{padding:8}}><MaterialCommunityIcons name="menu" size={25} color={C.ink}/></TouchableOpacity><Logo/><View style={styles.topline}/><Text style={[styles.routeTag,desktop.routeTag]}>{value('brandLine',t)}</Text></View><View style={styles.headerRight}><Notifications userId={accountUserId} language={t} onOpen={openMessage}/><ThemeSwitch/><Text style={[styles.syncLabel,desktop.memberBadge]}>{guest?(t==='ru'?'ГОСТЕВОЙ РЕЖИМ':t==='en'?'GUEST MODE':'МЕҲМОНИ'):displayName?.toUpperCase()||'MADADKOR MEMBER'}</Text></View></View>:<View style={styles.mobileTop}><View style={styles.brand}><Logo compact={width<400}/></View><View style={styles.headerRight}><Notifications userId={accountUserId} language={t} onOpen={openMessage}/></View></View>}
    <View style={[styles.body,wide&&styles.bodyWide]}>
      {wide&&<View nativeID={sidebarCollapsed?'sidebar-collapsed':'sidebar-expanded'} accessibilityElementsHidden={sidebarCollapsed} aria-hidden={sidebarCollapsed} style={{width:sidebarCollapsed?0:224,overflow:'hidden'}}>{!sidebarCollapsed&&<ScrollView style={desktop.sidebarScroll} contentContainerStyle={desktop.sidebarContent}>{nav(true)}</ScrollView>}</View>}
      {aiOpen ? <Assistant key={tab+userId} review={tab==='check'} language={t} userId={userId} guest={guest} onLogin={guest?showGuestAiUnavailable:onSignOut}/> : <ScrollView style={styles.scroll} contentContainerStyle={[styles.page,wide&&styles.pageWide,wide&&desktop.page,{paddingBottom:wide?40:24}]} keyboardShouldPersistTaps="handled">
       <MotionView nativeID="workspace-page" key={settingsOpen?'settings':accountOpen?'account':moreOpen?'more':tab}>{moreOpen?<MoreScreen language={t} onSelect={key=>key==='profile'?openProfile():key==='settings'?openSettings():navigateTab(key)}/>:settingsOpen?<SettingsPanel language={t} onLanguage={onLanguage} userId={accountUserId} onAccountDeleted={onAccountDeleted}/>:accountOpen?<View style={{gap:14,width:'100%',maxWidth:600,alignSelf:'center'}}>
         {guest ? <View style={styles.profileCard}><Text style={styles.sectionTitle}>{profileLabel}</Text><TouchableOpacity onPress={onSignOut} style={styles.recommendButton}><Text style={styles.recommendText}>{({en:'Sign in or create an account',ru:'Войти или создать аккаунт',tj:'Ворид шавед ё ҳисоб созед'})[t]}</Text></TouchableOpacity></View>
         : editPublic ? <>
           <TouchableOpacity accessibilityRole="button" onPress={()=>setEditPublic(false)}><Text style={styles.changeLinkText}>← {profileLabel}</Text></TouchableOpacity>
           <People initialEdit language={t} displayName={displayName} userId={userId} onLogin={onSignOut} renderPosts={id=><ProfilePosts language={t} displayName={displayName} userId={userId} profileOwner={id} onLogin={onSignOut}/>}/>
         </> : <AccountPanel onPublicProfile={()=>openProfile(true)} language={t} displayName={displayName} onDone={()=>setAccountOpen(false)} onSignOut={onSignOut}/>}
       </View>:tab==='downloads'?<DownloadsPage language={t}/>:<>
        <View style={hero.panel}>
          <Text role="heading" aria-level={1} style={[styles.pageTitle,hero.title,wide&&hero.desktopTitle]}>
            {tab==='plan'
              ? {en:'Plan a move',ru:'План переезда',tj:'Нақшаи кӯчидан'}[t]
              : tab==='jobs'
                ? {en:'Jobs',ru:'Вакансии',tj:'Ҷойҳои корӣ'}[t]
                : socialOpen
                  ? wide ? (tab==='chats'?chatLabels:postLabels)[t] : {en:'Community',ru:'Сообщество',tj:'Ҷомеа'}[t]
                  : value('sosTitle',t)}
          </Text>
          {tab==='plan'&&<Text style={[styles.pageSub,hero.subtitle]}>{value('plannerIntro',t)}</Text>}
        </View>
        {toast!==''&&<TouchableOpacity nativeID="app-notice" onPress={()=>setToast('')} style={[styles.toast,toastError&&styles.toastError]}><Text style={[styles.toastText,toastError&&styles.toastTextError]}>{toast}　×</Text></TouchableOpacity>}
        {tab==='plan'&&<Planner language={t} onSave={save} profile={profile} onProfile={setProfile} onRecommend={recommend} discovery={discovery} busy={recommending}/>}
        {tab==='jobs'&&<JobSearchScreen language={t} userId={userId} guest={guest} profile={profile} result={discovery} onSearch={searchJobs} onLogin={guest?showGuestAiUnavailable:onSignOut} busy={recommending}/>}
        {socialOpen&&<SocialHub key={initialPeer||tab} initialSection={tab==='chats'?'chats':'news'} showTabs={!wide} initialPeer={initialPeer} onProfile={()=>openProfile(true)} language={t} displayName={displayName} userId={accountUserId} onLogin={onSignOut}/>}
        {tab==='sos'&&<Sos language={t}/>}
       </>}</MotionView>
      </ScrollView>}
    </View>
    {!wide&&<GlassNavigation selected={dockSelection} onSelect={selectDock} tabs={dockTabs}/>}

  </View>
}

function MoreScreen({language,onSelect}:{language:Lang;onSelect:(key:'check'|'community'|'profile'|'settings'|'downloads')=>void}){
 const C=useColors();
 const styles=useScreenStyles();
 const words={
  en:{title:'More',check:'Spot warning signs in an offer.',community:'Read posts or message people.',profile:'View or edit your profile.',settings:'Change your language or theme.'},
  ru:{title:'Ещё',check:'Проверьте предложение на признаки обмана.',community:'Читайте публикации и общайтесь.',profile:'Просмотрите или измените профиль.',settings:'Измените язык или тему.'},
  tj:{title:'Бештар',check:'Пешниҳоди корро санҷед.',community:'Навиштаҳоро хонед ё паём фиристед.',profile:'Профили худро бинед ё тағйир диҳед.',settings:'Забон ё намуди барномаро тағйир диҳед.'},
 }[language];
 const downloadsDescription={en:'Get the Android app.',ru:'Скачайте приложение для Android.',tj:'Барномаро барои Android гиред.'}[language];
 const options=[
  {key:'check' as const,label:value('check',language),description:words.check,icon:'shield-search' as const},
  {key:'community' as const,label:{en:'Posts and chats',ru:'Публикации и чаты',tj:'Навиштаҳо ва суҳбатҳо'}[language],description:words.community,icon:'forum-outline' as const},
  {key:'downloads' as const,label:appsLabels[language],description:downloadsDescription,icon:'download-outline' as const},
  {key:'profile' as const,label:{en:'Profile',ru:'Профиль',tj:'Профил'}[language],description:words.profile,icon:'account-circle-outline' as const},
  {key:'settings' as const,label:{en:'Settings',ru:'Настройки',tj:'Танзимот'}[language],description:words.settings,icon:'cog-outline' as const},
 ];
 return <View style={{gap:14}}>
  <Text role="heading" aria-level={1} style={[styles.pageTitle,{fontSize:26,lineHeight:34,marginTop:0}]}>{words.title}</Text>
  <View style={{backgroundColor:C.white,borderWidth:1,borderColor:C.line,borderRadius:14,overflow:'hidden'}}>
   {options.map((option,index)=><TouchableOpacity key={option.key} accessibilityRole="button" onPress={()=>onSelect(option.key)} style={{flexDirection:'row',alignItems:'center',gap:12,minHeight:64,padding:13,borderTopWidth:index?1:0,borderColor:C.line}}>
    <MaterialCommunityIcons name={option.icon} size={22} color={C.violet}/>
    <View style={{flex:1,minWidth:0,gap:3}}>
      <Text style={{fontFamily:'PlusJakartaSans_700Bold',fontSize:15,color:C.ink}}>{option.label}</Text>
      <Text style={{fontFamily:'PlusJakartaSans_400Regular',fontSize:14,lineHeight:20,color:C.muted}}>{option.description}</Text>
    </View>
    <MaterialCommunityIcons name="chevron-right" size={20} color={C.muted}/>
   </TouchableOpacity>)}
  </View>
 </View>;
}

type RouteFinance = {
  kind: 'income' | 'upfront' | 'monthly';
  label: string;
  amount: string;
  url: string;
};

function RouteBudget({ language, salary, startingCost, budget, finances }: {
  language: Lang;
  salary?: string;
  startingCost?: string;
  budget: string;
  finances?: RouteFinance[];
}) {
  const styles = useScreenStyles();
  const labels = {
    en: { title: 'Income and expenses', budget: 'Your budget (USD)', pay: 'Estimated pay', cost: 'Estimated starting cost', income: 'Income', upfront: 'One-time expenses', monthly: 'Monthly expenses', source: 'Source', empty: 'No sourced estimates are available for this route yet.' },
    ru: { title: 'Доходы и расходы', budget: 'Ваш бюджет (USD)', pay: 'Оценка зарплаты', cost: 'Примерные расходы на старте', income: 'Доходы', upfront: 'Разовые расходы', monthly: 'Ежемесячные расходы', source: 'Источник', empty: 'Для этого маршрута пока нет оценок с источниками.' },
    tj: { title: 'Даромад ва хароҷот', budget: 'Буҷети шумо (USD)', pay: 'Маоши тахминӣ', cost: 'Хароҷоти тахминии оғоз', income: 'Даромад', upfront: 'Хароҷоти якдафъаина', monthly: 'Хароҷоти моҳона', source: 'Манбаъ', empty: 'Барои ин масир ҳоло ҳисобҳои бо манбаъ тасдиқшуда дастрас нестанд.' },
  }[language];
  const items = Array.isArray(finances) ? finances : [];
  return <View style={{ gap: 8 }}>
    <Text accessibilityRole="header" style={styles.sectionTitle}>{labels.title}</Text>
    {!!budget.trim() && <Text style={styles.profileLabel}>{labels.budget}: {budget}</Text>}
    {!!salary && <Text style={styles.profileLabel}>{labels.pay}: {salary}</Text>}
    {!!startingCost && <Text style={styles.profileLabel}>{labels.cost}: {startingCost}</Text>}
    {!items.length && !salary && !startingCost && <Text style={styles.profileHint}>{labels.empty}</Text>}
    {(['income', 'upfront', 'monthly'] as const).map(kind => {
      const group = items.filter(item => item?.kind === kind);
      if (!group.length) return null;
      return <View key={kind} style={{ gap: 6 }}>
        <Text accessibilityRole="header" style={styles.profileLabel}>{labels[kind]}</Text>
        {group.map((item, index) => <View key={`${item.label}-${index}`} style={styles.recommendation}>
          <Text style={styles.profileLabel}>{item.label}</Text>
          <Text style={styles.profileHint}>{item.amount}</Text>
          <TouchableOpacity accessibilityRole="link" accessibilityLabel={`${labels.source} · ${item.label}`}
            onPress={() => void Linking.openURL(item.url)}>
            <Text style={styles.changeLinkText}>{labels.source} ↗</Text>
          </TouchableOpacity>
        </View>)}
      </View>;
    })}
  </View>;
}

function Planner({language,onSave,profile,onProfile,onRecommend,discovery,busy}:{language:Lang;onSave:()=>void;profile:MigrationProfile;onProfile:(p:MigrationProfile)=>void;onRecommend:()=>void;discovery:any|null;busy:boolean}){
 const C = useColors();
 const styles = useScreenStyles();

 const {width}=useWindowDimensions();
 const words={
  en:{education:'Education and training',educationHint:'School, college, degree, or training',skills:'Skills and experience',skillsHint:'Cooking, driving, welding',work:'Work preference',workHint:'Seasonal, full-time, remote, or flexible',languages:'Languages and level',languagesHint:'Tajik fluent, Russian B1',timeline:'When could you travel?',timelineHint:'As soon as possible, in 2 months',budget:'Available budget (USD)',budgetHint:'Money for travel and settling',button:'Find countries and jobs',busy:'Searching current sources…',match:'AI DESTINATION MATCH',alternatives:'Other possible matches',source:'Open source',safety:'Check all job and visa details on official sources before making plans.'},
  ru:{education:'Образование и обучение',educationHint:'Школа, колледж, диплом или курсы',skills:'Навыки и опыт',skillsHint:'Готовка, вождение, сварка',work:'Предпочтительный формат работы',workHint:'Сезонная, полная занятость, удалённо',languages:'Языки и уровень',languagesHint:'Таджикский свободно, русский B1',timeline:'Когда вы готовы ехать?',timelineHint:'Как можно скорее, через 2 месяца',budget:'Доступный бюджет (USD)',budgetHint:'На дорогу и первые расходы',button:'Подобрать страну и вакансии',busy:'Ищем актуальные источники…',match:'ПОДХОДЯЩЕЕ НАПРАВЛЕНИЕ',alternatives:'Другие варианты',source:'Открыть источник',safety:'Перед поездкой проверьте вакансии и правила на официальных сайтах.'},
  tj:{education:'Маълумот ва омӯзиш',educationHint:'Мактаб, коллеҷ, диплом ё курсҳо',skills:'Малака ва таҷриба',skillsHint:'Пухтупаз, ронандагӣ, кафшергарӣ',work:'Навъи кори дилхоҳ',workHint:'Мавсимӣ, доимӣ, фосилавӣ',languages:'Забонҳо ва сатҳ',languagesHint:'Тоҷикӣ озод, русӣ B1',timeline:'Кай сафар карда метавонед?',timelineHint:'Ҳарчи зудтар ё пас аз 2 моҳ',budget:'Буҷети дастрас (USD)',budgetHint:'Барои роҳкиро ва хароҷоти аввал',button:'Кишвар ва ҷойи кори мувофиқро ёбед',busy:'Манбаъҳои ҷориро меҷӯем…',match:'КИШВАРИ МУВОФИҚИ AI',alternatives:'Интихобҳои дигар',source:'Дидани манбаъ',safety:'Пеш аз қарор маълумоти кор ва раводидро дар манбаъҳои расмӣ санҷед.'}
 }[language];
 const routeFields = {
   en: ['Citizenship', 'Country of citizenship', 'Current residence', 'Country you live in'],
   ru: ['Гражданство', 'Страна гражданства', 'Место проживания', 'Страна, в которой вы живёте'],
   tj: ['Шаҳрвандӣ', 'Кишвари шаҳрвандӣ', 'Ҷойи зист', 'Кишваре, ки дар он зиндагӣ мекунед'],
 }[language];
 const groups = {en:['Work and skills','Travel and budget'],ru:['Работа и навыки','Поездка и бюджет'],tj:['Кор ва малакаҳо','Сафар ва буҷа']}[language];
 type ProfileField = [keyof MigrationProfile, string, string];
 const workFields:ProfileField[] = [
   ['education',words.education,words.educationHint],
   ['skills',words.skills,words.skillsHint],
   ['workType',words.work,words.workHint],
   ['languages',words.languages,words.languagesHint],
 ];
 const travelFields:ProfileField[] = [
   ['citizenship',routeFields[0],routeFields[1]],
   ['residence',routeFields[2],routeFields[3]],
   ['timeline',words.timeline,words.timelineHint],
   ['budget',words.budget,words.budgetHint],
 ];
 const destination=discovery?.destination;
 return <View>
  <View style={[styles.profileCard,{marginTop:0,gap:16}]}>
   {[workFields,travelFields].map((fields,index)=><View key={groups[index]} style={{gap:8}}>
    <Text role="heading" aria-level={2} style={[styles.sectionTitle,{marginTop:0}]}>{groups[index]}</Text>
    <View style={styles.formGrid}>
      {fields.map(([key,label,placeholder])=><View key={key} style={[styles.formField,width>=720&&styles.formFieldHalf]}>
        <Text style={styles.profileLabel}>{label}</Text>
        <TextInput accessibilityLabel={label} keyboardType={key==='budget'?'numeric':'default'}
          value={profile[key]} onChangeText={v=>onProfile({...profile,[key]:v})}
          placeholder={placeholder} placeholderTextColor={C.muted} style={styles.profileInput}/>
      </View>)}
    </View>
   </View>)}
   <TouchableOpacity accessibilityRole="button" onPress={onRecommend} disabled={busy} style={[styles.recommendButton,{marginTop:0},busy&&styles.recommendButtonBusy]}><Text style={styles.recommendText}>{busy?words.busy:words.button}</Text></TouchableOpacity>
   <Text style={[styles.formFootnote,{marginTop:0}]}><MaterialCommunityIcons name="lock-outline" size={13} color={C.muted}/>　{language==='ru'?'Не указывайте номер паспорта или другие документы.':language==='tj'?'Рақами шиноснома ё маълумоти ҳуҷҷатҳоро нанависед.':'Don’t enter passport numbers or identity documents.'}</Text>
  </View>
  {!busy&&discovery?.searchUnavailable&&<View style={styles.profileCard}>
    <Text accessibilityRole="status" style={styles.profileHint}>{discovery.note}</Text>
    <SearchFallback language={language} showPermits/>
  </View>}
  {!busy&&!destination&&!discovery?.searchUnavailable&&!!discovery?.note&&<View style={styles.profileCard}><Text accessibilityRole="status" style={styles.profileHint}>{discovery.note}</Text></View>}
  {destination&&<View nativeID="destination-result" style={styles.profileCard}><Text style={styles.cardKicker}>{words.match}</Text><Text style={styles.destinationName}>{destination.name}</Text><Text style={styles.profileHint}>{destination.reason}</Text><DifficultyRating language={language} assessment={destination}/><RouteBudget language={language} salary={destination.salary} startingCost={destination.estimated_cost} budget={profile.budget} finances={destination.finances}/><VisaGuide language={language} guide={destination.guide}/>{Array.isArray(destination.checks)&&destination.checks.map((item:any,i:number)=><View key={i} style={styles.recommendation}><Text style={styles.profileHint}>{item.text}</Text>{item.url&&<TouchableOpacity onPress={()=>Linking.openURL(item.url)}><Text style={styles.changeLinkText}>{words.source} ↗</Text></TouchableOpacity>}</View>)}{Array.isArray(discovery.alternatives)&&discovery.alternatives.length>0&&<><Text style={[styles.sectionTitle,{marginTop:14}]}>{words.alternatives}</Text>{discovery.alternatives.map((a:any,i:number)=><View key={i} style={styles.recommendation}><Text style={styles.recommendName}>{a.name}</Text><Text style={styles.profileHint}>{a.reason}</Text><DifficultyRating language={language} assessment={a}/></View>)}</>}<Text style={styles.legalNote}>{(!discovery.searchUnavailable&&discovery.note)||words.safety}</Text><TouchableOpacity onPress={onSave} style={styles.saveButton}><Text style={styles.saveText}>{value('save',language)}　↗</Text></TouchableOpacity></View>}

  {Array.isArray(discovery?.jobs) && <JobResults jobs={discovery.jobs} language={language} showHeading/>}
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
  panel: { gap:4,marginBottom:14 },
  title: { color:C.ink,marginTop:0,fontSize:26,lineHeight:34,letterSpacing:-.5 },
  desktopTitle: { fontSize:32,lineHeight:42 },
  subtitle: { color:C.inkSoft,marginTop:0,fontSize:15,lineHeight:22 },
});

const make_desktop = (C: ReturnType<typeof useColors>) => StyleSheet.create({
  sidebarScroll: { flex:1 },
  sidebarContent: { flexGrow:1 },
  sidebar: { height:'auto',flexGrow:1,width:224,minWidth:224,flexBasis:224,backgroundColor:C.white,borderRightColor:C.clayHighlight,paddingTop:24,shadowColor:C.clayShadow,shadowOpacity:.3,shadowRadius:14,shadowOffset:{width:4,height:0},elevation:2,boxShadow:`5px 0px 14px ${C.clayShadow}, -2px 0px 8px ${C.clayHighlight}` },
  sidebarSelection: {
    position:'absolute',top:44,left:14,right:14,height:52,borderRadius:16,
    backgroundColor:C.violetLight,borderLeftWidth:3,borderLeftColor:C.violet,
  },
  sidebarSection: { color:C.muted },
  sidebarItemSelected: { backgroundColor:C.violetLight,borderRadius:15 },
  sidebarItemText: { color:C.inkSoft },
  sidebarItemTextActive: { color:C.violet,fontFamily:'PlusJakartaSans_700Bold' },
  sidebarSeparator: { backgroundColor:C.line },
  header: { height:70,paddingHorizontal:24,backgroundColor:C.white,borderColor:C.clayHighlight,shadowColor:C.clayShadow,shadowOpacity:.3,shadowRadius:12,shadowOffset:{width:0,height:4},elevation:2,zIndex:1,boxShadow:`0px 5px 14px ${C.clayShadow}, 0px -2px 6px ${C.clayHighlight}` },
  routeTag: { color:C.muted,fontSize:11,letterSpacing:.7 },
  memberBadge: {
    backgroundColor:C.paper,borderRadius:12,paddingHorizontal:12,paddingVertical:8,
    fontSize:10,letterSpacing:.6,maxWidth:160,
  },
  page: { maxWidth:1180,paddingHorizontal:32,paddingTop:28 },
});
