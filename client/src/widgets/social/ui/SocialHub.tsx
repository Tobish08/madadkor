import { useState } from 'react';
import { View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Community from '../../../features/community';
import People from '../../../features/people';
import { MotionPress } from '../../../shared/ui/NativeMotion';
import { useColors } from '../../../shared/lib/theme';
import type { Lang } from '../../../shared/lib/data';

const sections = [
  { key: 'news', icon: 'newspaper-variant-outline', labels: { en: 'News', ru: 'Новости', tj: 'Навигариҳо' } },
  { key: 'chats', icon: 'chat-outline', labels: { en: 'Chats', ru: 'Чаты', tj: 'Суҳбатҳо' } },
] as const;

type SocialSection = typeof sections[number]['key'];
type Props = {
  language: Lang;
  userId?: string;
  displayName?: string;
  onLogin: () => void;
  onProfile?: () => void;
  initialPeer?: string;
  initialSection?: SocialSection;
  showTabs?: boolean;
};

export default function SocialHub({ initialSection, showTabs = true, ...props }: Props) {
  const [selected, setSelected] = useState(initialSection ?? (props.initialPeer ? 'chats' : 'news'));
  const section = showTabs ? selected : initialSection ?? selected;
  const C = useColors();

  return (
    <View style={{ gap: 16 }}>
      {showTabs && (
        <View style={{ flexDirection: 'row', gap: 6, backgroundColor: C.white, padding: 5, borderRadius: 18 }}>
          {sections.map(({ key, icon, labels }) => (
            <MotionPress key={key} accessibilityRole="tab" accessibilityLabel={labels[props.language]}
              onPress={() => setSelected(key)} accessibilityState={{ selected: section === key }}
              style={{ flex: 1, minHeight: 48, paddingVertical: 12, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: section === key ? C.violetLight : C.white }}>
              <MaterialCommunityIcons name={icon} size={22} color={section === key ? C.violet : C.muted} />
            </MotionPress>
          ))}
        </View>
      )}
      {section === 'news' ? <Community {...props}/> : <People {...props} renderPosts={id => <Community {...props} profileOwner={id}/>}/>}
    </View>
  );
}
