import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "@/components/ui/AppText";
import { Lock, LockOpen } from "lucide-react-native";

import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Sheet } from "@/components/ui/Sheet";
import { spacing } from "@/constants/spacing";
import { typography } from "@/constants/typography";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useLockStatusQuery, useOpenLockMutation } from "@/queries/locks.queries";
import type { LockableType } from "@/services/locks.service";
import { normalizeError } from "@/utils/normalizeError";

const LABEL: Record<LockableType, string> = { customer: "customer", project: "project", bill: "bill", expense: "expense" };

const remaining = (until: string | null, now: number) => (until ? Math.max(0, new Date(until).getTime() - now) : 0);
const clock = (ms: number) => {
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
};

/**
 * Whether a locked record is open for this user right now (opened with its PIN and
 * the time isn't up). Not locked = editable as usual.
 */
export function useLockAccess(type: LockableType, id: string, locked: boolean) {
  const status = useLockStatusQuery(type, id, locked);
  const [now, setNow] = useState(() => Date.now());
  const openUntil = status.data?.openUntil ?? null;
  const open = remaining(openUntil, now) > 0;

  // Tick while it is open, so the countdown moves and the lock comes back on time.
  useEffect(() => {
    if (!openUntil) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [openUntil]);

  return { locked, open, editable: !locked || open, status: status.data, now, refetch: status.refetch };
}

/**
 * Banner for a record an admin has locked: who locked it, and "Enter PIN" to open it
 * for the lock's time (then a countdown). Shows nothing when the record isn't locked.
 */
export function LockBanner({
  type,
  id,
  access,
  lockedByName,
}: {
  type: LockableType;
  id: string;
  access: ReturnType<typeof useLockAccess>;
  lockedByName?: string | null;
}) {
  const { colors } = useTheme();
  const { showToast } = useToast();
  const [asking, setAsking] = useState(false);
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const openLock = useOpenLockMutation(type, id);

  if (!access.locked) return null;
  const by = access.status?.lockedByName ?? lockedByName;

  if (access.open) {
    return (
      <View style={[styles.banner, { backgroundColor: colors.softGreen }]}>
        <LockOpen size={16} color={colors.green} />
        <Text style={[typography.label, styles.text, { color: colors.text }]}>
          Unlocked for you · {clock(remaining(access.status?.openUntil ?? null, access.now))} left
        </Text>
      </View>
    );
  }

  const submit = async () => {
    if (!/^\d{6}$/.test(pin)) {
      setError("Enter the 6 digit PIN");
      return;
    }
    setError("");
    try {
      await openLock.mutateAsync(pin);
      await access.refetch();
      setAsking(false);
      setPin("");
      showToast(`Unlocked for ${access.status?.editMinutes ?? 15} minutes`, "success");
    } catch (failure) {
      setError(normalizeError(failure, "Couldn't open it - try again"));
      setPin("");
    }
  };

  return (
    <>
      <View style={[styles.banner, { backgroundColor: colors.softOrange }]}>
        <Lock size={16} color={colors.primary} />
        <Text style={[typography.label, styles.text, { color: colors.text }]}>
          Locked{by ? ` by ${by}` : ""}. Ask the admin for a PIN to edit it.
        </Text>
        <Button label="Enter PIN" size="compact" variant="outline" fullWidth={false} onPress={() => setAsking(true)} />
      </View>
      <Sheet
        visible={asking}
        onClose={() => {
          setAsking(false);
          setPin("");
          setError("");
        }}
        title={`Unlock this ${LABEL[type]}`}
        description={`Ask the admin to make you a PIN. It works once and opens the ${LABEL[type]} for ${access.status?.editMinutes ?? 15} minutes.`}
        sentryName="LockPin"
        footer={
          <Button
            label={openLock.isPending ? "Checking..." : "Unlock"}
            onPress={() => void submit()}
            loading={openLock.isPending}
            disabled={openLock.isPending || pin.length < 6}
          />
        }
      >
        <Input
          label="PIN"
          value={pin}
          onChangeText={(value) => {
            setPin(value.replace(/\D/g, "").slice(0, 6));
            if (error) setError("");
          }}
          keyboardType="number-pad"
          secureTextEntry
          maxLength={6}
          autoFocus
          onSubmitEditing={() => void submit()}
        />
        {error ? <Text style={[typography.caption, { color: colors.red }]}>{error}</Text> : null}
      </Sheet>
    </>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  text: {
    flex: 1,
  },
});
