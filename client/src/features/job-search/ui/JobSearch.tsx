import { MotionPress as TouchableOpacity } from '../../../shared/ui/NativeMotion';
import { ActivityIndicator, Linking, StyleSheet, Text, View } from 'react-native';
import { claySurface, useColors } from '../../../shared/lib/theme';
import type { Lang } from '../../../shared/lib/data';
import { DifficultyRating, VisaGuide } from '../../migration-guidance';
import SearchFallback from './SearchFallback';
import type { MigrationProfile } from '../../../entities/migration-plan';

export type Job = {
  title: string;
  employer?: string;
  country?: string;
  summary?: string;
  posted?: string;
  salary?: string;
  work_type?: string;
  requirements?: string;
  sponsorship?: string;
  url?: string;
  match_rating?: number | null;
  match_reason?: string;
};

const jobCopy = {
  en: { rating: 'Profile match', noPay: 'Not listed', salary: 'Salary', work_type: 'Work type', requirements: 'Requirements', sponsorship: 'Work permit support', open: 'Open original listing', matches: 'Matching jobs' },
  ru: { rating: 'Соответствие профилю', noPay: 'Не указана в объявлении', salary: 'Зарплата', work_type: 'Формат работы', requirements: 'Требования', sponsorship: 'Помощь с разрешением на работу', open: 'Открыть вакансию', matches: 'Подходящие вакансии' },
  tj: { rating: 'Мувофиқат ба профил', noPay: 'Дар эълон нишон дода нашудааст', salary: 'Маош', work_type: 'Навъи кор', requirements: 'Талабот', sponsorship: 'Кумак барои гирифтани иҷозати кор', open: 'Кушодани эълон', matches: 'Ҷойҳои кори мувофиқ' },
};

const detailFields = ['work_type', 'requirements', 'sponsorship'] as const;

