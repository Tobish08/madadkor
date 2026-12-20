import { useEffect, useMemo, useRef, useState, type ComponentProps, type ComponentRef } from 'react';
import { Animated, Easing, Keyboard, PanResponder, Platform, StyleSheet, Text, View, type ViewStyle } from 'react-native';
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
    surface: '#ffffff82',
    edge: '#8a9bb961',
    sheen: ['#ffffffee', '#ffffff24', '#b4c7ea6b'] as const,
    lens: ['#ffffffd9', '#c8dcff8c', '#9dbcf479'] as const,
    lensEdge: '#7f9bd078',
  },
  dark: {
    surface: '#172621e8',
    edge: '#cbd8c260',
    sheen: ['#e1c18d42', '#30453a18', '#78937d40'] as const,
    lens: ['#dbe5d55e', '#97b59b4f', '#6d927b3d'] as const,
    lensEdge: '#d3dfc87d',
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

  const reducedMotion = useReducedMotion();
  const row = useRef<ComponentRef<typeof View>>(null);
  const dragging = useRef(false);
  const coordinates = useRef<{left?: number; lastX: number}>({lastX: 0});
  const [rowWidth, setRowWidth] = useState(0);
  const [preview, setPreview] = useState<number | null>(null);
  const [position] = useState(() => new Animated.Value(0));
  const [lift] = useState(() => new Animated.Value(1));
  const [gloss] = useState(() => new Animated.Value(0));
  const [ripple] = useState(() => new Animated.Value(0));
  const cellWidth = rowWidth / Math.max(tabs.length, 1);
  const selectedIndex = tabs.findIndex(tab => tab.key === selected);

  useEffect(() => {
    if (reducedMotion || rowWidth === 0) {
      gloss.setValue(0);
      return;
    }
    const animation = Animated.loop(Animated.sequence([
      Animated.delay(900),
      Animated.timing(gloss, { toValue: 1, duration: 2600, easing: Easing.inOut(Easing.quad), useNativeDriver: Platform.OS !== 'web' }),
      Animated.timing(gloss, { toValue: 0, duration: 0, useNativeDriver: Platform.OS !== 'web' }),
      Animated.delay(1800),
    ]));
    animation.start();
    return () => animation.stop();
  }, [gloss, reducedMotion, rowWidth]);

  const previousSelection = useRef(selectedIndex);
  useEffect(() => {
    if (previousSelection.current === selectedIndex) return;
    previousSelection.current = selectedIndex;
    if (reducedMotion) {
      ripple.setValue(0);
      return;
    }
    ripple.stopAnimation();
    ripple.setValue(0);
    const animation = Animated.sequence([
      Animated.timing(ripple, { toValue: 1, duration: 110, easing: Easing.out(Easing.quad), useNativeDriver: Platform.OS !== 'web' }),
      Animated.spring(ripple, { toValue: 0, stiffness: 260, damping: 15, mass: .55, useNativeDriver: Platform.OS !== 'web' }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [reducedMotion, ripple, selectedIndex]);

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
      <View accessibilityRole="tablist" style={[styles.shell, backdrop, { backgroundColor: material.surface, borderColor: material.edge }]}>
        <View pointerEvents="none" style={styles.surface}>
          <LinearGradient colors={material.sheen} locations={[0, .48, 1]}
            start={{ x: .15, y: 0 }} end={{ x: .85, y: 1 }} style={StyleSheet.absoluteFill}/>
          <Animated.View style={[styles.gloss, {
            width: rowWidth * .62,
            opacity: gloss.interpolate({ inputRange: [0, .45, 1], outputRange: [0, .28, 0] }),
            transform: [{ translateX: gloss.interpolate({ inputRange: [0, 1], outputRange: [-rowWidth * .7, rowWidth * 1.1] }) }],
          }]}>
            <LinearGradient colors={preferences.theme === 'dark'
              ? ['#dce8ff00', '#dce8ff52', '#dce8ff00']
              : ['#ffffff00', '#ffffffc9', '#ffffff00']}
              start={{ x: 0, y: .5 }} end={{ x: 1, y: .5 }} style={StyleSheet.absoluteFill}/>
          </Animated.View>
        </View>
        <View ref={row} collapsable={false} onLayout={event=>setRowWidth(event.nativeEvent.layout.width)}
          style={[styles.tabRow, Platform.OS === 'web' && { touchAction: 'pan-y' } as ViewStyle]} {...drag.panHandlers}>
          {cellWidth > 0 && selectedIndex >= 0 && <Animated.View pointerEvents="none"
            style={[styles.lens, { width: cellWidth, borderColor: material.lensEdge, transform: [
              { translateX: position },
              { scale: lift },
              { scaleX: ripple.interpolate({ inputRange: [0, 1], outputRange: [1, 1.07] }) },
              { scaleY: ripple.interpolate({ inputRange: [0, 1], outputRange: [1, .92] }) },
              { rotate: ripple.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-1deg'] }) },
            ] }]}>
            <LinearGradient colors={material.lens} locations={[0, .56, 1]} style={StyleSheet.absoluteFill}/>
            <LinearGradient pointerEvents="none" colors={preferences.theme === 'dark'
              ? ['#ffffff24', '#ffffff00', '#ffffff12']
              : ['#ffffffa8', '#ffffff00', '#ffffff30']}
              start={{ x: .5, y: 0 }} end={{ x: .5, y: 1 }} style={StyleSheet.absoluteFill}/>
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
    boxShadow: '0px 5px 16px rgba(14, 25, 50, 0.20)',
  },
  surface: { ...StyleSheet.absoluteFill, borderRadius: 999, overflow: 'hidden' },
  gloss: { position: 'absolute', top: -18, bottom: -18, left: 0 },
  tabRow: { flex: 1, flexDirection: 'row' },
  lens: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: 999, borderWidth: 1, overflow: 'hidden' },
  tab: { flex: 1, minWidth: 0, minHeight: 50, paddingHorizontal: 2, paddingVertical: 4, gap: 2, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  label: { fontFamily: 'PlusJakartaSans_700Bold', fontSize: 12, lineHeight: 15, textAlign: 'center' },
});
