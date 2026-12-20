import { Linking, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { Lang } from '../../../shared/lib/data';
import { useColors } from '../../../shared/lib/theme';
import { MotionPress } from '../../../shared/ui/NativeMotion';

const copy = {
  en: {
    difficulty: 'Difficulty of moving and applying',
    levels: ['Straightforward', 'Manageable', 'Moderate', 'Difficult', 'Very difficult'],
    unknown: 'No rating yet',
    refresh: 'Run a new search from Plan with your citizenship and country of residence to get a rating.',
    caution: 'AI estimate of effort. Confirm your eligibility with the immigration authority.',
    guide: 'Visa and work application guide',
    source: 'Open source',
    empty: 'Run a new search to check for current visa and work requirements.',
    topics: { route: 'Visa or permit route', eligibility: 'Eligibility and sponsorship', documents: 'Document checklist', application: 'How to apply', fees: 'Fees, budget and timing', employment: 'Applying for jobs', arrival: 'After arrival' },
  },
  ru: {
    difficulty: 'Сложность переезда и подачи документов',
    levels: ['Низкая', 'Умеренная', 'Средняя', 'Высокая', 'Очень высокая'],
    unknown: 'Оценки пока нет',
    refresh: 'Укажите гражданство и страну проживания в разделе «План» и запустите поиск заново.',
    caution: 'Оценка сложности от ИИ. Уточните своё право на подачу в миграционной службе.',
    guide: 'Как оформить визу и устроиться на работу',
    source: 'Открыть источник',
    empty: 'Повторите поиск, чтобы проверить актуальные требования к визе и работе.',
    topics: { route: 'Тип визы или разрешения', eligibility: 'Требования и спонсорство', documents: 'Список документов', application: 'Как подать заявление', fees: 'Сборы, бюджет и сроки', employment: 'Как откликаться на вакансии', arrival: 'После приезда' },
  },
  tj: {
    difficulty: 'Душвории кӯчидан ва пешниҳоди ариза',
    levels: ['Осон', 'Каме душвор', 'Миёна', 'Душвор', 'Хеле душвор'],
    unknown: 'Ҳанӯз арзёбӣ нест',
    refresh: 'Дар бахши «Нақша» шаҳрвандӣ ва кишвари зистро ворид кунед ва аз нав ҷустуҷӯ кунед.',
    caution: 'Ин арзёбии сунъии душворист. Шартҳои мувофиқатро аз мақомоти муҳоҷират пурсед.',
    guide: 'Роҳнамо барои гирифтани раводид ва кор',
    source: 'Кушодани манбаъ',
    empty: 'Барои санҷидани талаботи ҷории раводид ва кор аз нав ҷустуҷӯ кунед.',
    topics: { route: 'Навъи раводид ё иҷозатнома', eligibility: 'Шартҳо ва сарпарастӣ', documents: 'Рӯйхати ҳуҷҷатҳо', application: 'Тарзи пешниҳоди ариза', fees: 'Пардохтҳо, буҷа ва муҳлат', employment: 'Чӣ тавр барои кор муроҷиат кардан', arrival: 'Пас аз расидан' },
  },
};

type Assessment = { difficulty?: number | null; difficulty_reason?: string };
type Topic = keyof typeof copy.en.topics;
type GuideItem = { topic: Topic; text: string; url: string };

export function DifficultyRating({ language, assessment }: { language: Lang; assessment: Assessment }) {
  const colors = useColors();
  const words = copy[language];
  const { difficulty, difficulty_reason: reason } = assessment;
  const rating = typeof difficulty === 'number' && Number.isInteger(difficulty) && difficulty >= 1 && difficulty <= 5
    ? difficulty
    : null;

  return (
    <View style={[styles.rating, { backgroundColor: colors.paper, borderColor: colors.line }]}>
      <Text style={[styles.heading, { color: colors.ink }]}>{words.difficulty}</Text>
      <View style={styles.ratingRow}>
        <View aria-hidden style={styles.stars}>
          {[1, 2, 3, 4, 5].map(star => {
            const filled = rating !== null && star <= rating;
            return (
              <MaterialCommunityIcons key={star} name={filled ? 'star' : 'star-outline'}
                size={24} color={filled ? colors.warningInk : colors.muted}/>
            );
          })}
        </View>
        <Text style={[styles.heading, { color: colors.ink }]}>
          {rating === null ? words.unknown : `${rating}/5 · ${words.levels[rating - 1]}`}
        </Text>
      </View>
      {!!reason && <Text style={[styles.body, { color: colors.inkSoft }]}>{reason}</Text>}
      <Text style={[styles.caption, { color: colors.muted }]}>
        {rating === null ? words.refresh : words.caution}
      </Text>
    </View>
  );
}

export function VisaGuide({ language, guide }: { language: Lang; guide?: GuideItem[] }) {
  const colors = useColors();
  const words = copy[language];
  return (
    <View style={styles.guide}>
      <Text role="heading" aria-level={2} style={[styles.guideTitle, { color: colors.ink }]}>{words.guide}</Text>
      {guide?.length ? guide.map(item => (
        <View key={item.topic} style={[styles.topic, { borderColor: colors.line }]}>
          <Text role="heading" aria-level={3} style={[styles.heading, { color: colors.ink }]}>{words.topics[item.topic]}</Text>
          <Text style={[styles.body, { color: colors.inkSoft }]}>{item.text}</Text>
          <MotionPress accessibilityRole="link" accessibilityLabel={`${words.source} · ${words.topics[item.topic]}`}
            onPress={() => void Linking.openURL(item.url).catch(() => {})} style={styles.link}>
            <Text style={[styles.heading, { color: colors.violet }]}>{words.source}</Text>
            <MaterialCommunityIcons name="open-in-new" size={16} color={colors.violet}/>
          </MotionPress>
        </View>
      )) : <Text style={[styles.body, { color: colors.inkSoft }]}>{words.empty}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  rating: { padding: 13, borderWidth: 1, borderRadius: 14, gap: 7, marginVertical: 8 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  stars: { flexDirection: 'row', gap: 2 },
  heading: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 14, lineHeight: 21, flexShrink: 1 },
  body: { fontFamily: 'PlusJakartaSans_400Regular', fontSize: 15, lineHeight: 23 },
  caption: { fontFamily: 'PlusJakartaSans_400Regular', fontSize: 13, lineHeight: 19 },
  guide: { gap: 10, marginVertical: 14 },
  guideTitle: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 18, lineHeight: 25 },
  topic: { borderTopWidth: 1, paddingTop: 10, gap: 5 },
  link: { alignSelf: 'flex-start', minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 5 },
});
