import { MotionPress as TouchableOpacity } from '../../../shared/ui/NativeMotion';
import { ActivityIndicator, Linking, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useColors } from '../../../shared/lib/theme';
import type { Lang } from '../../../shared/lib/data';
import { DifficultyRating, VisaGuide } from '../../migration-guidance';
import type { MigrationProfile } from '../../../entities/migration-plan';

type Job = { title: string; employer?: string; country?: string; summary?: string; posted?: string; url?: string };
type Props = { language: Lang; userId?: string; profile: MigrationProfile; result: any | null; onSearch: () => void; busy: boolean };
export default function JobSearchScreen({ language, userId, result, onSearch, busy }: Props) {
 const C = useColors();
 const s = make_s(C);

  const copy = { en: ['Worldwide job matches', 'AI checks live public listings against your profile.', 'Sign in to search current listings.', 'Search for jobs worldwide'], ru: ['Вакансии по всему миру', 'AI проверяет актуальные вакансии с учётом вашего профиля.', 'Войдите, чтобы искать актуальные вакансии.', 'Найти вакансии по всему миру'], tj: ['Ҷойҳои корӣ дар ҷаҳон', 'AI эълонҳои ҷориро аз рӯи профили шумо месанҷад.', 'Барои ҷустуҷӯи эълонҳои ҷорӣ ворид шавед.', 'Ҷустуҷӯи кор дар ҷаҳон'] }[language];
  const words={
   en:{busy:'Searching current listings…',match:'AI destination match',open:'Open original listing',empty:'Complete your profile in My plan, then search for matching jobs here.',none:'No matching listings were found. Refine your skills or travel timing in My plan and try again.',note:'Listings and eligibility can change. Check the original page, posting date, visa rules and fees before applying.'},
   ru:{busy:'Поиск актуальных вакансий…',match:'Подходящее направление',open:'Открыть вакансию',empty:'Заполните профиль в разделе «План», затем найдите подходящие вакансии здесь.',none:'Подходящих вакансий нет. Уточните навыки или сроки в разделе «План» и повторите поиск.',note:'Вакансии и требования меняются. Проверьте исходную страницу, дату публикации, правила визы и сборы.'},
   tj:{busy:'Ҷустуҷӯи эълонҳои ҷорӣ…',match:'Кишвари мувофиқ',open:'Кушодани эълон',empty:'Дар бахши «Нақша» профилро пур кунед, сипас дар ин ҷо кор ҷӯед.',none:'Кори мувофиқ ёфт нашуд. Малака ё вақти сафарро дар «Нақша» дақиқ кунед.',note:'Эълонҳо ва талабот тағйир меёбанд. Саҳифаи аслӣ, сана, раводид ва пардохтҳоро санҷед.'}
  }[language];
  const jobs: Job[] = Array.isArray(result?.jobs) ? result.jobs : [];
  return <View style={s.wrap}><View style={s.intro}><View style={s.icon}><MaterialCommunityIcons name="briefcase-search-outline" size={22} color={C.violet}/></View><View style={{flex:1}}><Text style={s.title}>{copy[0]}</Text><Text style={s.sub}>{copy[1]}</Text></View></View>
    {!userId ? <Text style={s.note}>{copy[2]}</Text> : <TouchableOpacity disabled={busy} onPress={onSearch} style={s.searchBtn}>{busy ? <ActivityIndicator color={C.onAccent}/> : <MaterialCommunityIcons name="magnify" size={18} color={C.onAccent}/>}<Text style={s.searchText}>{busy ? words.busy : copy[3]}</Text></TouchableOpacity>}
    {result?.destination?.name&&<View style={s.match}><Text style={s.matchLabel}>{words.match}</Text><Text style={s.matchName}>{result.destination.name}</Text><Text style={s.sub}>{result.destination.reason}</Text><DifficultyRating language={language} assessment={result.destination}/></View>}
    {result?.note&&<Text style={s.note}>{result.note}</Text>}
    <View style={{gap:10,paddingTop:12}}>{jobs.map((job,i)=><View nativeID={`job-${i}`} key={`${job.url}-${i}`} style={s.job}><Text style={s.jobTitle}>{job.title}</Text><Text style={s.employer}>{[job.employer,job.country,job.posted].filter(Boolean).join(' · ')}</Text><Text style={s.jobSummary}>{job.summary}</Text>{job.url&&<TouchableOpacity onPress={()=>Linking.openURL(job.url!)}><Text style={s.link}>{words.open} ↗</Text></TouchableOpacity>}</View>)}{!busy&&jobs.length===0&&<Text style={s.empty}>{result?words.none:words.empty}</Text>}</View>
    {result?.destination?.guide?.length > 0 && <VisaGuide language={language} guide={result.destination.guide}/>}
    <Text style={s.disclaimer}>{words.note}</Text>
  </View>
}
const make_s = (C: ReturnType<typeof useColors>) => StyleSheet.create({wrap:{backgroundColor:C.white,borderWidth:1,borderColor:C.line,borderRadius:22,padding:16},intro:{flexDirection:'row',gap:11,alignItems:'center',marginBottom:15},icon:{width:42,height:42,borderRadius:14,backgroundColor:C.violetLight,alignItems:'center',justifyContent:'center'},title:{fontFamily:'PlusJakartaSans_700Bold',fontSize:19.0,color:C.ink},sub:{fontFamily:'PlusJakartaSans_400Regular',fontSize:16.0,color:C.inkSoft,marginTop:4,lineHeight:23.0},searchBtn:{height:47,borderRadius:13,backgroundColor:C.violet,flexDirection:'row',gap:8,alignItems:'center',justifyContent:'center'},searchText:{fontFamily:'PlusJakartaSans_700Bold',fontSize:16.0,color:C.onAccent},match:{backgroundColor:C.violetLight,padding:13,borderRadius:15,marginTop:12},matchLabel:{fontFamily:'PlusJakartaSans_700Bold',fontSize:14,color:C.violet,letterSpacing:1},matchName:{fontFamily:'PlusJakartaSans_800ExtraBold',fontSize:21.0,color:C.ink,marginTop:5},note:{fontFamily:'PlusJakartaSans_600SemiBold',color:C.inkSoft,fontSize:14,lineHeight:20,marginTop:11},empty:{fontFamily:'PlusJakartaSans_400Regular',color:C.muted,fontSize:14,paddingVertical:16},job:{backgroundColor:C.paper,borderRadius:15,padding:13},jobTitle:{fontFamily:'PlusJakartaSans_700Bold',fontSize:19.0,color:C.ink},employer:{fontFamily:'PlusJakartaSans_600SemiBold',fontSize:14,color:C.violet,marginTop:4},jobSummary:{fontFamily:'PlusJakartaSans_400Regular',fontSize:16.0,color:C.inkSoft,lineHeight:24.0,marginTop:7},link:{fontFamily:'PlusJakartaSans_700Bold',fontSize:16.0,color:C.violet,marginTop:9},disclaimer:{fontFamily:'PlusJakartaSans_400Regular',fontSize:14,color:C.muted,lineHeight:21.0,marginTop:12}});
