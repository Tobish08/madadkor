import { useState, type ComponentProps } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { downloadAndroid } from '../../../shared/lib/androidDownload';
import type { Lang } from '../../../shared/lib/data';
import { useColors } from '../../../shared/lib/theme';
import { MotionPress } from '../../../shared/ui/NativeMotion';

export const getAppLabels = {
  en: 'Get the app',
  ru: 'Скачать приложение',
  tj: 'Барномаро гиред',
} satisfies Record<Lang, string>;

const copy = {
  en: {
    intro: 'Take Madadkor with you. Get the Android app below.',
    ready: 'Available now',
    download: 'Download APK',
    upcoming: 'Other platforms',
    soon: 'Coming soon',
    error: 'Could not open the download. Please try again.',
  },
  ru: {
    intro: 'Возьмите Madadkor с собой. Скачайте приложение для Android.',
    ready: 'Уже доступно',
    download: 'Скачать APK',
    upcoming: 'Другие платформы',
    soon: 'Скоро',
    error: 'Не удалось открыть загрузку. Попробуйте ещё раз.',
  },
  tj: {
    intro: 'Madadkor-ро ҳамроҳи худ гиред. Барномаро барои Android боргирӣ кунед.',
    ready: 'Дастрас аст',
    download: 'Боргирии APK',
    upcoming: 'Платформаҳои дигар',
    soon: 'Ба наздикӣ',
    error: 'Боргирӣ кушода нашуд. Бори дигар кӯшиш кунед.',
  },
};

const platforms: { name: string; icon: ComponentProps<typeof MaterialCommunityIcons>['name'] }[] = [
  { name: 'iOS', icon: 'apple-ios' },
  { name: 'macOS', icon: 'apple' },
  { name: 'Windows', icon: 'microsoft-windows' },
  { name: 'Debian Linux', icon: 'debian' },
];

export default function DownloadsPage({ language }: { language: Lang }) {
  const C = useColors();
  const labels = copy[language];
  const { width } = useWindowDimensions();
  const [downloadError, setDownloadError] = useState(false);

  async function startDownload() {
    setDownloadError(false);
    try {
      await downloadAndroid();
    } catch {
      setDownloadError(true);
    }
  }

  return (
    <View style={styles.page}>
      <View style={[styles.hero, { backgroundColor: C.banner, borderColor: C.bannerEdge }]}>
        <View pointerEvents="none" aria-hidden style={[styles.orbit, { borderColor: C.bannerEdge }]} />
        <View pointerEvents="none" aria-hidden style={[styles.innerOrbit, { borderColor: C.bannerEdge }]}>
          <MaterialCommunityIcons name="compass-rose" size={90} color={C.bannerAccent} />
        </View>
        <View style={styles.heroCopy}>
          <Text role="heading" aria-level={1} style={[styles.title, { color: C.bannerInk }]}>{getAppLabels[language]}</Text>
          <Text style={[styles.body, { color: C.bannerMuted }]}>{labels.intro}</Text>
        </View>
      </View>

      <View style={[styles.feature, { backgroundColor: C.white, borderColor: C.line }]}>
        <View style={styles.featureInfo}>
          <View style={[styles.featureIcon, { backgroundColor: C.violetLight }]}>
            <MaterialCommunityIcons name="android" size={32} color={C.violet} />
          </View>
          <View style={styles.featureText}>
            <Text role="heading" aria-level={2} style={[styles.platformName, { color: C.ink }]}>Android</Text>
            <View style={[styles.status, { backgroundColor: C.mint }]}>
              <MaterialCommunityIcons name="check-circle-outline" size={15} color={C.green} />
              <Text style={[styles.statusText, { color: C.green }]}>{labels.ready}</Text>
            </View>
          </View>
        </View>
        <MotionPress accessibilityRole="link" onPress={startDownload}
          style={[styles.download, width < 520 && styles.downloadFull, { backgroundColor: C.violet, borderColor: C.buttonEdge }]}>
          <MaterialCommunityIcons name="download" size={22} color={C.onAccent} />
          <Text style={[styles.buttonText, { color: C.onAccent }]}>{labels.download}</Text>
        </MotionPress>
        {downloadError && <Text accessibilityRole="alert" style={[styles.body, styles.downloadFull, { color: C.danger }]}>{labels.error}</Text>}
      </View>

      <Text role="heading" aria-level={2} style={[styles.sectionTitle, { color: C.ink }]}>{labels.upcoming}</Text>
      <View style={styles.grid}>
        {platforms.map(platform => (
          <View key={platform.name} style={[styles.card, { backgroundColor: C.white, borderColor: C.line }]}>
            <View style={[styles.platformIcon, { backgroundColor: C.paper }]}>
              <MaterialCommunityIcons name={platform.icon} size={25} color={C.inkSoft} />
            </View>
            <View style={styles.platformCopy}>
              <Text style={[styles.platformName, { color: C.ink }]}>{platform.name}</Text>
              <View style={styles.pending}>
                <MaterialCommunityIcons name="progress-clock" size={15} color={C.muted} />
                <Text style={[styles.statusText, { color: C.muted }]}>{labels.soon}</Text>
              </View>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { width: '100%', maxWidth: 900, alignSelf: 'center', gap: 16 },
  hero: { minHeight: 166, overflow: 'hidden', justifyContent: 'center', borderWidth: 1, borderRadius: 24, padding: 24 },
  orbit: { position: 'absolute', right: -54, top: -52, width: 260, height: 260, borderRadius: 130, borderWidth: 1 },
  innerOrbit: { position: 'absolute', right: -17, top: -15, width: 186, height: 186, borderRadius: 93, borderWidth: 1, alignItems: 'center', justifyContent: 'center', opacity: 0.25 },
  heroCopy: { gap: 6, maxWidth: 470 },
  title: { fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 32, lineHeight: 42, letterSpacing: -1 },
  body: { fontFamily: 'PlusJakartaSans_400Regular', fontSize: 15, lineHeight: 23 },
  feature: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: 18, borderRadius: 20, borderWidth: 1 },
  featureInfo: { flexDirection: 'row', alignItems: 'center', gap: 14, flexShrink: 1 },
  featureText: { alignItems: 'flex-start', flexShrink: 1, gap: 6 },
  featureIcon: { width: 58, height: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  status: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 5, paddingHorizontal: 8, borderRadius: 10 },
  statusText: { fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 12, lineHeight: 17, flexShrink: 1 },
  download: { minHeight: 48, paddingHorizontal: 16, paddingVertical: 10, borderWidth: 1, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  downloadFull: { width: '100%' },
  buttonText: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 15, flexShrink: 1 },
  sectionTitle: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 17, marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: { flexBasis: 215, flexGrow: 1, flexShrink: 1, minHeight: 84, borderRadius: 16, borderWidth: 1, padding: 14, gap: 12, flexDirection: 'row', alignItems: 'center' },
  platformIcon: { width: 44, height: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  platformCopy: { gap: 4, flexShrink: 1 },
  platformName: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 16, lineHeight: 22 },
  pending: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
