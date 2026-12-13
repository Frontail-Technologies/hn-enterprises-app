import { router } from 'expo-router';
import { BellRing } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/ui/AppText';
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { Button } from '@/components/ui/Button';
import { radius, spacing } from '@/constants/spacing';
import { typography } from '@/constants/typography';
import { useTheme } from '@/context/ThemeContext';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { guardNavigation } from '@/lib/navigation';
import { addActionBreadcrumb } from '@/lib/sentry';

type AttendanceReminderModalProps = {
  visible: boolean;
  onClose: () => void;
};

export function AttendanceReminderModal({ visible, onClose }: AttendanceReminderModalProps) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  // The Modal stays up while the exit animation runs (adjusted during render,
  // not in an effect, when `visible` turns false).
  const [prevVisible, setPrevVisible] = useState(visible);
  const [exiting, setExiting] = useState(false);
  if (visible !== prevVisible) {
    setPrevVisible(visible);
    setExiting(!visible);
  }
  // 0 = hidden, 1 = shown. Drives the backdrop fade and the card's rise.
  const progress = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      progress.value = reduceMotion
        ? withTiming(1, { duration: 120 })
        : withSpring(1, { damping: 17, stiffness: 210, mass: 0.9 });
      return;
    }
    progress.value = withTiming(
      0,
      { duration: reduceMotion ? 100 : 190, easing: Easing.in(Easing.cubic) },
      (finished) => {
        if (finished) runOnJS(setExiting)(false);
      },
    );
  }, [visible, reduceMotion, progress]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: Math.min(progress.value, 1),
  }));

  const cardStyle = useAnimatedStyle(() => {
    const p = progress.value;
    return {
      opacity: Math.min(p * 1.4, 1),
      transform: reduceMotion
        ? []
        : [{ translateY: (1 - p) * 48 }, { scale: 0.92 + 0.08 * p }],
    };
  });

  const handleClose = () => {
    addActionBreadcrumb('sheet', 'dismissed', { name: 'attendance_reminder' });
    onClose();
  };

  const handleCheckIn = () => {
    addActionBreadcrumb('sheet', 'dismissed', { name: 'attendance_reminder' });
    onClose();
    guardNavigation(() => router.push('/attendance'));
  };

  return (
    <Modal
      visible={visible || exiting}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleClose}
      onShow={() => addActionBreadcrumb('sheet', 'opened', { name: 'attendance_reminder' })}
    >
      <View style={styles.root}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.dim, backdropStyle]} />
      <Pressable style={styles.backdrop} onPress={handleClose}>
        {/* The card springs up from slightly below while the backdrop fades
            in; on close both reverse quickly. The inner Pressable swallows
            taps so only a tap outside the card dismisses. */}
        <Animated.View style={[styles.card, { backgroundColor: colors.card }, cardStyle]}>
          <Pressable style={styles.cardContent} onPress={() => undefined}>
            <View style={[styles.iconCircle, { borderColor: colors.primary }]}>
              <BellRing size={26} color={colors.primary} />
            </View>
            <Text style={[typography.h2, styles.title, { color: colors.text }]}>Check-in Pending</Text>
            <Text style={[typography.body, styles.message, { color: colors.muted }]}>
              Please check in with your current location before starting field work.
            </Text>
            <View style={styles.actions}>
              <Button label="Check In Now" onPress={handleCheckIn} />
              <Button label="Remind Me Later" variant="outline" onPress={handleClose} />
            </View>
          </Pressable>
        </Animated.View>
      </Pressable>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  dim: {
    backgroundColor: 'rgba(0,0,0,0.62)',
  },
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: radius.xl,
    padding: spacing.xl,
  },
  cardContent: {
    alignItems: 'center',
    gap: spacing.md,
  },
  iconCircle: {
    width: 54,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderRadius: 27,
  },
  title: {
    fontSize: 18,
    lineHeight: 24,
    textAlign: 'center',
  },
  message: {
    lineHeight: 22,
    textAlign: 'center',
  },
  actions: {
    width: '100%',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
});
