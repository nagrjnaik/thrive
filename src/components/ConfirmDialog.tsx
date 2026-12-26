import { BlurView } from 'expo-blur';
import { AlertTriangle, Info, Trash2 } from 'lucide-react-native';
import React, {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { triggerHaptic } from '@/services/haptics';
import { useSystemStore } from '@/store/useSystemStore';
import { SYSTEM_RADIUS } from '@/theme/systemTheme';
import { FONTS } from '@/theme/typography';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  tone?: 'destructive' | 'warning' | 'info';
  singleButton?: boolean;
  onConfirm?: () => void | Promise<void>;
}

interface ConfirmContextValue {
  confirm: (options: ConfirmOptions) => void;
  notify: (title: string, message: string, buttonText?: string) => void;
}

const ConfirmContext = createContext<ConfirmContextValue | null>(null);

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const { theme } = useSystemStore();
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const anim = useRef(new Animated.Value(0)).current;

  const openModal = useCallback(
    (opts: ConfirmOptions) => {
      setOptions(opts);
      anim.setValue(0);
      Animated.spring(anim, {
        toValue: 1,
        tension: 150,
        friction: 14,
        useNativeDriver: true,
      }).start();
    },
    [anim],
  );

  const closeModal = useCallback(() => {
    Animated.timing(anim, {
      toValue: 0,
      duration: 130,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(() => setOptions(null));
  }, [anim]);

  const confirm = useCallback((opts: ConfirmOptions) => openModal(opts), [openModal]);
  const notify = useCallback(
    (title: string, message: string, buttonText = 'Done') =>
      openModal({ title, message, confirmText: buttonText, tone: 'info', singleButton: true }),
    [openModal],
  );

  const handleConfirm = async () => {
    const callback = options?.onConfirm;
    triggerHaptic(options?.tone === 'destructive' ? 'warning' : 'light');
    closeModal();
    if (callback) await callback();
  };

  const tone = options?.tone ?? 'destructive';
  const accentColor =
    tone === 'destructive' ? theme.rose : tone === 'warning' ? theme.amber : theme.cyan;
  const accentSoft =
    tone === 'destructive' ? theme.roseSoft : tone === 'warning' ? theme.amberSoft : theme.cyanSoft;

  return (
    <ConfirmContext.Provider value={{ confirm, notify }}>
      {children}

      <Modal
        visible={Boolean(options)}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={closeModal}
      >
        <Animated.View style={[styles.backdrop, { backgroundColor: theme.overlay, opacity: anim }]}>
          {Platform.OS === 'ios' ? (
            <BlurView intensity={28} tint={theme.glassBlurTint} style={StyleSheet.absoluteFill} />
          ) : null}
          <Pressable style={StyleSheet.absoluteFill} onPress={closeModal} />

          {options ? (
            <Animated.View
              style={[
                styles.dialog,
                {
                  backgroundColor: theme.glassFillStrong,
                  borderColor: theme.border,
                  elevation: 18,
                  opacity: anim,
                  transform: [
                    { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) },
                    { scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1] }) },
                  ],
                },
              ]}
            >
              <View style={[styles.iconCircle, { backgroundColor: accentSoft }]}>
                {tone === 'destructive' ? (
                  <Trash2 size={20} color={accentColor} strokeWidth={2} />
                ) : tone === 'warning' ? (
                  <AlertTriangle size={20} color={accentColor} strokeWidth={2} />
                ) : (
                  <Info size={20} color={accentColor} strokeWidth={2} />
                )}
              </View>

              <Text style={[styles.title, { color: theme.textPrimary }]}>{options.title}</Text>
              <Text style={[styles.message, { color: theme.textSecondary }]}>{options.message}</Text>

              <View style={styles.actionsRow}>
                {!options.singleButton ? (
                  <Pressable
                    onPress={closeModal}
                    style={({ pressed }) => [
                      styles.btn,
                      { backgroundColor: pressed ? theme.cardPressed : theme.bgElevated },
                    ]}
                  >
                    <Text style={[styles.btnText, { color: theme.textPrimary }]}>
                      {options.cancelText ?? 'Cancel'}
                    </Text>
                  </Pressable>
                ) : null}

                <Pressable
                  onPress={handleConfirm}
                  style={({ pressed }) => [
                    styles.btn,
                    {
                      backgroundColor: tone === 'destructive' ? theme.rose : theme.cyan,
                      opacity: pressed ? 0.88 : 1,
                    },
                  ]}
                >
                  <Text style={[styles.btnText, { color: '#FFFFFF' }]}>
                    {options.confirmText ?? 'Confirm'}
                  </Text>
                </Pressable>
              </View>
            </Animated.View>
          ) : null}
        </Animated.View>
      </Modal>
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmContextValue {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm must be used inside <ConfirmProvider>.');
  return ctx;
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  dialog: {
    width: '100%',
    maxWidth: 344,
    borderRadius: 30,
    borderWidth: 1,
    padding: 24,
    overflow: 'hidden',
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontFamily: FONTS.display,
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  message: {
    fontSize: 13.5,
    fontFamily: FONTS.regular,
    lineHeight: 20.5,
    marginBottom: 22,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  btn: {
    flex: 1,
    height: 46,
    borderRadius: SYSTEM_RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    fontSize: 13.5,
    fontFamily: FONTS.semibold,
  },
});
