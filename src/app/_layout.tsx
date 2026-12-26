import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import {
  JetBrainsMono_500Medium,
  JetBrainsMono_700Bold,
} from '@expo-google-fonts/jetbrains-mono';
import {
  SpaceGrotesk_500Medium,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk';
import { useFonts } from 'expo-font';
import { LinearGradient } from 'expo-linear-gradient';
import { Tabs } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import {
  Brain,
  Check,
  Dumbbell,
  Moon,
  SlidersHorizontal,
  Wallet,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ConfirmProvider } from '@/components/ConfirmDialog';
import { LaunchSplash } from '@/components/LaunchSplash';
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight';
import { triggerHaptic } from '@/services/haptics';
import { SystemProvider, useSystemStore } from '@/store/useSystemStore';
import { FONTS } from '@/theme/typography';

SplashScreen.preventAutoHideAsync().catch(() => {});

const TAB_ICONS = {
  index: Check,
  workout: Dumbbell,
  study: Brain,
  sleep: Moon,
  expenses: Wallet,
  settings: SlidersHorizontal,
} as const;

const TAB_LABELS: Record<string, string> = {
  index: 'Today',
  workout: 'Train',
  study: 'Focus',
  sleep: 'Sleep',
  expenses: 'Spend',
  settings: 'More',
};

const TAB_ORDER = new Set(['index', 'workout', 'study', 'sleep', 'expenses', 'settings']);

/**
 * Floating Pill Dock — centered using a borderless inner measurement row,
 * with a snappy liquid droplet capsule animation (zero icon transform switching,
 * zero audio-decoder contention on tab switch).
 */
function FloatingDockTabBar({ state, emitter, navigateToTab, navigation, insets }: any) {
  const { theme } = useSystemStore();
  const keyboardHeight = useKeyboardHeight();
  const bottomOffset = Math.max(10, (insets?.bottom ?? 0) + 8);
  const [innerWidth, setInnerWidth] = useState(0);

  const visibleRoutes = (state?.routes ?? []).filter((route: any) =>
    TAB_ORDER.has(route.name),
  );
  const activeRouteKey = state?.routes?.[state?.index ?? 0]?.key;
  const activeVisibleIndex = Math.max(
    0,
    visibleRoutes.findIndex((r: any) => r.key === activeRouteKey),
  );

  const slideAnim = useRef(new Animated.Value(activeVisibleIndex)).current;
  const dropStretch = useRef(new Animated.Value(0)).current;
  const runningAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const prevIdxRef = useRef(activeVisibleIndex);

  useEffect(() => {
    const moved = prevIdxRef.current !== activeVisibleIndex;
    prevIdxRef.current = activeVisibleIndex;

    runningAnimRef.current?.stop();

    if (!moved) {
      slideAnim.setValue(activeVisibleIndex);
      dropStretch.setValue(0);
      return;
    }

    dropStretch.setValue(0);
    const anim = Animated.parallel([
      Animated.spring(slideAnim, {
        toValue: activeVisibleIndex,
        stiffness: 320,
        damping: 26,
        mass: 0.75,
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.timing(dropStretch, {
          toValue: 1,
          duration: 80,
          useNativeDriver: true,
        }),
        Animated.spring(dropStretch, {
          toValue: 0,
          tension: 240,
          friction: 15,
          useNativeDriver: true,
        }),
      ]),
    ]);
    runningAnimRef.current = anim;
    anim.start();

    return () => {
      anim.stop();
    };
  }, [activeVisibleIndex, dropStretch, slideAnim]);

  const slotWidth =
    innerWidth > 0 && visibleRoutes.length > 0
      ? innerWidth / visibleRoutes.length
      : 0;

  const onInnerLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (Math.abs(w - innerWidth) > 0.5) setInnerWidth(w);
  };

  const safeSlotWidth = slotWidth > 0 ? slotWidth : 1;
  const translateX = slideAnim.interpolate({
    inputRange:
      visibleRoutes.length > 1 ? visibleRoutes.map((_: any, i: number) => i) : [0, 1],
    outputRange:
      visibleRoutes.length > 1
        ? visibleRoutes.map((_: any, i: number) => i * safeSlotWidth)
        : [0, 0],
  });

  const dropletScaleX = dropStretch.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.12],
  });
  const dropletScaleY = dropStretch.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.91],
  });

  if (keyboardHeight > 0) {
    return null;
  }

  return (
    <View
      pointerEvents="box-none"
      style={[styles.dockOuter, { bottom: bottomOffset }]}
    >
      <View
        style={[
          styles.dock,
          {
            backgroundColor: theme.tabBarBg,
            borderColor: theme.border,
            shadowColor: theme.mode === 'light' ? '#0F172A' : '#000000',
          },
        ]}
      >
        <View style={styles.dockInnerRow} onLayout={onInnerLayout}>
          {slotWidth > 0 ? (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.activeCapsule,
                {
                  width: slotWidth,
                  backgroundColor: theme.cyan,
                  transform: [
                    { translateX },
                    { scaleX: dropletScaleX },
                    { scaleY: dropletScaleY },
                  ],
                },
              ]}
            >
              <LinearGradient
                colors={['rgba(255,255,255,0.34)', 'rgba(255,255,255,0.0)']}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
                style={styles.dropletGloss}
              />
            </Animated.View>
          ) : null}

          {visibleRoutes.map((route: any) => {
            const routeIndex = state.routes.findIndex((r: any) => r.key === route.key);
            const isFocused = state.index === routeIndex;
            const Icon = TAB_ICONS[route.name as keyof typeof TAB_ICONS] ?? Check;
            const label = TAB_LABELS[route.name] ?? route.name;

            const onPress = () => {
              const eventEmitter = emitter ?? navigation;
              const event = eventEmitter?.emit?.({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!isFocused && !event?.defaultPrevented) {
                triggerHaptic('tick');
                if (typeof navigateToTab === 'function') {
                  navigateToTab(route.key);
                } else {
                  navigation?.navigate?.(route.name, route.params);
                }
              }
            };

            const fg = isFocused ? '#FFFFFF' : theme.textMuted;

            return (
              <Pressable
                key={route.key}
                onPress={onPress}
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={label}
                style={styles.dockItem}
              >
                <Icon
                  size={isFocused ? 17.5 : 18}
                  color={fg}
                  strokeWidth={isFocused ? 2.5 : 1.85}
                />
                <Text
                  style={[
                    styles.dockLabel,
                    {
                      color: fg,
                      fontFamily: isFocused ? FONTS.semibold : FONTS.medium,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

function renderFloatingDock(props: any) {
  return <FloatingDockTabBar {...props} />;
}

function ThemedNavigation() {
  const { theme, isHydrated } = useSystemStore();
  const [showSplash, setShowSplash] = useState(true);
  const handleSplashFinish = useCallback(() => setShowSplash(false), []);

  return (
    <>
      <StatusBar style={showSplash ? 'light' : theme.mode === 'light' ? 'dark' : 'light'} />
      <Tabs
        tabBar={renderFloatingDock}
        screenOptions={{
          headerShown: false,
          lazy: true,
          sceneStyle: { backgroundColor: theme.bg },
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Today' }} />
        <Tabs.Screen name="workout" options={{ title: 'Train' }} />
        <Tabs.Screen name="study" options={{ title: 'Focus' }} />
        <Tabs.Screen name="sleep" options={{ title: 'Sleep' }} />
        <Tabs.Screen name="expenses" options={{ title: 'Spend' }} />
        <Tabs.Screen name="settings" options={{ title: 'More' }} />
      </Tabs>
      {showSplash && isHydrated ? (
        <LaunchSplash accentColor={theme.cyan} onFinish={handleSplashFinish} />
      ) : null}
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    JetBrainsMono_500Medium,
    JetBrainsMono_700Bold,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontError, fontsLoaded]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <SafeAreaProvider style={styles.container}>
      <SystemProvider>
        <ConfirmProvider>
          <ThemedNavigation />
        </ConfirmProvider>
      </SystemProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  dockOuter: {
    position: 'absolute',
    left: 12,
    right: 12,
    alignItems: 'center',
  },
  dock: {
    width: '100%',
    maxWidth: 444,
    borderRadius: 32,
    borderWidth: 1,
    padding: 5,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 22,
    elevation: 10,
  },
  dockInnerRow: {
    flexDirection: 'row',
    position: 'relative',
    width: '100%',
  },
  activeCapsule: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: 27,
    overflow: 'hidden',
  },
  dropletGloss: {
    position: 'absolute',
    top: 0,
    left: 6,
    right: 6,
    height: 16,
    borderRadius: 8,
  },
  dockItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8.5,
    borderRadius: 27,
    gap: 2,
    zIndex: 1,
  },
  dockLabel: {
    fontSize: 9.8,
    letterSpacing: 0.1,
  },
});
