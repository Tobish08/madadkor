import { MotionPress as TouchableOpacity } from '../../../shared/ui/NativeMotion';
import { ActivityIndicator, Linking, StyleSheet, Text, View } from 'react-native';
import { claySurface, useColors } from '../../../shared/lib/theme';
import type { Lang } from '../../../shared/lib/data';
import { DifficultyRating, VisaGuide } from '../../migration-guidance';
import type { MigrationProfile } from '../../../entities/migration-plan';

type Job = { title: string; employer?: string; country?: string; summary?: string; posted?: string; url?: string };
type Props = { language: Lang; userId?: string; guest: boolean; demo?:boolean; profile: MigrationProfile; result: any | null; onSearch: () => void; onLogin: () => void; busy: boolean };
export default function JobSearchScreen({ language, userId, guest, demo=false, result, onSearch, onLogin, busy }: Props) {
 const C = useColors();
 const s = make_s(C);

  const copy = {
    en: { signIn: 'Sign in to find jobs', guestAccess: 'Enable online guest access', search: 'Find jobs', demo:'Sample listings · read-only' },
    ru: { signIn: 'Войти для поиска работы', guestAccess: 'Настроить онлайн-доступ гостя', search: 'Найти вакансии', demo:'Примеры вакансий · только просмотр' },
    tj: { signIn: 'Барои ёфтани кор ворид шавед', guestAccess: 'Фаъол кардани дастрасии меҳмон', search: 'Ёфтани кор', demo:'Намунаи корҳо · танҳо тамошо' },
  }[language];
  const words={
   en:{busy:'Searching current listings…',match:'AI destination match',open:'Open original listing',empty:'Complete your profile in My plan, then search for matching jobs here.',none:'No matching listings were found. Refine your skills or travel timing in My plan and try again.',note:'Listings and eligibility can change. Check the original page, posting date, visa rules and fees before applying.',demoNote:'All listings above are fictional samples. No live search was run.'},
   ru:{busy:'Поиск актуальных вакансий…',match:'Подходящее направление',open:'Открыть вакансию',empty:'Заполните профиль в разделе «План», затем найдите подходящие вакансии здесь.',none:'Подходящих вакансий нет. Уточните навыки или сроки в разделе «План» и повторите поиск.',note:'Вакансии и требования меняются. Проверьте исходную страницу, дату публикации, правила визы и сборы.',demoNote:'Все вакансии выше — вымышленные примеры. Поиск в интернете не выполнялся.'},
   tj:{busy:'Ҷустуҷӯи эълонҳои ҷорӣ…',match:'Кишвари мувофиқ',open:'Кушодани эълон',empty:'Дар бахши «Нақша» профилро пур кунед, сипас дар ин ҷо кор ҷӯед.',none:'Кори мувофиқ ёфт нашуд. Малака ё вақти сафарро дар «Нақша» дақиқ кунед.',note:'Эълонҳо ва талабот тағйир меёбанд. Саҳифаи аслӣ, сана, раводид ва пардохтҳоро санҷед.',demoNote:'Ҳамаи корҳо намунавӣ ва сохтаанд. Ҷустуҷӯи воқеӣ иҷро нашуд.'}
  }[language];
  const jobs: Job[] = Array.isArray(result?.jobs) ? result.jobs : [];
  return <View style={s.wrap}>
    <TouchableOpacity accessibilityRole="button" disabled={demo||busy} onPress={userId?onSearch:onLogin} style={s.searchBtn}>
      {busy&&<ActivityIndicator color={C.onAccent}/>}
      <Text style={s.searchText}>{busy ? words.busy : demo ? copy.demo : userId ? copy.search : guest ? copy.guestAccess : copy.signIn}</Text>
    </TouchableOpacity>
    {result?.destination?.name&&<View style={s.match}><Text style={s.matchLabel}>{words.match}</Text><Text style={s.matchName}>{result.destination.name}</Text><Text style={s.sub}>{result.destination.reason}</Text><DifficultyRating language={language} assessment={result.destination}/></View>}
    {result?.note&&<Text style={s.note}>{result.note}</Text>}
    <View style={{gap:10,paddingTop:12}}>{jobs.map((job,i)=><View nativeID={`job-${i}`} key={`${job.url}-${i}`} style={s.job}><Text style={s.jobTitle}>{job.title}</Text><Text style={s.employer}>{[job.employer,job.country,job.posted].filter(Boolean).join(' · ')}</Text><Text style={s.jobSummary}>{job.summary}</Text>{job.url&&<TouchableOpacity onPress={()=>Linking.openURL(job.url!)}><Text style={s.link}>{words.open} ↗</Text></TouchableOpacity>}</View>)}{userId&&!busy&&jobs.length===0&&!result?.note&&<Text style={s.empty}>{result?words.none:words.empty}</Text>}</View>
    {result?.destination?.guide?.length > 0 && <VisaGuide language={language} guide={result.destination.guide}/>}
    <Text style={s.disclaimer}>{demo?words.demoNote:words.note}</Text>
  </View>
}
const make_s = (C: ReturnType<typeof useColors>) => StyleSheet.create({wrap:{...claySurface(C,2),borderRadius:22,padding:16},sub:{fontFamily:'PlusJakartaSans_400Regular',fontSize:16.0,color:C.inkSoft,marginTop:4,lineHeight:23.0},searchBtn:{minHeight:48,paddingHorizontal:12,paddingVertical:8,borderRadius:13,backgroundColor:C.violet,flexDirection:'row',gap:8,alignItems:'center',justifyContent:'center'},searchText:{textAlign:'center',flexShrink:1,fontFamily:'PlusJakartaSans_700Bold',fontSize:16.0,color:C.onAccent},match:{backgroundColor:C.violetLight,padding:13,borderRadius:15,marginTop:12},matchLabel:{fontFamily:'PlusJakartaSans_700Bold',fontSize:14,color:C.violet,letterSpacing:1},matchName:{fontFamily:'PlusJakartaSans_800ExtraBold',fontSize:21.0,color:C.ink,marginTop:5},note:{fontFamily:'PlusJakartaSans_600SemiBold',color:C.inkSoft,fontSize:14,lineHeight:20,marginTop:11},empty:{fontFamily:'PlusJakartaSans_400Regular',color:C.muted,fontSize:14,paddingVertical:16},job:{backgroundColor:C.paper,borderRadius:15,padding:13},jobTitle:{fontFamily:'PlusJakartaSans_700Bold',fontSize:19.0,color:C.ink},employer:{fontFamily:'PlusJakartaSans_600SemiBold',fontSize:14,color:C.violet,marginTop:4},jobSummary:{fontFamily:'PlusJakartaSans_400Regular',fontSize:16.0,color:C.inkSoft,lineHeight:24.0,marginTop:7},link:{fontFamily:'PlusJakartaSans_700Bold',fontSize:16.0,color:C.violet,marginTop:9},disclaimer:{fontFamily:'PlusJakartaSans_400Regular',fontSize:14,color:C.muted,lineHeight:21.0,marginTop:12}});
