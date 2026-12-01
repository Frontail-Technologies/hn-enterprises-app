import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { useEffect, useRef } from 'react';

import {
  ensureAndroidChannel,
  ensurePushPermissionGranted,
  getProjectId,
  setStoredPushToken,
} from '@/lib/pushNotifications';
import { useRegisterPushTokenMutation } from '@/queries';

/** Token already sent to the server in this app session (a restart sends it once more). */
let registeredToken: string | null = null;

export function usePushRegistration(enabled: boolean) {
  // The mutation object changes on every status change (idle -> pending ->
  // success). Keeping it out of the effect's deps: with it there, each
  // registration re-ran the effect and registered again, in a loop.
  const { mutateAsync } = useRegisterPushTokenMutation();
  const mutateRef = useRef(mutateAsync);
  useEffect(() => {
    mutateRef.current = mutateAsync;
  }, [mutateAsync]);

  useEffect(() => {
    if (!enabled) {
      // Signed out: the token was unregistered, so the next sign-in sends it again.
      registeredToken = null;
      return;
    }

    let cancelled = false;

    async function fetchAndRegister() {
      const projectId = getProjectId();
      if (!projectId) return;
      const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
      if (cancelled || !token) return;
      setStoredPushToken(token);
      if (registeredToken === token) return;
      await mutateRef.current(token);
      registeredToken = token;
    }

    async function register() {
      try {
        if (!Device.isDevice) return;
        if (!getProjectId()) return;

        await ensureAndroidChannel();

        const granted = await ensurePushPermissionGranted();
        if (!granted || cancelled) return;

        await fetchAndRegister();
      } catch {
        // Push isn't usable until an EAS project is linked (`eas init`) and the
        // native credentials exist; the in-app notifications list works without
        // it, so this stays a silent no-op until then.
      }
    }

    register();

    const rotationSub = Notifications.addPushTokenListener(() => {
      fetchAndRegister().catch(() => undefined);
    });

    return () => {
      cancelled = true;
      rotationSub.remove();
    };
  }, [enabled]);
}
