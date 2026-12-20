import { useEffect, useState, type ComponentProps } from 'react';
import { Keyboard, Platform, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useColors } from '../lib/theme';
import { usePreferences } from '../model/preferences';
import { MotionPress } from './NativeMotion';

export type GlassTab = {
  key: string;
  label: string;
  icon: ComponentProps<typeof MaterialCommunityIcons>['name'];
};

const glass = {
  light: {
    surface: '#ffffff82',
    edge: '#8a9bb961',
    sheen: ['#ffffffee', '#ffffff24', '#b4c7ea6b'] as const,
    lens: ['#ffffffd9', '#c8dcff8c', '#9dbcf479'] as const,
    lensEdge: '#7f9bd078',
  },
  dark: {
    surface: '#202b40bc',
    edge: '#b8d0ff5e',
    sheen: ['#a9c6ff4d', '#34476814', '#6c91d447'] as const,
    lens: ['#c0d5ff61', '#819fec4f', '#647fca3d'] as const,
    lensEdge: '#c2d5ff78',
  },
};

const backdrop = Platform.OS === 'web'
  ? { backdropFilter: 'blur(18px) saturate(160%)' } as ViewStyle
  : undefined;

export default function GlassNavigation({ tabs, selected, onSelect }: {
  tabs: GlassTab[];
  selected: string;
  onSelect: (key: string) => void;
}) {
  const colors = useColors();
  const { preferences } = usePreferences();
  const material = glass[preferences.theme];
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
      <View accessibilityRole="tablist" style={[styles.shell, backdrop, { backgroundColor: material.surface, borderColor: material.edge }]}>
        <View pointerEvents="none" style={styles.surface}>
          <LinearGradient colors={material.sheen} locations={[0, .48, 1]}
            start={{ x: .15, y: 0 }} end={{ x: .85, y: 1 }} style={StyleSheet.absoluteFill}/>
        </View>
        {tabs.map(tab => {
          const active = tab.key === selected;
          const color = active ? colors.violet : colors.inkSoft;
          return (
            <MotionPress key={tab.key} accessibilityRole="tab" accessibilityLabel={tab.label}
              accessibilityState={{ selected: active }} aria-selected={active} onPress={() => onSelect(tab.key)}
              style={styles.tab}>
              {active&&<View pointerEvents="none" style={[styles.lens, { borderColor: material.lensEdge }]}>
                <LinearGradient colors={material.lens} locations={[0, .56, 1]} style={StyleSheet.absoluteFill}/>
              </View>}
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
    boxShadow: '0px 5px 16px rgba(14, 25, 50, 0.20)',
  },
  surface: { ...StyleSheet.absoluteFill, borderRadius: 999, overflow: 'hidden' },
  lens: { ...StyleSheet.absoluteFill, borderRadius: 999, borderWidth: 1, overflow: 'hidden' },
  tab: { flex: 1, minWidth: 0, minHeight: 50, paddingHorizontal: 2, paddingVertical: 4, gap: 2, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 12, lineHeight: 15, textAlign: 'center' },
});
