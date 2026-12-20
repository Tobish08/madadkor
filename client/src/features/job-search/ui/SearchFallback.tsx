import { Linking, Text, View } from 'react-native';
import { MotionPress } from '../../../shared/ui/NativeMotion';
import { useColors } from '../../../shared/lib/theme';
import type { Lang } from '../../../shared/lib/data';

const portals = [
  { name: 'EURES · EU', url: 'https://eures.europa.eu/jobseekers_en' },
  { name: 'Make it in Germany', url: 'https://www.make-it-in-germany.com/en/working-in-germany/job-listings' },
  { name: 'Job Bank · Canada', url: 'https://www.jobbank.gc.ca/findajob/foreign-candidates' },
];

const permitGuides = [
  { name: 'EU Immigration Portal', url: 'https://home-affairs.ec.europa.eu/policies/migration-and-asylum/eu-immigration-portal_en' },
  { name: 'Work in Canada', url: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/work-canada.html' },
];

export default function SearchFallback({ language, showPermits = false }: { language: Lang; showPermits?: boolean }) {
  const colors = useColors();
  const title = {
    en: showPermits ? 'Official job and work permit websites' : 'Official job portals',
    ru: showPermits ? 'Официальные сайты вакансий и разрешений на работу' : 'Официальные порталы вакансий',
    tj: showPermits ? 'Сомонаҳои расмии ҷойҳои корӣ ва иҷозати кор' : 'Сомонаҳои расмии ҷустуҷӯи кор',
  }[language];
  return (
    <View style={{ gap: 4, marginVertical: 8 }}>
      <Text accessibilityRole="header" style={{ color: colors.ink, fontWeight: '700' }}>{title}</Text>
      {(showPermits ? [...portals, ...permitGuides] : portals).map(({ name, url }) => (
        <MotionPress key={url} accessibilityRole="link" onPress={() => void Linking.openURL(url)}
          style={{ minHeight: 44, justifyContent: 'center' }}>
          <Text style={{ color: colors.violet }}>{name} ↗</Text>
        </MotionPress>
      ))}
    </View>
  );
}
