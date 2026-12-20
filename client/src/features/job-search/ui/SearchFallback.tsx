import { Linking, Text, View } from 'react-native';
import { MotionPress } from '../../../shared/ui/NativeMotion';
import { useColors } from '../../../shared/lib/theme';
import type { Lang } from '../../../shared/lib/data';

const portals = [
  { name: 'EURES · EU', url: 'https://eures.europa.eu/jobseekers_en' },
  { name: 'Make it in Germany', url: 'https://www.make-it-in-germany.com/en/working-in-germany/job-listings' },
  { name: 'Job Bank · Canada', url: 'https://www.jobbank.gc.ca/findajob/foreign-candidates' },
];

export default function SearchFallback({ language }: { language: Lang }) {
  const colors = useColors();
  const title = {
    en: 'Browse official job portals',
    ru: 'Официальные порталы вакансий',
    tj: 'Сомонаҳои расмии ҷустуҷӯи кор',
  }[language];
  return (
    <View style={{ gap: 4, marginVertical: 8 }}>
      <Text accessibilityRole="header" style={{ color: colors.ink, fontWeight: '700' }}>{title}</Text>
      {portals.map(({ name, url }) => (
        <MotionPress key={url} accessibilityRole="link" onPress={() => void Linking.openURL(url)}
          style={{ minHeight: 44, justifyContent: 'center' }}>
          <Text style={{ color: colors.violet }}>{name} ↗</Text>
        </MotionPress>
      ))}
    </View>
  );
}
