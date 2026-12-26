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
 * Floating Translucent Pill Dock:
 * real frosted blur + specular light rim + sliding spring active capsule + hardware haptic tick.
 */
function FloatingDockTabBar({ state, emitter, navigateToTab, navigation, insets }: any) {
  const { theme } = useSystemStore();
  const bottomOffset = Math.max(10, (insets?.bottom ?? 0) + 8);
  const [dockWidth, setDockWidth] = useState(0);

  const visibleRoutes = (state?.routes ?? []).filter((route: any) =>
    TAB_ORDER.has(route.name),
  );
  const activeRouteKey = state?.routes?.[state?.index ?? 0]?.key;
  const activeVisibleIndex = Math.max(
    0,
    visibleRoutes.findIndex((r: any) => r.key === activeRouteKey),
  );

  const slideAnim = useRef(new Animated.Value(activeVisibleIndex)).current;

  useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: activeVisibleIndex,
      tension: 210,
      friction: 22,
      useNativeDriver: true,
    }).start();
  }, [activeVisibleIndex, slideAnim]);

  const innerPad = 5;
  const slotWidth =
    dockWidth > 0 && visibleRoutes.length > 0
      ? (dockWidth - innerPad * 2) / visibleRoutes.length
      : 0;

  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (Math.abs(w - dockWidth) > 1) setDockWidth(w);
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

  return (
    <View
      pointerEvents="box-none"
      style={[styles.dockOuter, { bottom: bottomOffset }]}
    >
      <View
        onLayout={onLayout}
        style={[
          styles.dock,
          {
            backgroundColor: theme.tabBarBg,
            borderColor: theme.glassBorder,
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

        {/* Top specular bevel */}
        <LinearGradient
          colors={[theme.glassSpecular, theme.glassSpecularFade]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={styles.dockSpecular}
          pointerEvents="none"
        />

        {/* Sliding active glass capsule */}
        {slotWidth > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.activeCapsule,
              {
                width: slotWidth,
                top: innerPad,
                bottom: innerPad,
                left: innerPad,
                backgroundColor: theme.cyan,
                shadowColor: theme.cyan,
                transform: [{ translateX }],
              },
            ]}
          />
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
    flexDirection: 'row',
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
  dockSpecular: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 16,
  },
  activeCapsule: {
    position: 'absolute',
    borderRadius: 27,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 3,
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
