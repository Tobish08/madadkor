import { useEffect, useMemo, useRef, useState, type ComponentProps, type ComponentRef } from 'react';
import { Animated, Keyboard, PanResponder, Platform, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useColors } from '../lib/theme';
import { usePreferences } from '../model/preferences';
import { MotionPress, useReducedMotion } from './NativeMotion';

export type GlassTab = {
  key: string;
  label: string;
  icon: ComponentProps<typeof MaterialCommunityIcons>['name'];
};

const glass = {
  light: {
    surface: '#E7EBF3',
    edge: '#F9FBFF',
    sheen: ['#F9FBFF', '#E7EBF3', '#DDE4F0'] as const,
    lens: ['#F9FBFF', '#E5EBF5', '#D7E0EF'] as const,
    lensEdge: '#F9FBFF',
  },
  dark: {
    surface: '#1B2538',
    edge: '#2E3A50',
    sheen: ['#26334B', '#1B2538', '#151C2A'] as const,
    lens: ['#33415B', '#26334B', '#1F2B41'] as const,
    lensEdge: '#40506A',
  },
};

export default function GlassNavigation({ tabs, selected, onSelect }: {
  tabs: GlassTab[];
  selected: string;
  onSelect: (key: string) => void;
}) {
  const colors = useColors();
  const { preferences } = usePreferences();
  const material = glass[preferences.theme];
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  const reducedMotion = useReducedMotion();
  const row = useRef<ComponentRef<typeof View>>(null);
  const dragging = useRef(false);
  const coordinates = useRef<{left?: number; lastX: number}>({lastX: 0});
  const [rowWidth, setRowWidth] = useState(0);
  const [preview, setPreview] = useState<number | null>(null);
  const [position] = useState(() => new Animated.Value(0));
  const [lift] = useState(() => new Animated.Value(1));
  const cellWidth = rowWidth / Math.max(tabs.length, 1);
  const selectedIndex = tabs.findIndex(tab => tab.key === selected);

  useEffect(() => {
    if (!cellWidth || selectedIndex < 0 || dragging.current) return;
    const target = selectedIndex * cellWidth;
    if (reducedMotion) {
      position.setValue(target);
      return;
    }
    const animation = Animated.spring(position, {
      toValue: target, stiffness: 280, damping: 26, mass: .72, useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [cellWidth, position, preview, reducedMotion, selectedIndex]);

  const isDragging = preview !== null;
  useEffect(() => {
    const animation = Animated.spring(lift, {
      toValue: isDragging && !reducedMotion ? 1.06 : 1,
      stiffness: 300, damping: 24, useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [isDragging, lift, reducedMotion]);

  const targetTabs = useRef(tabs);
  const selectTab = useRef(onSelect);
  useEffect(() => {
    targetTabs.current = tabs;
    selectTab.current = onSelect;
  }, [onSelect, tabs]);
  const tabCount = tabs.length;
  const drag = useMemo(() => {
    const indexAt = (offset: number) => Math.min(tabCount - 1, Math.max(0, Math.floor(offset / cellWidth)));
    const follow = (x: number) => {
      const {left} = coordinates.current;
      if (left === undefined) return;
      const offset = x - left;
      setPreview(indexAt(offset));
      position.setValue(Math.min((tabCount - 1) * cellWidth, Math.max(0, offset - cellWidth / 2)));
    };
    const finish = () => {
      dragging.current = false;
      setPreview(null);
    };
    // PanResponder only reads the refs when it handles a gesture.
    // eslint-disable-next-line react-hooks/refs
    return PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, gesture) =>
        cellWidth > 0 && Math.abs(gesture.dx) >= 7 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
      onPanResponderGrant: (_, gesture) => {
        dragging.current = true;
        coordinates.current = {lastX: gesture.moveX || gesture.x0};
        position.stopAnimation();
        row.current?.measureInWindow(x => {
          if (!dragging.current) return;
          coordinates.current.left = x;
          follow(coordinates.current.lastX);
        });
      },
      onPanResponderMove: (_, gesture) => {
        coordinates.current.lastX = gesture.moveX;
        follow(gesture.moveX);
      },
      onPanResponderRelease: () => {
        const {left,lastX} = coordinates.current;
        const tab = left === undefined ? undefined : targetTabs.current[indexAt(lastX - left)];
        finish();
        if (tab) selectTab.current(tab.key);
      },
      onPanResponderTerminate: finish,
    });
  }, [cellWidth, position, tabCount]);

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
      <View accessibilityRole="tablist" style={[styles.shell, {
        backgroundColor: material.surface,
        borderColor: material.edge,
        shadowColor: colors.clayShadow,
        ...(Platform.OS === 'web'
          ? { boxShadow: `6px 6px 14px ${colors.clayShadow}, -6px -6px 14px ${colors.clayHighlight}` }
          : {}),
      }]}>
        <View pointerEvents="none" style={styles.surface}>
          <LinearGradient colors={material.sheen} locations={[0, .48, 1]}
            start={{ x: .15, y: 0 }} end={{ x: .85, y: 1 }} style={StyleSheet.absoluteFill}/>
        </View>
        <View ref={row} collapsable={false} onLayout={event=>setRowWidth(event.nativeEvent.layout.width)}
          style={[styles.tabRow, Platform.OS === 'web' && { touchAction: 'pan-y' } as ViewStyle]} {...drag.panHandlers}>
          {cellWidth > 0 && selectedIndex >= 0 && <Animated.View pointerEvents="none"
            style={[styles.lens, { width: cellWidth, borderColor: material.lensEdge, transform: [{ translateX: position }, { scale: lift }] }]}>
            <LinearGradient colors={material.lens} locations={[0, .56, 1]} style={StyleSheet.absoluteFill}/>
          </Animated.View>}
          {tabs.map((tab,index) => {
            const active = tab.key === selected;
            const color = (preview ?? selectedIndex) === index ? colors.violet : colors.inkSoft;
            return (
              <MotionPress key={tab.key} accessibilityRole="tab" accessibilityLabel={tab.label}
                accessibilityState={{ selected: active }} aria-selected={active} onPress={() => onSelect(tab.key)}
                style={styles.tab}>
                <MaterialCommunityIcons name={tab.icon} size={21} color={color}/>
                <Text style={[styles.label, { color }]}>{tab.label}</Text>
              </MotionPress>
            );
          })}
        </View>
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
    paddingHorizontal: 6, paddingVertical: 5,
    shadowOpacity: .4, shadowRadius: 16, shadowOffset: { width: 5, height: 5 }, elevation: 4,
  },
  surface: { ...StyleSheet.absoluteFill, borderRadius: 999, overflow: 'hidden' },
  tabRow: { flex: 1, flexDirection: 'row' },
  lens: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 999, borderWidth: 1, overflow: 'hidden' },
  tab: { flex: 1, minWidth: 0, minHeight: 50, paddingHorizontal: 2, paddingVertical: 4, gap: 2, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 12, lineHeight: 15, textAlign: 'center' },
});