export function JobResults({ jobs, language, showHeading = false }: { jobs: Job[]; language: Lang; showHeading?: boolean }) {
  const C = useColors();
  const s = make_s(C);
  const copy = jobCopy[language];
  if (!jobs.length) return null;

  return <View style={{ gap: 10, paddingTop: 12 }}>
    {showHeading && <Text accessibilityRole="header" style={s.matchName}>{copy.matches}</Text>}
    {jobs.map((job, index) => {
      const meta = [job.employer, job.country, job.posted].filter(Boolean).join(' · ');
      const url = job.url;
      const rating = job.match_rating;
      const hasRating = typeof rating === 'number' && Number.isInteger(rating) && rating >= 1 && rating <= 5;
      return <View nativeID={`job-${index}`} key={`${url}-${index}`} style={s.job}>
        <Text style={s.jobTitle}>{job.title}</Text>
        {!!meta && <Text style={s.employer}>{meta}</Text>}
        {hasRating && <Text style={s.employer} accessibilityLabel={`${copy.rating} ${rating}/5`}>
          {copy.rating} · {'★'.repeat(rating)}{'☆'.repeat(5 - rating)} {rating}/5
        </Text>}
        {hasRating && !!job.match_reason && <Text style={s.jobSummary}>{job.match_reason}</Text>}
        <Text style={s.jobSummary}>
          <Text style={s.detailLabel}>{copy.salary}: </Text>{(typeof job.salary === 'string' && job.salary.trim()) || copy.noPay}
        </Text>
        {detailFields.map(field => {
          const detail = job[field];
          if (typeof detail !== 'string' || !detail.trim()) return null;
          return <Text key={field} style={s.jobSummary}>
            <Text style={s.detailLabel}>{copy[field]}: </Text>{detail}
          </Text>;
        })}
        {!!job.summary && <Text style={s.jobSummary}>{job.summary}</Text>}
        {url && <TouchableOpacity accessibilityRole="link" onPress={() => void Linking.openURL(url)}>
          <Text style={s.link}>{copy.open} ↗</Text>
        </TouchableOpacity>}
      </View>;
    })}
  </View>;
}
type Props = { language: Lang; userId?: string; guest: boolean; profile: MigrationProfile; result: any | null; onSearch: () => void; onLogin: () => void; busy: boolean };
export default function JobSearchScreen({ language, userId, guest, result, onSearch, onLogin, busy }: Props) {
 const C = useColors();
 const s = make_s(C);

  const copy = {
    en: { signIn: 'Sign in to find jobs', guestAccess: 'Enable online guest access', search: 'Find jobs' },
    ru: { signIn: 'Войти для поиска работы', guestAccess: 'Настроить онлайн-доступ гостя', search: 'Найти вакансии' },
    tj: { signIn: 'Барои ёфтани кор ворид шавед', guestAccess: 'Фаъол кардани дастрасии меҳмон', search: 'Ёфтани кор' },
  }[language];
  const words={
   en:{busy:'Searching current listings…',match:'AI destination match',empty:'Complete your profile in My plan, then search for matching jobs here.',none:'No matching listings were found. Refine your skills or travel timing in My plan and try again.',note:'Listings and eligibility can change. Check the original page, posting date, visa rules and fees before applying.'},
   ru:{busy:'Поиск актуальных вакансий…',match:'Подходящее направление',empty:'Заполните профиль в разделе «План», затем найдите подходящие вакансии здесь.',none:'Подходящих вакансий нет. Уточните навыки или сроки в разделе «План» и повторите поиск.',note:'Вакансии и требования меняются. Проверьте исходную страницу, дату публикации, правила визы и сборы.'},
   tj:{busy:'Ҷустуҷӯи эълонҳои ҷорӣ…',match:'Кишвари мувофиқ',empty:'Дар бахши «Нақша» профилро пур кунед, сипас дар ин ҷо кор ҷӯед.',none:'Кори мувофиқ ёфт нашуд. Малака ё вақти сафарро дар «Нақша» дақиқ кунед.',note:'Эълонҳо ва талабот тағйир меёбанд. Саҳифаи аслӣ, сана, раводид ва пардохтҳоро санҷед.'}
  }[language];
  const jobs: Job[] = Array.isArray(result?.jobs) ? result.jobs : [];
  return <View style={s.wrap}>
    <TouchableOpacity accessibilityRole="button" disabled={busy} onPress={userId?onSearch:onLogin} style={s.searchBtn}>
      {busy&&<ActivityIndicator color={C.onAccent}/>}
      <Text style={s.searchText}>{busy ? words.busy : userId ? copy.search : guest ? copy.guestAccess : copy.signIn}</Text>
    </TouchableOpacity>
    {result?.destination?.name&&<View style={s.match}><Text style={s.matchLabel}>{words.match}</Text><Text style={s.matchName}>{result.destination.name}</Text><Text style={s.sub}>{result.destination.reason}</Text><DifficultyRating language={language} assessment={result.destination}/></View>}
    {result?.note&&<Text accessibilityRole="status" style={s.note}>{result.note}</Text>}
    {result?.searchUnavailable&&<SearchFallback language={language}/>}
    <JobResults jobs={jobs} language={language}/>
    {userId && !busy && jobs.length === 0 && !result?.note && <Text style={s.empty}>{result ? words.none : words.empty}</Text>}
    {result?.destination?.guide?.length > 0 && <VisaGuide language={language} guide={result.destination.guide}/>}
    <Text style={s.disclaimer}>{words.note}</Text>
  </View>
}
const make_s = (C: ReturnType<typeof useColors>) => StyleSheet.create({wrap:{...claySurface(C,2),borderRadius:22,padding:16},sub:{fontFamily:'PlusJakartaSans_400Regular',fontSize:16.0,color:C.inkSoft,marginTop:4,lineHeight:23.0},searchBtn:{minHeight:48,paddingHorizontal:12,paddingVertical:8,borderRadius:13,backgroundColor:C.violet,flexDirection:'row',gap:8,alignItems:'center',justifyContent:'center'},searchText:{textAlign:'center',flexShrink:1,fontFamily:'PlusJakartaSans_700Bold',fontSize:16.0,color:C.onAccent},match:{backgroundColor:C.violetLight,padding:13,borderRadius:15,marginTop:12},matchLabel:{fontFamily:'PlusJakartaSans_700Bold',fontSize:14,color:C.violet,letterSpacing:1},matchName:{fontFamily:'PlusJakartaSans_800ExtraBold',fontSize:21.0,color:C.ink,marginTop:5},note:{fontFamily:'PlusJakartaSans_600SemiBold',color:C.inkSoft,fontSize:14,lineHeight:20,marginTop:11},empty:{fontFamily:'PlusJakartaSans_400Regular',color:C.muted,fontSize:14,paddingVertical:16},job:{backgroundColor:C.paper,borderRadius:15,padding:13},jobTitle:{fontFamily:'PlusJakartaSans_700Bold',fontSize:19.0,color:C.ink},employer:{fontFamily:'PlusJakartaSans_600SemiBold',fontSize:14,color:C.violet,marginTop:4},jobSummary:{fontFamily:'PlusJakartaSans_400Regular',fontSize:16.0,color:C.inkSoft,lineHeight:24.0,marginTop:7},detailLabel:{fontFamily:'PlusJakartaSans_700Bold',color:C.ink},link:{fontFamily:'PlusJakartaSans_700Bold',fontSize:16.0,color:C.violet,marginTop:9},disclaimer:{fontFamily:'PlusJakartaSans_400Regular',fontSize:14,color:C.muted,lineHeight:21.0,marginTop:12}});
