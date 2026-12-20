import { useEffect, useState, type ComponentProps } from 'react';
import { Keyboard, Platform, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useColors } from '../lib/theme';
import { MotionPress } from './NativeMotion';

export type GlassTab = {
  key: string;
  label: string;
  icon: ComponentProps<typeof MaterialCommunityIcons>['name'];
};

export default function GlassNavigation({ tabs, selected, onSelect }: {
  tabs: GlassTab[];
  selected: string;
  onSelect: (key: string) => void;
}) {
  const colors = useColors();
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const show = Keyboard.addListener('keyboardDidShow', () => setKeyboardOpen(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  if (keyboardOpen) return null;

  return (
    <View style={styles.dockContainer}>
      <View accessibilityRole="tablist" style={[styles.shell, { backgroundColor: colors.white, borderColor: colors.line }]}>
        {tabs.map(tab => {
          const active = tab.key === selected;
          const color = active ? colors.violet : colors.inkSoft;
          return (
            <MotionPress key={tab.key} accessibilityRole="tab" accessibilityLabel={tab.label}
              accessibilityState={{ selected: active }} aria-selected={active} onPress={() => onSelect(tab.key)}
              style={[styles.tab, active && { backgroundColor: colors.violetLight }]}>
              <MaterialCommunityIcons name={tab.icon} size={21} color={color}/>
              <Text style={[styles.label, { color }]}>{tab.label}</Text>
            </MotionPress>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dockContainer: {
    alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'center',
    paddingHorizontal: 12, paddingBottom: 6,
  },
  shell: {
    flex: 1, minWidth: 0, maxWidth: 480,
    flexDirection: 'row', borderWidth: 1, borderRadius: 999,
    paddingHorizontal: 6, paddingVertical: 5, gap: 2,
  },
  tab: { flex: 1, minWidth: 0, minHeight: 50, paddingHorizontal: 2, paddingVertical: 4, gap: 2, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 12, lineHeight: 15, textAlign: 'center' },
});
