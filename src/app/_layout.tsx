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
import { BlurView } from 'expo-blur';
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
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ConfirmProvider } from '@/components/ConfirmDialog';
import { LaunchSplash } from '@/components/LaunchSplash';
import { triggerHaptic } from '@/services/haptics';
import { playSoundEffect } from '@/services/soundEffects';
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
 * Floating Pill Dock with pixel-accurate centering and liquid glass droplet animation:
 * - Measures the inner borderless row so borderWidth never offsets the capsule.
 * - Stretches horizontally & compresses vertically mid-travel like a fluid droplet,
 *   then pops cleanly into place with a specular glossy highlight and icon bounce.
 */
function FloatingDockTabBar({ state, emitter, navigateToTab, navigation, insets }: any) {
  const { theme } = useSystemStore();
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
  const iconPop = useRef(new Animated.Value(1)).current;
  const prevIdxRef = useRef(activeVisibleIndex);

  useEffect(() => {
    const moved = prevIdxRef.current !== activeVisibleIndex;
    prevIdxRef.current = activeVisibleIndex;

    if (moved) {
      dropStretch.setValue(0);
      iconPop.setValue(0.82);

      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: activeVisibleIndex,
          tension: 290,
          friction: 22,
          mass: 0.72,
          useNativeDriver: true,
        }),
        // Glass droplet squash-and-stretch impulse
        Animated.sequence([
          Animated.timing(dropStretch, {
            toValue: 1,
            duration: 95,
            useNativeDriver: true,
          }),
          Animated.spring(dropStretch, {
            toValue: 0,
            tension: 260,
            friction: 14,
            useNativeDriver: true,
          }),
        ]),
        // Snappy active icon pop
        Animated.spring(iconPop, {
          toValue: 1,
          tension: 340,
          friction: 12,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      slideAnim.setValue(activeVisibleIndex);
    }
  }, [activeVisibleIndex, dropStretch, iconPop, slideAnim]);

  const slotWidth =
    innerWidth > 0 && visibleRoutes.length > 0
      ? innerWidth / visibleRoutes.length
      : 0;

  // Measure the borderless inner row — zero borderWidth drift on any tab!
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
    outputRange: [1, 1.15],
  });
  const dropletScaleY = dropStretch.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.89],
  });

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
        {Platform.OS === 'ios' ? (
          <BlurView
            intensity={58}
            tint={theme.glassBlurTint}
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <LinearGradient
            colors={
              theme.mode === 'light'
                ? ['#FFFFFF', '#F7F9FE']
                : ['#181F2E', '#121723']
            }
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
        )}

        {/* Top bevel specular sheen */}
        <LinearGradient
          colors={[theme.glassSpecular, theme.glassSpecularFade]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={styles.dockSpecular}
          pointerEvents="none"
        />

        {/* Inner borderless measurement row guarantees exact 0px centering */}
        <View style={styles.dockInnerRow} onLayout={onInnerLayout}>
          {slotWidth > 0 ? (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.activeCapsule,
                {
                  width: slotWidth,
                  backgroundColor: theme.cyan,
                  shadowColor: theme.cyan,
                  transform: [
                    { translateX },
                    { scaleX: dropletScaleX },
                    { scaleY: dropletScaleY },
                  ],
                },
              ]}
            >
              {/* Glossy liquid droplet top highlight */}
              <LinearGradient
                colors={['rgba(255,255,255,0.40)', 'rgba(255,255,255,0.0)']}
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
                playSoundEffect('tick');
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
                <Animated.View
                  style={{
                    transform: [{ scale: isFocused ? iconPop : 1 }],
                  }}
                >
                  <Icon
                    size={isFocused ? 17.5 : 18}
                    color={fg}
                    strokeWidth={isFocused ? 2.5 : 1.85}
                  />
                </Animated.View>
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
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.14,
    shadowRadius: 28,
    elevation: 12,
  },
  dockInnerRow: {
    flexDirection: 'row',
    position: 'relative',
    width: '100%',
  },
  dockSpecular: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 16,
  },
  activeCapsule: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: 27,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 3,
  },
  dropletGloss: {
    position: 'absolute',
    top: 0,
    left: 6,
    right: 6,
    height: 18,
    borderRadius: 9,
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
